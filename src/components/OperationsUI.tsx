import { partnerMode } from '@/services/partnerMode';
import { dispatch } from '@/services/managementSync';
import React, { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardTypeOptions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { MotionButton as Button } from './MotionButton';
import { COLORS as C } from '@/theme/colors';
import { useApp } from '@/context/AppContext';
import { amount, money, request, uid, wallet } from '@/services/operations';

export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.background },
  body: { padding: 18, gap: 14, paddingBottom: 60 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9, flexWrap: 'wrap' },
  panel: {
    backgroundColor: C.white,
    borderRadius: 22,
    padding: 16,
    gap: 11,
    borderWidth: 1,
    borderColor: C.border,
  },
  h: { fontSize: 23, color: C.ink, fontWeight: '900' },
  title: { fontSize: 16, color: C.ink, fontWeight: '800' },
  sub: { color: '#50647b', fontSize: 14, lineHeight: 20 },
  label: { fontSize: 12, color: '#265F9D', fontWeight: '800' },
  field: {
    borderWidth: 1,
    borderColor: '#D2DFEC',
    backgroundColor: C.white,
    borderRadius: 14,
    padding: 12,
    fontSize: 15,
    color: C.ink,
    minHeight: 46,
  },
  pill: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primarySoft,
  },
});
export function Action({
  title,
  go,
  dark = false,
}: {
  title: string;
  go: () => void;
  dark?: boolean;
}) {
  return (
    <Button
      accessibilityRole="button"
      style={[ui.pill, dark && { backgroundColor: C.ink }]}
      onPress={go}
    >
      <Text
        style={{
          color: dark ? C.white : C.ink,
          fontWeight: '800',
          fontSize: 14,
        }}
      >
        {title}
      </Text>
    </Button>
  );
}
export function Field({
  label,
  value,
  set,
  type = 'default',
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  type?: KeyboardTypeOptions;
}) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={ui.field}
        value={value}
        onChangeText={set}
        keyboardType={type}
        maxLength={300}
      />
    </View>
  );
}
export function Tabs({
  items,
  active,
  select,
}: {
  items: string[];
  active: string;
  select: (v: string) => void;
}) {
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 7 }}
      >
        {items.map((v) => (
          <Action key={v} title={v} dark={v === active} go={() => select(v)} />
        ))}
      </ScrollView>
    </View>
  );
}
export function Page({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { userRole } = useApp();
  return (
    <SafeAreaView style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={ui.body}
      >
        <View style={ui.row}>
          <Button
            accessibilityLabel="Volver"
            hitSlop={10}
            onPress={() =>
              userRole === null
                ? router.replace('/onboarding')
                : router.canGoBack()
                  ? router.back()
                  : router.replace('/')
            }
          >
            <Ionicons name="arrow-back" size={23} />
          </Button>
          <Text style={ui.h}>{title}</Text>
        </View>
        <Text style={ui.label}>
          Los retiros se registran sin transferir fondos.
        </Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
export function Wallet({ owner }: { owner: string }) {
  const { ops, commit, showToast } = useApp();
  const [method, setMethod] = useState('Pago Móvil'),
    [sum, setSum] = useState(''),
    [destination, setDestination] = useState('');
  const w = wallet(ops, owner);
  const rows = ops.requests.filter((r) => r.owner === owner);
  return (
    <>
      <View style={[ui.panel, { backgroundColor: C.primarySoft }]}>
        <Text style={ui.label}>SALDO DISPONIBLE</Text>
        <Text style={[ui.h, { fontSize: 34 }]}>{money(w.available)}</Text>
        <Text style={ui.sub}>
          Por validar {money(w.pending)} · Reservado {money(w.held)}
        </Text>
        <Text style={ui.sub}>
          Pagado {money(w.paid)} · Efectivo por rendir {money(w.cash)}
        </Text>
      </View>
      <View style={ui.panel}>
        <Text style={ui.title}>Solicitar retiro</Text>
        <Tabs
          items={['Pago Móvil', 'Transferencia']}
          active={method}
          select={setMethod}
        />
        <Field
          label="Monto en USD"
          value={sum}
          set={setSum}
          type="decimal-pad"
        />
        <Field
          label="Alias de destino · Omite los datos bancarios"
          value={destination}
          set={setDestination}
        />
        <Action
          dark
          title="Registrar solicitud"
          go={async () => {
            const id = uid();
            if (partnerMode) {
              if (amount(sum) <= 0 || !destination.trim())
                return showToast('Revisa el monto y el alias');
              try {
                await dispatch('withdraw', {
                  id,
                  cents: amount(sum),
                  label: method + ' · ' + destination.trim(),
                });
              } catch {
                return showToast('Revisa el saldo o la conexión.');
              }
            }
            const ok = commit((s) =>
              request(s, {
                id,
                owner,
                cents: amount(sum),
                time: Date.now(),
                state: 'Pendiente',
                destination: destination.trim(),
                method,
              })
            );
            if (ok) {
              setSum('');
              setDestination('');
            }
            showToast(
              ok
                ? 'Retiro pendiente de revisión'
                : w.cash
                  ? 'Primero entrega el efectivo a administración'
                  : 'Revisa saldo, monto y destino'
            );
          }}
        />
      </View>
      <Text style={ui.title}>Mis retiros</Text>
      {!rows.length && (
        <Text style={ui.sub}>Tus solicitudes aparecerán aquí.</Text>
      )}
      {rows.map((r) => (
        <View style={ui.panel} key={r.id}>
          <Text style={ui.title}>
            {money(r.cents)} · {r.state}
          </Text>
          <Text style={ui.sub}>
            {new Date(r.time).toLocaleString()} · {r.method} · {r.destination}
          </Text>
          <Text selectable>{r.receipt || r.id}</Text>
        </View>
      ))}
    </>
  );
}
