import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useApp } from '@/context/AppContext';
import {
  Page,
  ui,
  Action,
  Field,
  Wallet,
  Tabs,
} from '@/components/OperationsUI';
import { AddressPicker } from '@/components/AddressPicker';
import { CATEGORIES } from '@/data/catalog';
import {
  amount,
  uid,
  Shop,
  Stock,
  transition,
  money,
} from '@/services/operations';

export default function Merchant() {
  const { ops, currentDriverId: id, commit, showToast } = useApp();
  const shop = ops.shops.find((s) => s.owner === id);
  const [page, setPage] = useState('Pedidos');
  if (!shop || shop.state === 'Rechazada') return <Apply previous={shop} />;
  const tickets = ops.tickets.filter((t) => t.storeId === shop.id && t.code);
  return (
    <Page title={shop.name}>
      <View style={[ui.panel, { backgroundColor: '#DCEEFF' }]}>
        <Text style={ui.title}>
          {shop.state} · Comisión {shop.commission}%
        </Text>
        <Text style={ui.sub}>
          {shop.address} · {shop.schedule}
        </Text>
        {shop.state === 'Aprobada' ? (
          <Action
            dark
            title={shop.open ? 'Cerrar tienda' : 'Abrir tienda'}
            go={() =>
              commit((s) => ({
                ...s,
                shops: s.shops.map((v) =>
                  v.id === shop.id ? { ...v, open: !v.open } : v
                ),
              }))
            }
          />
        ) : (
          <Text>Administración debe habilitar tu tienda.</Text>
        )}
      </View>
      {shop.state === 'Aprobada' && (
        <>
          <Tabs
            items={['Pedidos', 'Productos', 'Ventas', 'Local']}
            active={page}
            select={setPage}
          />
          {page === 'Local' ? (
            <ShopSettings shop={shop} />
          ) : page === 'Ventas' ? (
            <>
              <Text style={ui.title}>
                Ventas entregadas ·{' '}
                {money(
                  tickets
                    .filter((t) => t.completedAt)
                    .reduce((n, t) => n + (t.shopNet ?? 0), 0)
                )}{' '}
                netos
              </Text>
              <Wallet owner={shop.id} />
            </>
          ) : page === 'Productos' ? (
            <Inventory shop={shop} />
          ) : (
            <>
              {!tickets.length && (
                <Text style={ui.sub}>
                  Cuando un cliente haga un pedido aparecerá aquí.
                </Text>
              )}
              {tickets.map((t) => {
                const order = ops.orders.find((o) => o.id === t.id);
                function change(step: 'cancelled' | 'available' | 'preparing') {
                  const ok = commit((s) => transition(s, t.id, step, id));
                  showToast(
                    ok ? 'Pedido actualizado' : 'Revisa el estado del pedido'
                  );
                }
                return (
                  <View key={t.id} style={ui.panel}>
                    <Text style={ui.label}>
                      #{t.id} · {order?.createdAt}
                    </Text>
                    <Text style={ui.title}>
                      {t.poolStatus === 'available'
                        ? 'Listo para recoger'
                        : order?.status}{' '}
                      · {money(t.shopNet ?? 0)} netos
                    </Text>
                    {t.itemsSummary.map((i, n) => (
                      <Text key={n}>
                        {i.qty} × {i.name} · {i.presentation}
                      </Text>
                    ))}
                    {t.poolStatus === 'submitted' && (
                      <Action
                        dark
                        title="Aceptar y preparar"
                        go={() => change('preparing')}
                      />
                    )}
                    {t.poolStatus === 'preparing' && (
                      <Action
                        dark
                        title="Listo para recoger"
                        go={() => change('available')}
                      />
                    )}
                    {['submitted', 'preparing'].includes(t.poolStatus) && (
                      <Action
                        title="Rechazar y devolver stock"
                        go={() => change('cancelled')}
                      />
                    )}
                  </View>
                );
              })}
            </>
          )}
        </>
      )}
    </Page>
  );
}

