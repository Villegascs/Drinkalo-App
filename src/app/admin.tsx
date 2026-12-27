import { partnerMode } from '@/services/partnerMode';
import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useApp } from '@/context/AppContext';
import { Action, Page, Field, ui, Tabs } from '@/components/OperationsUI';
import { amount, money, settle, Shop, cents } from '@/services/operations';
import { SandboxSync } from '@/components/SandboxSync';

export default function Admin() {
  const { accounts, ops, commit, showToast } = useApp();
  const [tab, T] = useState('Resumen'),
    [fee, F] = useState((ops.fee / 100).toFixed(2)),
    [rate, R] = useState(String(ops.commission)),
    [q, Q] = useState('');
  const [values, V] = useState<Record<string, string>>({});
  if (!__DEV__ || partnerMode) return null;
  const completed = ops.tickets.filter((t) => t.completedAt);
  const total = completed.reduce((a, t) => a + cents(t.orderTotal), 0);
  const margin = completed.reduce((a, t) => a + (t.margin ?? 0), 0);
  function owner(id: string) {
    const a = accounts.find((a) => a.id === id);
    return a
      ? a.firstName + ' ' + a.lastName
      : (ops.shops.find((s) => s.id === id)?.name ?? id);
  }
  function change(shop: Shop, patch: Partial<Shop>) {
    commit((s) => ({
      ...s,
      shops: s.shops.map((v) => (v.id === shop.id ? { ...v, ...patch } : v)),
    }));
  }
  function entry(key: string, label: string, initial = '') {
    return (
      <Field
        label={label}
        value={values[key] ?? initial}
        set={(v) => V({ ...values, [key]: v })}
      />
    );
  }
  const contains = (text: string) =>
    text.toLowerCase().includes(q.toLowerCase().replace('#', ''));
  return (
    <Page title="Administración">
      <Tabs
        items={[
          'Resumen',
          'Comercios',
          'Pedidos',
          'Finanzas',
          'Cuentas',
          'Soporte',
          'Ajustes',
        ]}
        active={tab}
        select={(v) => {
          T(v);
          Q('');
        }}
      />
      {['Pedidos', 'Cuentas', 'Comercios'].includes(tab) && (
        <Field label="Buscar por nombre o número" value={q} set={Q} />
      )}
      {tab === 'Resumen' && (
        <>
          <View style={[ui.panel, { backgroundColor: '#DCEEFF' }]}>
            <Text style={ui.label}>VENTAS ENTREGADAS · USD</Text>
            <Text style={ui.h}>{money(total)}</Text>
            <Text style={ui.title}>Margen estimado {money(margin)}</Text>
            <Text style={ui.sub}>
              Antes de gastos. Los pedidos sin desglose no aportan
              margen.
            </Text>
          </View>
          <View style={ui.panel}>
            <Text style={ui.title}>Por revisar</Text>
            <Action
              title={
                ops.shops.filter((s) => s.state === 'Pendiente').length +
                ' comercios'
              }
              go={() => T('Comercios')}
            />
            <Action
              title={completed.filter((t) => !t.validated).length + ' entregas'}
              go={() => T('Pedidos')}
            />
            <Action
              title={
                ops.requests.filter((r) => r.state === 'Pendiente').length +
                ' retiros'
              }
              go={() => T('Finanzas')}
            />
            <Action
              title={
                ops.issues.filter((i) => !i.resolution).length + ' reclamos'
              }
              go={() => T('Soporte')}
            />
          </View>
          <Text style={ui.sub}>
            {accounts.length} cuentas · {completed.length} entregas completadas
          </Text>
        </>
      )}
      {tab === 'Comercios' && (
        <>
          {!ops.shops.length && (
            <Text>Los comercios se registran desde Perfil → Mi comercio.</Text>
          )}
          {ops.shops
            .filter((s) => contains(s.name + s.rif))
            .map((s) => (
              <View style={ui.panel} key={s.id}>
                <Text style={ui.label}>
                  {s.state} · {s.rif}
                </Text>
                <Text style={ui.title}>{s.name}</Text>
                <Text>
                  {owner(s.owner)} · {s.contact}
                </Text>
                <Text style={ui.sub}>
                  {s.address} · {s.zone} · {s.schedule}
                </Text>
                <Text>
                  {s.document} · {s.payout}
                </Text>
                {entry(s.id, 'Comisión (%)', String(s.commission))}
                <Action
                  title="Guardar comisión"
                  go={() => {
                    const r = amount(values[s.id] ?? String(s.commission));
                    if (r < 0 || r > 10000)
                      return showToast('Porcentaje inválido');
                    change(s, { commission: r / 100 });
                    showToast('Comisión actualizada');
                  }}
                />
                {s.state !== 'Aprobada' ? (
                  <Action
                    dark
                    title="Aprobar comercio"
                    go={() => change(s, { state: 'Aprobada', verified: true })}
                  />
                ) : (
                  <Action
                    title="Suspender"
                    go={() => change(s, { state: 'Suspendida', open: false })}
                  />
                )}
                {s.state === 'Pendiente' && (
                  <Action
                    title="Rechazar"
                    go={() => change(s, { state: 'Rechazada' })}
                  />
                )}
              </View>
            ))}
        </>
      )}
      {tab === 'Pedidos' &&
        ops.tickets
          .filter((t) =>
            contains(t.id + t.storeName + (t.assignedDriverName ?? ''))
          )
          .map((t) => {
            const o = ops.orders.find((o) => o.id === t.id);
            return (
              <View key={t.id} style={ui.panel}>
                <Text style={ui.label}>
                  #{t.id} · {o?.payment ?? 'Drinkalo'}
                </Text>
                <Text style={ui.title}>
                  {t.storeName} · {money(cents(t.orderTotal))}
                </Text>
                <Text>
                  {o?.status ?? (t.completedAt ? 'Entregado' : 'Pendiente')} ·{' '}
                  {t.assignedDriverName || 'Sin asignar'}
                </Text>
                <Text style={ui.sub}>
                  Tienda {money(t.shopNet ?? 0)} · Repartidor{' '}
                  {money(cents(t.driverEarnings))} · Plataforma{' '}
                  {money(t.margin ?? 0)}
                </Text>
                {o?.payment === 'Pagado' && t.completedAt && (
                  <Action
                    title={
                      values['refund' + t.id]
                        ? 'Registrar reembolso total'
                        : 'Reembolsar con cargo a la plataforma'
                    }
                    go={() => {
                      if (!values['refund' + t.id])
                        return V({ ...values, ['refund' + t.id]: 'yes' });
                      commit((s) =>
                        s.orders.find((v) => v.id === t.id)?.payment !==
                        'Pagado'
                          ? s
                          : {
                              ...s,
                              orders: s.orders.map((v) =>
                                v.id === t.id
                                  ? { ...v, payment: 'Reembolsado' }
                                  : v
                              ),
                              tickets: s.tickets.map((v) =>
                                v.id === t.id
                                  ? {
                                      ...v,
                                      margin:
                                        (v.margin ?? 0) - cents(v.orderTotal),
                                    }
                                  : v
                              ),
                            }
                      );
                    }}
                  />
                )}
                {t.completedAt ? (
                  <>
                    {t.cash && !t.remitted && (
                      <Action
                        title="Registrar efectivo recibido"
                        go={() =>
                          commit((s) => ({
                            ...s,
                            tickets: s.tickets.map((v) =>
                              v.id === t.id ? { ...v, remitted: true } : v
                            ),
                          }))
                        }
                      />
                    )}
                    {t.validated ? (
                      <Text>✓ Liquidación validada</Text>
                    ) : (
                      <Action
                        dark
                        title="Validar y liberar ganancias"
                        go={() =>
                          commit((s) => ({
                            ...s,
                            tickets: s.tickets.map((v) =>
                              v.id === t.id ? { ...v, validated: true } : v
                            ),
                          }))
                        }
                      />
                    )}
                  </>
                ) : null}
              </View>
            );
          })}
      {tab === 'Finanzas' && (
        <>
          {!ops.requests.length && <Text>No hay retiros solicitados.</Text>}
          {ops.requests.map((r) => (
            <View key={r.id} style={ui.panel}>
              <Text style={ui.title}>
                {owner(r.owner)} · {money(r.cents)}
              </Text>
              <Text>
                {r.state} · {r.method} · {r.destination}
              </Text>
              <Text style={ui.sub}>
                {new Date(r.time).toLocaleString()} · {r.id}
              </Text>
              {r.state === 'Pendiente' ? (
                <>
                  {entry(r.id, 'Referencia o motivo de rechazo')}
                  {[true, false].map((approve) => (
                    <Action
                      key={String(approve)}
                      dark={approve}
                      title={
                        approve
                          ? 'Registrar pago'
                          : 'Rechazar y liberar saldo'
                      }
                      go={() => {
                        const ok = commit((s) =>
                          settle(s, r.id, (values[r.id] ?? '').trim(), approve)
                        );
                        showToast(
                          ok
                            ? 'Solicitud procesada'
                            : 'Revisa la referencia o el efectivo por rendir'
                        );
                      }}
                    />
                  ))}
                </>
              ) : (
                <Text>{r.receipt}</Text>
              )}
            </View>
          ))}
        </>
      )}
      {tab === 'Cuentas' &&
        accounts
          .filter((a) => contains(owner(a.id) + a.email))
          .map((a) => {
            function toggle(k: 'blocked' | 'verified') {
              commit((s) => ({
                ...s,
                [k]: s[k].includes(a.id)
                  ? s[k].filter((v) => v !== a.id)
                  : [...s[k], a.id],
              }));
            }
            return (
              <View style={ui.panel} key={a.id}>
                <Text style={ui.title}>{owner(a.id)}</Text>
                <Text>
                  {a.email} · {a.role === 'driver' ? 'Repartidor' : 'Cliente'}
                </Text>
                {a.role === 'driver' && (
                  <Action
                    title={
                      ops.verified.includes(a.id)
                        ? 'Retirar verificación'
                        : 'Verificar repartidor'
                    }
                    go={() => toggle('verified')}
                  />
                )}
                <Action
                  title={
                    ops.blocked.includes(a.id)
                      ? 'Reactivar'
                      : 'Suspender cuenta'
                  }
                  go={() => toggle('blocked')}
                />
              </View>
            );
          })}
      {tab === 'Soporte' && (
        <>
          {!ops.issues.length && <Text>Sin reclamos registrados.</Text>}
          {ops.issues.map((i) => (
            <View key={i.id} style={ui.panel}>
              <Text style={ui.title}>
                #{i.order} · {owner(i.owner)}
              </Text>
              <Text>{i.reason}</Text>
              {i.resolution ? (
                <Text>{i.resolution}</Text>
              ) : (
                <>
                  {entry(i.id, 'Respuesta para el cliente')}
                  <Action
                    title="Resolver"
                    go={() => {
                      const resolution = values[i.id]?.trim();
                      if (resolution)
                        commit((s) => ({
                          ...s,
                          issues: s.issues.map((v) =>
                            v.id === i.id ? { ...v, resolution } : v
                          ),
                        }));
                    }}
                  />
                </>
              )}
            </View>
          ))}
        </>
      )}
      {tab === 'Ajustes' && (
        <>
          <View style={ui.panel}>
            <Field label="Servicio por pedido (USD)" value={fee} set={F} />
            <Field
              label="Comisión inicial de nuevas tiendas (%)"
              value={rate}
              set={R}
            />
            <Action
              dark
              title="Guardar tarifas"
              go={() => {
                if (amount(fee) < 0 || amount(rate) < 0 || amount(rate) > 10000)
                  return showToast('Tarifa o comisión inválida');
                commit((s) => ({
                  ...s,
                  fee: amount(fee),
                  commission: amount(rate) / 100,
                }));
                showToast('Tarifas guardadas');
              }}
            />
            <Action
              title={ops.coupons ? 'Pausar cupones' : 'Activar cupones'}
              go={() => commit((s) => ({ ...s, coupons: !s.coupons }))}
            />
          </View>
          <SandboxSync />
        </>
      )}
    </Page>
  );
}
