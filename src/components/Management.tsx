import { Reviews } from './MerchantPortal';
import { useEffect, useState, useCallback } from 'react';
import { ScrollView, View, Text, ActivityIndicator } from 'react-native';
import { client } from '@/services/online';
import { Action, Field, ui, Tabs } from './OperationsUI';
import { money, amount } from '@/services/operations';

type Business = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  fee: number;
  active: boolean;
  hidden: boolean;
};
type Row = {
  account: string;
  id: string;
  kind: string;
  label: string;
  status: string;
  cents: number;
  created_at: string;
};
type Decision = {
  account: string;
  id: string;
  result: string;
  receipt: string;
};
const states: Record<string, string> = {
  submitted: 'Recibida',
  preparing: 'En preparación',
  available: 'Por recoger',
  accepted: 'Asignada',
  picked_up: 'En camino',
  cancelled: 'Cancelada',
  delivered: 'Entregada',
  taken_by_other: 'Asignada',
  pending: 'Pendiente',
};
const blank = {
  id: '',
  name: '',
  address: '',
  lat: '',
  lng: '',
  fee: '',
  active: true,
  hidden: false,
};
export function Management({
  end,
  rows,
}: {
  end: () => void;
  rows: { id: number; heading: string; detail: string; stage: string }[];
}) {
  const [tab, T] = useState('Negocios'),
    [shops, S] = useState<Business[]>([]),
    [events, E] = useState<Row[]>([]),
    [decisions, D] = useState<Decision[]>([]),
    [form, F] = useState<typeof blank | null>(null),
    [msg, M] = useState(''),
    [busy, B] = useState(false),
    [refs, R] = useState<Record<string, string>>({}),
    [q, Q] = useState(''),
    [error, X] = useState('');
  const refresh = useCallback(async () => {
    if (!client) return;
    const [s, e, d] = await Promise.all([
      client.from('drinkalo_shops').select('*').order('name'),
      client
        .from('drinkalo_activity')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000),
      client
        .from('drinkalo_decisions')
        .select('*')
        .order('decided_at', { ascending: false })
        .limit(1000),
    ]);
    if (s.error || e.error || d.error) {
      X('No se pudo actualizar el panel. Revisa la conexión.');
      return;
    }
    S(s.data);
    E(e.data);
    D(d.data);
    X('');
  }, []);
  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);
  async function save() {
    if (!form || !client || busy) return;
    const { id, name, address, lat, lng, fee, active, hidden } = form;
    const data = {
      name: name.trim(),
      address: address.trim(),
      lat: Number(lat.replace(',', '.')),
      lng: Number(lng.replace(',', '.')),
      fee: amount(fee),
      active,
      hidden,
    };
    if (
      !data.name ||
      !data.address ||
      !lat.trim() ||
      !lng.trim() ||
      !(Math.abs(data.lat) <= 90 && Math.abs(data.lng) <= 180) ||
      data.fee < 0 ||
      data.fee > 100000
    )
      return M('Completa el nombre, dirección, coordenadas y tarifa válida.');
    B(true);
    const db = client.from('drinkalo_shops');
    const res = await (id ? db.update(data).eq('id', id) : db.insert(data))
      .select('id')
      .single();
    B(false);
    if (res.error) return M('No se pudo guardar el negocio.');
    F(null);
    M('Negocio guardado.');
    await refresh();
  }
  async function decide(r: Row, result: string) {
    if (!client || busy) return;
    const receipt =
      result === 'validated'
        ? 'Entrega y cobro revisados'
        : refs[r.account + r.id]?.trim();
    if (!receipt) return M('Indica una referencia o un motivo de rechazo.');
    B(true);
    const res = await client
      .from('drinkalo_decisions')
      .insert({ account: r.account, id: r.id, result, receipt });
    B(false);
    M(
      res.error
        ? 'No se pudo registrar. Comprueba la referencia y el estado actual.'
        : 'Registro guardado.'
    );
    await refresh();
  }
  const match = (s: string) =>
    s.toLowerCase().includes(q.trim().toLowerCase().replace('#', ''));
  const orders = events.filter((e) => e.kind === 'order'),
    payouts = events.filter((e) => e.kind === 'withdrawal');
  const decision = (e: Row) =>
    decisions.find((d) => d.account === e.account && d.id === e.id);
  const pending = payouts.filter((e) => !decision(e));
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#EDF3FA' }}
      contentContainerStyle={{
        width: '100%',
        maxWidth: 1120,
        alignSelf: 'center',
        padding: 24,
        gap: 18,
        paddingBottom: 80,
      }}
    >
      <View
        style={[ui.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}
      >
        <View>
          <Text style={ui.label}>DRINKALO / ADMINISTRACIÓN</Text>
          <Text style={ui.h}>Centro de operaciones</Text>
        </View>
        <Action title="Cerrar sesión" go={end} />
      </View>
      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        {[
          [
            'Negocios activos',
            shops.filter((s) => s.active && !s.hidden).length,
          ],
          ['Órdenes', orders.length],
          [
            'Retiros pendientes',
            money(pending.reduce((a, b) => a + b.cents, 0)),
          ],
        ].map(([label, n]) => (
          <View key={label} style={[ui.panel, { flexGrow: 1, minWidth: 170 }]}>
            <Text style={ui.sub}>{label}</Text>
            <Text style={ui.h}>{n}</Text>
          </View>
        ))}
      </View>
      <Tabs
        items={['Negocios', 'Solicitudes', 'Órdenes', 'Pagos', 'Avances']}
        active={tab}
        select={(v) => {
          T(v);
          M('');
          Q('');
          F(null);
        }}
      />
      {!!error && <Text style={ui.title}>{error}</Text>}
      {tab === 'Solicitudes' && <Reviews refresh={refresh} />}
      {tab !== 'Avances' && tab !== 'Solicitudes' && !form && (
        <Field
          label={
            tab === 'Negocios'
              ? 'Buscar negocio'
              : 'Buscar por código, estado o nombre'
          }
          value={q}
          set={Q}
        />
      )}
      {busy && <ActivityIndicator />}
      {!!msg && (
        <Text accessibilityRole="alert" style={ui.title}>
          {msg}
        </Text>
      )}
      {tab === 'Negocios' && (
        <>
          {!form ? (
            <Action
              dark
              title="+ Agregar negocio"
              go={() => {
                M('');
                F(blank);
              }}
            />
          ) : (
            <View style={ui.panel}>
              <Text style={ui.title}>
                {form.id ? 'Editar negocio' : 'Nuevo negocio'}
              </Text>
              {(
                [
                  ['name', 'Nombre comercial'],
                  ['address', 'Dirección'],
                  ['lat', 'Latitud'],
                  ['lng', 'Longitud'],
                  ['fee', 'Tarifa de entrega en USD'],
                ] as const
              ).map(([k, label]) => (
                <Field
                  key={k}
                  label={label}
                  value={form[k]}
                  set={(v) => F({ ...form, [k]: v })}
                />
              ))}
              <Action
                title={
                  form.active
                    ? 'Activo · Pulsar para suspender'
                    : 'Suspendido · Pulsar para activar'
                }
                go={() => F({ ...form, active: !form.active })}
              />
              <Action
                title={
                  form.hidden
                    ? 'Oculto · Mostrar en la app'
                    : 'Visible · Ocultar en la app'
                }
                go={() => F({ ...form, hidden: !form.hidden })}
              />
              <Text style={ui.sub}>
                Al ocultar el negocio, el propietario conserva el acceso al
                catálogo. La suspensión también bloquea su edición.
              </Text>
              <Action dark title="Guardar negocio" go={save} />
              <Action
                title="Cancelar"
                go={() => {
                  F(null);
                  M('');
                }}
              />
            </View>
          )}
          {!form &&
            shops
              .filter((s) => match(s.name + ' ' + s.address))
              .map((s) => (
                <View
                  key={s.id}
                  style={[ui.panel, ui.row, { flexWrap: 'wrap' }]}
                >
                  <View style={{ flex: 1, minWidth: 175, gap: 5 }}>
                    <Text style={ui.label}>
                      {!s.active
                        ? 'SUSPENDIDO'
                        : s.hidden
                          ? 'OCULTO'
                          : 'ACTIVO'}{' '}
                      · {money(s.fee)} por entrega
                    </Text>
                    <Text style={ui.title}>{s.name}</Text>
                    <Text style={ui.sub}>{s.address}</Text>
                  </View>
                  <Action
                    title="Editar"
                    go={() => {
                      M('');
                      F({
                        ...s,
                        lat: String(s.lat),
                        lng: String(s.lng),
                        fee: (s.fee / 100).toFixed(2),
                      });
                    }}
                  />
                </View>
              ))}
        </>
      )}
      {tab === 'Avances' &&
        rows.map((r) => (
          <View key={r.id} style={ui.panel}>
            <Text style={ui.label}>{r.stage}</Text>
            <Text style={ui.title}>{r.heading}</Text>
            <Text style={ui.sub}>{r.detail}</Text>
          </View>
        ))}
      {(tab === 'Pagos' || tab === 'Órdenes') && (
        <>
          <Text style={ui.sub}>
            {tab === 'Pagos'
              ? 'Registro interno de retiros. No transfiere dinero.'
              : 'Valida las entregas después de revisar el cobro para habilitar el saldo del repartidor.'}{' '}
            Últimos 1.000 movimientos · Se actualiza cada 15 segundos.
          </Text>
          {!(tab === 'Pagos' ? payouts : orders).length && (
            <Text style={ui.title}>Sin movimientos registrados</Text>
          )}
          {(tab === 'Pagos' ? payouts : orders).map((r) => {
            const key = r.account + r.id,
              d = decision(r),
              status =
                d?.result === 'validated'
                  ? 'Entrega validada'
                  : d?.result || states[r.status];
            if (!match([r.id, r.account, r.label, status].join(' ')))
              return null;
            return (
              <View key={key} style={ui.panel}>
                <Text style={ui.label}>
                  {status} · {new Date(r.created_at).toLocaleString('es-VE')}
                </Text>
                <Text style={ui.title}>
                  {r.label} · {money(r.cents)}
                </Text>
                <Text style={ui.sub}>
                  #{r.id} · Cuenta {r.account.slice(0, 8)}
                </Text>
                {d ? (
                  <Text style={ui.sub}>{d.receipt}</Text>
                ) : r.kind === 'withdrawal' ? (
                  <>
                    <Field
                      label="Referencia de pago o motivo de rechazo"
                      value={refs[key] || ''}
                      set={(v) => R({ ...refs, [key]: v })}
                    />
                    <Action
                      dark
                      title="Registrar pago"
                      go={() => decide(r, 'Pagado')}
                    />
                    <Action
                      title="Rechazar solicitud"
                      go={() => decide(r, 'Rechazado')}
                    />
                  </>
                ) : r.status === 'delivered' ? (
                  <Action
                    dark
                    title="Validar entrega y cobro"
                    go={() => decide(r, 'validated')}
                  />
                ) : null}
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}