function Apply({ previous }: { previous?: Shop }) {
  const { ops, currentDriverId: owner, profile, commit, showToast } = useApp();
  const [form, setForm] = useState({
    name: previous?.name ?? '',
    rif: previous?.rif ?? '',
    contact: previous?.contact ?? profile.phone,
    schedule: previous?.schedule ?? '',
    zone: previous?.zone ?? '',
    document: previous?.document ?? '',
    logo: previous?.logoImage ?? '',
    fee: '3.00',
  });
  const [payout, setPayout] = useState('Pago Móvil');
  const [address, setAddress] = useState(previous?.address ?? ''),
    [coords, setCoords] = useState(previous?.coords),
    [map, setMap] = useState(false);
  const labels = {
    name: 'Nombre comercial',
    rif: 'RIF del comercio',
    contact: 'Teléfono / WhatsApp',
    schedule: 'Horario',
    zone: 'Zona de cobertura',
    document: 'Referencia del permiso',
    logo: 'URL HTTPS del logotipo (opcional)',
    fee: 'Tarifa de entrega · USD',
  };
  function send() {
    const fee = amount(form.fee);
    if (
      !coords ||
      fee < 0 ||
      Object.entries(form).some(([k, v]) => k !== 'logo' && !v.trim()) ||
      (form.logo && !form.logo.startsWith('https://'))
    )
      return showToast('Completa los campos y marca la tienda en el mapa');
    if (
      ops.shops.some(
        (s) =>
          s.owner !== owner &&
          s.rif.toUpperCase() === form.rif.trim().toUpperCase()
      )
    )
      return showToast('RIF ya registrado');
    const shop: Shop = {
      id: previous?.id ?? uid(),
      owner,
      contact: form.contact,
      rif: form.rif.trim(),
      name: form.name.trim(),
      zone: form.zone,
      document: form.document,
      payout,
      schedule: form.schedule,
      coords,
      address,
      deliveryFee: fee / 100,
      commission: ops.commission,
      state: 'Pendiente',
      open: false,
      tagline: form.zone,
      verified: false,
      rating: 0,
      reviewCount: 0,
      deliveryTime: 'Por confirmar',
      minOrder: 0,
      distance: form.zone,
      avatarColor: '#DCEEFF',
      coverImage: form.logo || CATEGORIES[0].image,
      logoImage: form.logo || CATEGORIES[0].image,
      tags: [form.zone],
      categories: CATEGORIES.map((c) => c.id),
    };
    commit((s) => ({
      ...s,
      shops: [shop, ...s.shops.filter((v) => v.owner !== owner)],
    }));
    showToast('Solicitud enviada');
  }
  return (
    <Page title="Únete como comercio">
      {__DEV__ && profile.email === 'comercio@drinkalo.example' && (
        <Action
          title="Completar datos del comercio"
          go={() => {
            setForm({
              name: 'Mercado Altamira',
              rif: 'J-00000000-0',
              contact: '0000000',
              schedule: '9:00 a 21:00',
              zone: 'Altamira',
              document: 'Permiso comercial',
              logo: '',
              fee: '4.00',
            });
            setAddress('Av. Francisco de Miranda · Altamira');
            setCoords({ lat: 10.496, lng: -66.849 });
          }}
        />
      )}
      <View style={ui.panel}>
        <Text style={ui.title}>
          {previous ? 'Actualiza tu solicitud rechazada' : profile.name}
        </Text>
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <Field
            key={k}
            label={labels[k]}
            value={form[k]}
            set={(v) => setForm({ ...form, [k]: v })}
          />
        ))}
        <Action
          title={address || 'Marcar local en el mapa'}
          go={() => setMap(true)}
        />
        {map && (
          <AddressPicker
            address={address}
            addressCoords={coords}
            onClose={() => setMap(false)}
            onSave={(v) => {
              setAddress(v.address);
              setCoords(v.addressCoords);
            }}
          />
        )}
        <Tabs
          items={['Pago Móvil', 'Transferencia']}
          active={payout}
          select={setPayout}
        />
        <Action dark title="Enviar a revisión" go={send} />
      </View>
    </Page>
  );
}
function Inventory({ shop }: { shop: Shop }) {
  const { ops, commit, showToast } = useApp();
  const [editing, edit] = useState(''),
    [name, N] = useState(''),
    [price, P] = useState(''),
    [qty, Q] = useState(''),
    [promo, D] = useState('0'),
    [photo, F] = useState(''),
    [category, K] = useState(CATEGORIES[0].title),
    [unit, U] = useState('Unidad');
  function load(p?: Stock) {
    edit(p?.id ?? '');
    N(p?.name ?? '');
    P(p?.basePrice.toFixed(2) ?? '');
    Q(String(p?.stock ?? 0));
    D(String(p?.promo ?? 0));
    F(p?.image ?? '');
    K(p?.categoryLabel ?? CATEGORIES[0].title);
    U(p?.presentations[0].label ?? 'Unidad');
  }
  function save() {
    const c = CATEGORIES.find((v) => v.title === category)!;
    if (
      !name.trim() ||
      !unit.trim() ||
      amount(price) < 1 ||
      !/^\d{1,6}$/.test(qty) ||
      !/^\d{1,2}$/.test(promo) ||
      amount(price) * (100 - Number(promo)) < 50 ||
      (photo && !photo.startsWith('https://'))
    )
      return showToast('Revisa el precio, el stock, el descuento y la foto');
    const id = editing || uid(),
      image = photo || c.image;
    const p: Stock = {
      id,
      storeId: shop.id,
      categoryId: c.id,
      categoryLabel: c.title,
      stock: Number(qty),
      promo: Number(promo),
      name,
      subtitle: unit,
      description: name + ' · ' + unit,
      basePrice: amount(price) / 100,
      rating: 0,
      image,
      gallery: [image],
      fallbackIcon: 'bag',
      requiresAgeCheck: c.id !== 'hielo',
      presentations: [
        {
          id: 'unit',
          label: unit,
          shortCode: unit,
          price: amount(price) / 100,
        },
      ],
    };
    commit((s) => ({
      ...s,
      stock: [p, ...s.stock.filter((v) => v.id !== id)],
    }));
    load();
    showToast('Inventario actualizado');
  }
  return (
    <>
      <View style={ui.panel}>
        <Text style={ui.title}>
          {editing ? 'Editar producto' : 'Nuevo producto'}
        </Text>
        <Field label="Producto" value={name} set={N} />
        <Tabs
          items={CATEGORIES.map((c) => c.title)}
          active={category}
          select={K}
        />
        <Field label="Presentación" value={unit} set={U} />
        <Field label="Precio en USD" type="decimal-pad" value={price} set={P} />
        <Field
          label="Stock · 0 oculta el producto"
          type="number-pad"
          value={qty}
          set={Q}
        />
        <Field
          label="Promoción en % (0–99)"
          type="number-pad"
          value={promo}
          set={D}
        />
        <Field label="Foto HTTPS (opcional)" value={photo} set={F} />
        <Action dark title="Guardar producto" go={save} />
        {!!editing && <Action title="Cancelar edición" go={() => load()} />}
      </View>
      {ops.stock
        .filter((p) => p.storeId === shop.id)
        .map((p) => (
          <View key={p.id} style={ui.panel}>
            <Text style={ui.title}>
              {p.name} · ${p.basePrice.toFixed(2)}
            </Text>
            <Text>
              {p.stock} unidades · {p.promo}% descuento
            </Text>
            <Action title="Editar" go={() => load(p)} />
          </View>
        ))}
    </>
  );
}

