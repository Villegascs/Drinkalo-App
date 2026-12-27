import { router } from 'expo-router';
import React, { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useApp } from '@/context/AppContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MotionButton } from './MotionButton';
import { ui, Action, Field, Tabs, Wallet } from './OperationsUI';
import { COLORS as C } from '@/theme/colors';
import { cents, money } from '@/services/operations';

export function DriverBar({
  page,
  select,
}: {
  page: string;
  select: (p: string) => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flexDirection: 'row',
        paddingTop: 8,
        paddingBottom: Math.max(8, insets.bottom),
        backgroundColor: C.white,
        borderTopWidth: 1,
        borderColor: C.border,
      }}
    >
      {['Inicio', 'Historial', 'Ganancias', 'Perfil'].map((p, i) => (
        <MotionButton
          key={p}
          onPress={() => select(p)}
          style={{ flex: 1, alignItems: 'center', gap: 4 }}
        >
          <View
            style={{
              paddingHorizontal: 15,
              paddingVertical: 6,
              borderRadius: 16,
              backgroundColor: page === p ? C.primarySoft : C.white,
            }}
          >
            <Ionicons
              name={(['home', 'time', 'wallet', 'person'] as const)[i]}
              color={C.ink}
              size={19}
            />
          </View>
          <Text
            style={{
              fontWeight: '700',
              fontSize: 11,
              color: page === p ? C.ink : C.textSecondary,
            }}
          >
            {p}
          </Text>
        </MotionButton>
      ))}
    </View>
  );
}
export function DriverTools({ page }: { page: string }) {
  const { profile, currentDriverId: id, ops, switchAccountOrLogout } = useApp();
  const [period, setPeriod] = useState('Todo'),
    [status, setStatus] = useState('Todas'),
    [q, setQ] = useState(''),
    [open, setOpen] = useState('');
  const now = new Date(),
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === '7 días') start.setDate(start.getDate() - 6);
  if (period === 'Mes') start.setDate(1);
  const rows = ops.tickets
    .filter(
      (t) =>
        t.assignedDriverId === id &&
        t.completedAt &&
        (period === 'Todo' || t.completedAt >= start.getTime()) &&
        (status === 'Todas' || (status === 'Validadas') === !!t.validated) &&
        (t.id + ' ' + t.storeName)
          .toLowerCase()
          .includes(q.toLowerCase().replace('#', ''))
    )
    .sort((a, b) => b.completedAt! - a.completedAt!);
  const week = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 6
  ).getTime();
  const weekly = ops.tickets.filter(
    (t) => t.assignedDriverId === id && t.completedAt && t.completedAt >= week
  );
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1 }}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[ui.body, { paddingTop: insets.top + 18 }]}
    >
      <Text style={ui.h}>{page}</Text>
      <Text style={ui.label}>REPARTIDOR</Text>
      {page === 'Perfil' ? (
        <View style={ui.panel}>
          <Text style={ui.title}>{profile.name}</Text>
          <Text style={ui.sub}>
            {profile.email} · {profile.phone}
          </Text>
          <Text>{profile.vehicleType}</Text>
          <Text>
            {ops.verified.includes(id)
              ? 'Verificado'
              : 'Verificación pendiente'}
          </Text>
          <Action
            title="Cambiar cuenta"
            go={() => {
              switchAccountOrLogout();
              router.replace('/onboarding');
            }}
          />
        </View>
      ) : page === 'Ganancias' ? (
        <>
          <View style={ui.panel}>
            <Text style={ui.label}>
              ÚLTIMOS 7 DÍAS · {weekly.length} ENTREGAS
            </Text>
            <Text style={ui.title}>
              {money(weekly.reduce((n, t) => n + cents(t.driverEarnings), 0))}{' '}
              generados
            </Text>
            <Text style={ui.sub}>
              Incluye {money(weekly.reduce((n, t) => n + cents(t.tip ?? 0), 0))}{' '}
              de propinas
            </Text>
          </View>
          <Wallet owner={id} />
        </>
      ) : (
        <>
          <Tabs
            items={['Todo', 'Hoy', '7 días', 'Mes']}
            active={period}
            select={setPeriod}
          />
          <Tabs
            items={['Todas', 'Por validar', 'Validadas']}
            active={status}
            select={setStatus}
          />
          <Field label="Buscar por pedido o tienda" value={q} set={setQ} />
          <Text style={ui.title}>
            {rows.length} entregas ·{' '}
            {money(rows.reduce((a, t) => a + cents(t.driverEarnings), 0))}
          </Text>
          {!rows.length && (
            <Text style={ui.sub}>No hay entregas para estos filtros.</Text>
          )}
          {rows.map((t) => (
            <MotionButton
              key={t.id}
              style={ui.panel}
              onPress={() => setOpen(open === t.id ? '' : t.id)}
            >
              <Text style={ui.label}>
                #{t.id} · {t.validated ? 'Validada' : 'Por validar'}
              </Text>
              <Text style={ui.title}>
                {t.storeName} · +{money(cents(t.driverEarnings))}
              </Text>
              <Text style={ui.sub}>
                {new Date(t.completedAt!).toLocaleString()} · {t.distanceKm}
              </Text>
              {open === t.id && (
                <>
                  <Text>
                    {t.itemsSummary
                      .map((v) => v.qty + ' × ' + v.name)
                      .join(', ')}
                  </Text>
                  <Text>
                    Tarifa {money(cents(t.driverEarnings) - cents(t.tip ?? 0))}{' '}
                    · Propina {money(cents(t.tip ?? 0))}
                  </Text>
                  <Text>
                    {t.paymentMethod}{' '}
                    {t.cash && !t.remitted ? '· Efectivo por rendir' : ''}
                  </Text>
                  <Text style={ui.sub}>
                    Recogida {new Date(t.pickedAt!).toLocaleTimeString()} ·{' '}
                    {Math.ceil((t.completedAt! - t.acceptedAt!) / 60000)} min en
                    total
                  </Text>
                </>
              )}
            </MotionButton>
          ))}
        </>
      )}
    </ScrollView>
  );
}
