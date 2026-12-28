import { AddressPicker } from './AddressPicker';
import React, { useState, useCallback, useEffect } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Action, Field, Tabs, ui } from './OperationsUI';
import { client } from '@/services/online';
import { authenticate, confirmation } from '@/services/accounts';
import { PasswordChecklist } from './PasswordChecklist';
import { validPassword } from '@/services/passwordRules';
import { amount, money } from '@/services/operations';
import type { Inventory } from '@/services/managementSync';
import { CATEGORIES } from '@/data/catalog';

const permits = [
  ['rif', 'RIF'],
  ['registro', 'Registro mercantil'],
  ['permiso', 'Permiso de funcionamiento'],
  ['licencia', 'Licencia de licores'],
] as const;
const bucket = 'drinkalo-permits';
type Application = {
  applicant: string;
  name: string;
  address: string;
  contact: string;
  rif: string;
  status: string;
  reason: string;
  created_at: string;
};
type Shop = { id: string; name: string; active: boolean; hidden: boolean };
const empty = { name: '', rif: '', contact: '', address: '', lat: '', lng: '' };
const product = {
  id: '',
  category: 'licores',
  name: '',
  unit: '',
  price: '',
  stock: '',
  promo: '0',
  visible: true,
};
function note(e: unknown) {
  return e instanceof Error
    ? e.message
    : 'No se pudo completar la operación. Vuelve a intentarlo.';
}

export function MerchantPortal() {
  const [uid, U] = useState(''),
    [email, E] = useState(''),
    [password, P] = useState(''),
    [signup, A] = useState(false),
    [error, X] = useState(''),
    [busy, B] = useState(false);
  async function login() {
    if (busy) return;
    if (
      !email.includes('@') ||
      !password ||
      (signup && !validPassword(password))
    )
      return X('Revisa el correo y la contraseña.');
    B(true);
    X('');
    try {
      const user = await authenticate(
        email,
        password,
        signup ? { role: 'merchant' } : undefined,
        true
      );
      P('');
      if (!user) {
        A(false);
        X(confirmation);
        return;
      }
      if (user.role !== 'merchant') {
        await client?.auth.signOut({ scope: 'local' });
        return X('Usa una cuenta de comercio para entrar.');
      }
      U(user.id);
    } catch (e) {
      X(note(e));
    } finally {
      B(false);
    }
  }
  return (
    <ScrollView
      style={ui.page}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        padding: 22,
        gap: 22,
        maxWidth: uid ? 940 : 490,
        alignSelf: 'center',
        width: '100%',
        justifyContent: uid ? 'flex-start' : 'center',
        paddingBottom: 65,
      }}
    >
      <View style={[ui.row, { justifyContent: 'space-between' }]}>
        <View style={ui.row}>
          <Ionicons name="water" size={30} color="#1973cc" />
          <Text style={ui.h}>Drinkalo</Text>
          <Text style={ui.label}>COMERCIOS</Text>
        </View>
        {!!uid && (
          <Action
            title="Cerrar sesión"
            go={() => {
              U('');
              A(false);
              void client?.auth.signOut({ scope: 'local' });
            }}
          />
        )}
      </View>
      {!uid ? (
        <View style={[ui.panel, { gap: 16, padding: 24 }]}>
          <Text style={ui.h}>
            {signup ? 'Vende con Drinkalo' : 'Gestiona tu negocio'}
          </Text>
          <Text style={ui.sub}>
            {signup
              ? 'Crea tu cuenta, confirma el correo y presenta los documentos de tu negocio. Podrás publicar productos cuando se apruebe tu solicitud.'
              : 'Entra con el correo y la contraseña que usaste al solicitar el alta del local. Una vez aprobado, podrás gestionar tus productos y promociones.'}
          </Text>
          <Field
            label="Correo del comercio"
            type="email-address"
            value={email}
            set={E}
          />
          <TextInput
            accessibilityLabel="Contraseña"
            placeholder="Contraseña"
            secureTextEntry
            autoCapitalize="none"
            autoComplete={signup ? 'new-password' : 'current-password'}
            style={ui.field}
            value={password}
            onChangeText={P}
            onSubmitEditing={login}
          />
          {signup && <PasswordChecklist value={password} />}
          {!!error && (
            <Text accessibilityRole="alert" style={ui.sub}>
              {error}
            </Text>
          )}
          {busy ? (
            <ActivityIndicator />
          ) : (
            <>
              <Action
                dark
                title={signup ? 'Crear cuenta de comercio' : 'Iniciar sesión'}
                go={login}
              />
              <Action
                title={
                  signup ? 'Ya tengo cuenta' : 'Solicitar el alta de mi negocio'
                }
                go={() => {
                  A(!signup);
                  X('');
                  P('');
                }}
              />
            </>
          )}
        </View>
      ) : (
        <Commerce uid={uid} />
      )}
    </ScrollView>
  );
}