function ShopSettings({ shop }: { shop: Shop }) {
  const { commit, showToast } = useApp();
  const [zone, setZone] = useState(shop.zone),
    [schedule, setSchedule] = useState(shop.schedule),
    [fee, setFee] = useState(shop.deliveryFee.toFixed(2)),
    [contact, setContact] = useState(shop.contact);
  return (
    <View style={ui.panel}>
      <Field label="Horario" value={schedule} set={setSchedule} />
      <Field label="Zona" value={zone} set={setZone} />
      <Field label="Contacto" value={contact} set={setContact} />
      <Field
        label="Tarifa en USD · 0 para envío gratis"
        value={fee}
        set={setFee}
      />
      <Action
        dark
        title="Actualizar tienda"
        go={() => {
          if (
            !zone.trim() ||
            !schedule.trim() ||
            !contact.trim() ||
            amount(fee) < 0
          )
            return showToast('Revisa los datos del local');
          commit((s) => ({
            ...s,
            shops: s.shops.map((v) =>
              v.id === shop.id
                ? {
                    ...v,
                    schedule,
                    zone,
                    tagline: zone,
                    tags: [zone],
                    distance: zone,
                    contact,
                    deliveryFee: amount(fee) / 100,
                  }
                : v
            ),
          }));
          showToast('Datos actualizados');
        }}
      />
    </View>
  );
}