function Commerce({ uid }: { uid: string }) {
  const [current, C] = useState<Application | null | undefined>(),
    [shop, S] = useState<Shop | null>(null),
    [inventory, I] = useState<Inventory[]>([]);
  const [map, setMap] = useState(false);
  const [section, selectSection] = useState('Productos');
  const [search, setSearch] = useState('');
  const [form, F] = useState(empty),
    [draft, D] = useState<typeof product | null>(null),
    [files, L] = useState<Record<string, string>>({}),
    [message, M] = useState(''),
    [busy, B] = useState(false);
  const refresh = useCallback(async () => {
    if (!client) return;
    const a = await client
      .from('drinkalo_applications')
      .select('*')
      .eq('applicant', uid)
      .maybeSingle();
    if (a.error) {
      M('No pudimos consultar la solicitud.');
      return;
    }
    C(a.data);
    if (!a.data) {
      const docs = await client.storage.from(bucket).list(uid);
      if (docs.data)
        L(Object.fromEntries(docs.data.map((d) => [d.name, 'Recibido'])));
    } else if (a.data.status === 'approved') {
      const s = await client
        .from('drinkalo_shops')
        .select('id,name,active,hidden')
        .eq('owner_id', uid)
        .maybeSingle();
      S(s.data);
      if (s.data) {
        const stock = await client
          .from('drinkalo_inventory')
          .select('*')
          .eq('shop', s.data.id)
          .order('name');
        if (stock.data) I(stock.data);
      }
    }
  }, [uid]);
  useEffect(() => {
    const first = setTimeout(refresh, 0),
      timer = setInterval(refresh, 20000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);
  const promotions = inventory.filter((i) => i.promo > 0);
  const filtered = (section === 'Productos' ? inventory : promotions).filter(
    (i) =>
      (i.name + ' ' + i.unit)
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );
  function pick(id: string) {
    if (busy) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf,image/jpeg,image/png';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !client) return;
      if (
        !['application/pdf', 'image/png', 'image/jpeg'].includes(file.type) ||
        !file.size ||
        file.size > 5242880
      )
        return M('Selecciona un PDF, JPG o PNG de hasta 5 MB.');
      B(true);
      M('');
      try {
        const res = await client.storage
          .from(bucket)
          .upload(uid + '/' + id, file, {
            upsert: true,
            contentType: file.type,
          });
        if (res.error) throw Error('No pudimos guardar el archivo.');
        L((prev) => ({ ...prev, [id]: file.name }));
      } catch (e) {
        M(note(e));
      } finally {
        B(false);
      }
    };
    input.click();
  }
  async function submit() {
    if (!client || busy) return;
    if (!permits.every(([id]) => files[id]))
      return M('Adjunta los cuatro documentos para continuar.');
    const data = {
      name: form.name.trim(),
      address: form.address.trim(),
      contact: form.contact.trim(),
      rif: form.rif.trim(),
      lat: Number(form.lat.replace(',', '.')),
      lng: Number(form.lng.replace(',', '.')),
    };
    if (
      data.name.length < 2 ||
      data.address.length < 3 ||
      data.contact.length < 7 ||
      data.rif.length < 5 ||
      !form.lat.trim() ||
      !form.lng.trim() ||
      !(Math.abs(data.lat) <= 90 && Math.abs(data.lng) <= 180)
    )
      return M('Revisa los datos y las coordenadas del local.');
    B(true);
    M('');
    const res = await client.from('drinkalo_applications').insert(data);
    if (res.error)
      M('No se pudo enviar la solicitud. Verifica los datos y archivos.');
    await refresh();
    B(false);
  }
  async function save() {
    if (!client || !shop || !draft || busy) return;
    const { id, name, unit, price, category, stock, promo, visible } = draft;
    if (
      !name.trim() ||
      !unit.trim() ||
      amount(price) < 1 ||
      !/^\d+$/.test(stock) ||
      !/^\d+$/.test(promo) ||
      Number(promo) > 90
    )
      return M(
        'Revisa nombre, presentación, precio, existencias y descuento (0 a 90 %).'
      );
    const data = {
      name: name.trim(),
      unit: unit.trim(),
      price: amount(price),
      category,
      stock: Number(stock),
      promo: Number(promo),
      visible,
    };
    B(true);
    const db = client.from('drinkalo_inventory');
    const res = await (
      id
        ? db.update(data).eq('id', id).eq('shop', shop.id)
        : db.insert({ ...data, shop: shop.id })
    )
      .select('id')
      .single();
    if (res.error)
      M('No se pudo guardar. Comprueba que tu negocio siga activo.');
    else {
      M('Producto guardado.');
      D(null);
    }
    await refresh();
    B(false);
  }
  return (
    <>
      {busy && <ActivityIndicator />}
      {!!message && (
        <Text style={ui.title} accessibilityRole="alert">
          {message}
        </Text>
      )}
      {current === undefined ? (
        <ActivityIndicator />
      ) : !current ? (
        <>
          <Text style={ui.h}>Solicitud de ingreso</Text>
          <View style={[ui.row, { alignItems: 'flex-start' }]}>
            <View style={[ui.panel, { flexGrow: 1, flexBasis: 310 }]}>
              <Text style={ui.label}>01 / DATOS DEL NEGOCIO</Text>
              {(
                [
                  ['name', 'Nombre comercial'],
                  ['rif', 'RIF'],
                  ['contact', 'Teléfono de contacto'],
                  ['address', 'Dirección de recogida'],
                ] as const
              ).map(([k, l]) => (
                <Field
                  key={k}
                  label={l}
                  value={form[k]}
                  set={(v) => F({ ...form, [k]: v })}
                />
              ))}
              <Action
                title={
                  form.lat
                    ? 'Editar punto de recogida'
                    : 'Marcar punto de recogida en el mapa'
                }
                go={() => setMap(true)}
              />
              {form.lat && (
                <Text style={ui.sub}>
                  Punto guardado · {Number(form.lat).toFixed(5)},{' '}
                  {Number(form.lng).toFixed(5)}
                </Text>
              )}
              {map && (
                <AddressPicker
                  address={form.address}
                  addressCoords={
                    form.lat
                      ? { lat: Number(form.lat), lng: Number(form.lng) }
                      : undefined
                  }
                  onSave={(value) => {
                    if (!value.addressCoords)
                      return M('Selecciona el punto en el mapa.');
                    F({
                      ...form,
                      address: value.address,
                      lat: String(value.addressCoords.lat),
                      lng: String(value.addressCoords.lng),
                    });
                    M('');
                  }}
                  onClose={() => setMap(false)}
                />
              )}
            </View>
            <View style={[ui.panel, { flexGrow: 1, flexBasis: 310 }]}>
              <Text style={ui.label}>02 / DOCUMENTOS</Text>
              <Text style={ui.sub}>
                PDF, JPG o PNG · Máximo 5 MB por archivo. Los archivos se
                guardan al seleccionarlos. Solo tu cuenta y administración
                pueden consultarlos.
              </Text>
              {permits.map(([id, title]) => (
                <View key={id} style={{ gap: 6 }}>
                  <Text style={ui.title}>{title}</Text>
                  <Action
                    title={
                      files[id] ? '✓ Recibido · Reemplazar' : 'Adjuntar archivo'
                    }
                    go={() => pick(id)}
                  />
                </View>
              ))}
            </View>
          </View>
          <Action dark title="Enviar solicitud a revisión" go={submit} />
        </>
      ) : current.status !== 'approved' ? (
        <View style={ui.panel}>
          <Text style={ui.h}>{current.name}</Text>
          <Text style={ui.title}>
            {current.status === 'pending'
              ? 'Solicitud en revisión'
              : 'Solicitud rechazada'}
          </Text>
          <Text style={ui.sub}>
            {current.reason ||
              'Tu catálogo se habilitará cuando Drinkalo apruebe el negocio.'}
          </Text>
          <Action title="Actualizar estado" go={refresh} />
        </View>
      ) : !shop ? (
        <Text>Consultando negocio…</Text>
      ) : (
        <>
          <Text style={ui.h}>{shop.name}</Text>
          {!shop.active ? (
            <Text style={ui.title}>
              Negocio suspendido. Contacta con administración.
            </Text>
          ) : (
            <>
              <Text style={ui.sub}>
                {shop.hidden
                  ? 'Tu negocio está oculto en la app. '
                  : 'Tu negocio está visible. '}
                Los descuentos de productos disponibles aparecen en el carrusel.
              </Text>
              {!draft && (
                <>
                  <Tabs
                    items={['Productos', 'Promociones']}
                    active={section}
                    select={(v) => {
                      selectSection(v);
                      setSearch('');
                      M('');
                    }}
                  />
                  <Field
                    label="Buscar por producto o presentación"
                    value={search}
                    set={setSearch}
                  />
                  <Text style={ui.sub}>
                    {section === 'Productos'
                      ? inventory.length + ' productos en el catálogo'
                      : promotions.length +
                        ' descuentos configurados. Para finalizar una promoción cambia el descuento a 0 %.'}
                  </Text>
                </>
              )}
              {!draft ? (
                <Action
                  dark
                  title={
                    section === 'Productos'
                      ? '+ Agregar producto'
                      : '+ Crear promoción sobre un producto'
                  }
                  go={() => {
                    M('');
                    if (section === 'Promociones' && inventory.length) {
                      selectSection('Productos');
                      setSearch('');
                      M(
                        'Elige Editar en el producto y asigna un descuento entre 1 y 90 %.'
                      );
                      return;
                    }
                    selectSection('Productos');
                    D(product);
                  }}
                />
              ) : (
                <View style={ui.panel}>
                  <Text style={ui.title}>
                    {draft.id
                      ? 'Editar producto y promoción'
                      : 'Nuevo producto'}
                  </Text>
                  <Tabs
                    items={CATEGORIES.map((c) => c.title)}
                    active={
                      CATEGORIES.find((c) => c.id === draft.category)?.title ||
                      ''
                    }
                    select={(title) =>
                      D({
                        ...draft,
                        category: CATEGORIES.find((c) => c.title === title)!.id,
                      })
                    }
                  />
                  {(
                    [
                      ['name', 'Nombre'],
                      ['unit', 'Presentación (ej. 750 ml)'],
                      ['price', 'Precio en USD'],
                      ['stock', 'Unidades disponibles'],
                      ['promo', 'Descuento en % · 0 para quitar la promoción'],
                    ] as const
                  ).map(([k, l]) => (
                    <Field
                      key={k}
                      label={l}
                      value={draft[k]}
                      set={(v) => D({ ...draft, [k]: v })}
                    />
                  ))}
                  <Action
                    title={
                      draft.visible
                        ? 'Visible · Ocultar producto'
                        : 'Oculto · Publicar producto'
                    }
                    go={() => D({ ...draft, visible: !draft.visible })}
                  />
                  <Action dark title="Guardar cambios" go={save} />
                  <Action title="Cancelar" go={() => D(null)} />
                </View>
              )}
              {!draft && inventory.length > 0 && filtered.length === 0 && (
                <Text style={ui.sub}>
                  {search
                    ? 'Sin resultados para esa búsqueda.'
                    : 'Aún no tienes promociones.'}
                </Text>
              )}
              {!draft && !inventory.length && (
                <Text style={ui.sub}>
                  Tu catálogo está vacío. Agrega el primer producto para recibir
                  pedidos.
                </Text>
              )}
              {!draft &&
                filtered.map((i) => (
                  <View key={i.id} style={[ui.panel, ui.row]}>
                    <View style={{ flexGrow: 1, gap: 4 }}>
                      <Text style={ui.title}>
                        {i.name} · {i.unit}
                      </Text>
                      <Text style={ui.sub}>
                        {money(i.price)}
                        {i.promo > 0
                          ? ' → ' +
                            money(
                              Math.round((i.price * (100 - i.promo)) / 100)
                            ) +
                            ' (' +
                            i.promo +
                            '% dto.)'
                          : ''}{' '}
                        · {i.stock} uds ·{' '}
                        {!i.visible
                          ? 'Oculto'
                          : i.stock === 0
                            ? 'Agotado'
                            : shop.hidden
                              ? 'Negocio oculto'
                              : 'Publicado'}
                      </Text>
                    </View>
                    <Action
                      title="Editar"
                      go={() => {
                        M('');
                        D({
                          ...i,
                          stock: String(i.stock),
                          promo: String(i.promo),
                          price: (i.price / 100).toFixed(2),
                        });
                      }}
                    />
                  </View>
                ))}
            </>
          )}
        </>
      )}
    </>
  );
}

export function Reviews({ refresh }: { refresh: () => Promise<void> }) {
  const [rows, R] = useState<Application[]>([]),
    [msg, M] = useState(''),
    [reasons, V] = useState<Record<string, string>>({}),
    [busy, B] = useState(false);
  const load = useCallback(async () => {
    if (!client) return;
    const r = await client
      .from('drinkalo_applications')
      .select('*')
      .eq('status', 'pending')
      .order('created_at');
    if (r.error) M('No pudimos cargar las solicitudes.');
    else R(r.data);
  }, []);
  useEffect(() => {
    const first = setTimeout(load, 0),
      timer = setInterval(load, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);
  async function view(uid: string, k: string) {
    if (!client) return;
    const result = await client.storage.from(bucket).download(uid + '/' + k);
    if (result.error || !result.data)
      return M('No se pudo descargar el documento.');
    const file = result.data;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download =
      k +
      '-' +
      uid.slice(0, 8) +
      (file.type === 'application/pdf'
        ? '.pdf'
        : file.type === 'image/png'
          ? '.png'
          : '.jpg');
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function review(uid: string, approved: boolean) {
    if (!client || busy) return;
    const reason = reasons[uid]?.trim() || '';
    if (!approved && !reason) return M('Escribe el motivo del rechazo.');
    B(true);
    const res = await client
      .from('drinkalo_applications')
      .update({
        status: approved ? 'approved' : 'rejected',
        reason: approved ? '' : reason,
      })
      .eq('applicant', uid)
      .eq('status', 'pending')
      .select('status')
      .single();
    M(
      res.error
        ? 'No se pudo revisar la solicitud.'
        : approved
          ? 'Negocio aprobado. Ya puede gestionar el catálogo.'
          : 'Solicitud rechazada.'
    );
    await Promise.all([load(), refresh()]);
    B(false);
  }
  return (
    <>
      {!!msg && <Text style={ui.title}>{msg}</Text>}
      {!rows.length && (
        <Text style={ui.sub}>No hay solicitudes pendientes.</Text>
      )}
      {rows.map((r) => (
        <View key={r.applicant} style={ui.panel}>
          <Text style={ui.label}>
            PENDIENTE · {new Date(r.created_at).toLocaleDateString('es-VE')}
          </Text>
          <Text style={ui.h}>{r.name}</Text>
          <Text style={ui.sub}>
            {r.rif} · {r.contact} · {r.address}
          </Text>
          <Text style={ui.title}>Descargar documentos</Text>
          <View style={ui.row}>
            {permits.map(([k, title]) => (
              <Action key={k} title={title} go={() => view(r.applicant, k)} />
            ))}
          </View>
          <Field
            label="Motivo para rechazar"
            value={reasons[r.applicant] ?? ''}
            set={(v) => V({ ...reasons, [r.applicant]: v })}
          />
          <Action
            dark
            title="Aprobar negocio"
            go={() => review(r.applicant, true)}
          />
          <Action
            title="Rechazar solicitud"
            go={() => review(r.applicant, false)}
          />
        </View>
      ))}
    </>
  );
}
