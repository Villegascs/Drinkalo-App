import { Action, Field, ui } from '@/components/OperationsUI';
import { uid } from '@/services/operations';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OrderStatus, useApp } from '@/context/AppContext';
import { COLORS, SHADOWS } from '@/theme/colors';

const STEPS: {
  status: OrderStatus;
  label: string;
  icon:
    | 'receipt-outline'
    | 'Snow-outline'
    | 'wine-outline'
    | 'bicycle-outline'
    | 'checkmark-done-outline';
}[] = [
  { status: 'Confirmado', label: 'Pedido recibido', icon: 'receipt-outline' },
  {
    status: 'Preparando en negocio',
    label: 'Empacando en frío en el negocio',
    icon: 'wine-outline',
  },
  {
    status: 'Repartidor en camino',
    label: 'Repartidor en ruta con bolso térmico',
    icon: 'bicycle-outline',
  },
  {
    status: 'Entregado',
    label: 'Entregado en tu dirección',
    icon: 'checkmark-done-outline',
  },
];

export default function OrderTrackingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [reason, setReason] = React.useState('');
  const { orders, reorderToCart, ops, commit, currentDriverId, showToast } =
    useApp();

  const order = orders.find((o) => o.id === id);
  const currentStepIdx = STEPS.findIndex((s) => s.status === order?.status);

  if (!order) {
    return (
      <View
        style={[
          styles.screen,
          { justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <Text>Pedido no encontrado</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop:
              Math.max(insets.top, Platform.OS === 'web' ? 18 : 12) + 6,
          },
        ]}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <MotionButton
            onPress={() => router.replace('/')}
            style={styles.circleBtn}
          >
            <Ionicons name="chevron-back" size={21} color={COLORS.ink} />
          </MotionButton>
          <Text style={styles.headerTitle}>Pedido #{order.id}</Text>
          <MotionButton
            onPress={() => router.push('/support')}
            style={styles.circleBtn}
          >
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={20}
              color={COLORS.ink}
            />
          </MotionButton>
        </View>

        {/* Tarjeta Hero de Estado en Azul Pastel */}
        <View style={styles.heroStatusCard}>
          <View style={styles.etaBadge}>
            <Ionicons name="time-outline" size={14} color={COLORS.white} />
            <Text style={styles.etaBadgeText}>{order.eta}</Text>
          </View>
          <Text style={styles.heroStatusTitle}>{order.status}</Text>
          <Text style={styles.heroStoreName}>{order.storeName}</Text>

          {order.code && !['Entregado', 'Cancelado'].includes(order.status) && (
            <Text selectable style={styles.heroStoreName}>
              Código de entrega · {order.code} · Compártelo al recibir
            </Text>
          )}
        </View>

        <View style={ui.panel}>
          <Text style={ui.title}>Ayuda con este pedido</Text>
          {ops.issues
            .filter((i) => i.owner === currentDriverId && i.order === order.id)
            .map((i) => (
              <Text key={i.id}>
                {i.reason} · {i.resolution || 'En revisión'}
              </Text>
            ))}
          <Field
            label="Problema o solicitud de reembolso"
            value={reason}
            set={setReason}
          />
          <Action
            title="Enviar a administración"
            go={() => {
              if (!reason.trim()) return showToast('Describe el problema');
              commit((s) => ({
                ...s,
                issues: [
                  {
                    id: uid(),
                    owner: currentDriverId,
                    order: order.id,
                    reason: reason.trim(),
                  },
                  ...s.issues,
                ],
              }));
              setReason('');
              showToast('Reclamo registrado');
            }}
          />
        </View>
        {/* Línea de tiempo del pedido */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Seguimiento del pedido</Text>
          {STEPS.map((step, idx) => {
            const done = idx <= currentStepIdx;
            const current = idx === currentStepIdx;
            return (
              <View key={step.status} style={styles.timelineRow}>
                <View style={styles.timelineLeft}>
                  <View
                    style={[
                      styles.stepCircle,
                      done && styles.stepCircleDone,
                      current && styles.stepCircleCurrent,
                    ]}
                  >
                    <Ionicons
                      name={
                        step.icon === 'Snow-outline'
                          ? 'snow-outline'
                          : step.icon
                      }
                      size={16}
                      color={done ? COLORS.ink : COLORS.textMuted}
                    />
                  </View>
                  {idx < STEPS.length - 1 ? (
                    <View
                      style={[
                        styles.stepLine,
                        idx < currentStepIdx && styles.stepLineDone,
                      ]}
                    />
                  ) : null}
                </View>

                <View style={styles.timelineBody}>
                  <Text
                    style={[
                      styles.stepTitle,
                      done && { color: COLORS.ink, fontWeight: '800' },
                    ]}
                  >
                    {step.status}
                  </Text>
                  <Text style={styles.stepSub}>{step.label}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Repartidor + Ayuda IA */}
        <View style={styles.card}>
          <View style={styles.courierRow}>
            <View style={styles.courierAvatar}>
              <Ionicons name="bicycle" size={22} color={COLORS.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.courierName}>{order.courierName}</Text>
              <Text style={styles.courierSub}>
                Repartidor verificado · Mochila isotérmica ★ 4.95
              </Text>
            </View>
            <MotionButton
              onPress={() => router.push('/support')}
              style={styles.helpBotPill}
            >
              <Ionicons name="sparkles" size={14} color={COLORS.ink} />
              <Text style={styles.helpBotText}>Soporte IA</Text>
            </MotionButton>
          </View>
        </View>

        {/* Resumen de Artículos */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Artículos del pedido</Text>
          {order.items.map((it, i) => (
            <View key={`${it.productId}-${i}`} style={styles.orderItemRow}>
              <Image
                source={{ uri: it.image }}
                style={styles.orderItemImg}
                contentFit="cover"
              />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={styles.orderItemName}>
                  {it.quantity}x {it.name}
                </Text>
                <Text style={styles.orderItemPres}>{it.presentationLabel}</Text>
              </View>
              <Text style={styles.orderItemPrice}>
                ${(it.unitPrice * it.quantity).toFixed(2)}
              </Text>
            </View>
          ))}

          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>
              {order.payment ?? 'Pago'} · {order.paymentMethod} · Sin cargo
            </Text>
            <Text style={styles.totalVal}>${order.total.toFixed(2)}</Text>
          </View>

          <MotionButton
            onPress={() => {
              reorderToCart(order.id);
              router.push('/cart');
            }}
            style={styles.reorderBtn}
          >
            <Ionicons name="repeat" size={18} color={COLORS.ink} />
            <Text style={styles.reorderBtnText}>Volver a pedir todo igual</Text>
          </MotionButton>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  heroStatusCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 26,
    padding: 20,
    marginBottom: 16,
    ...SHADOWS.pastel,
  },
  etaBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 10,
  },
  etaBadgeText: {
    color: COLORS.white,
    fontSize: 11.5,
    fontWeight: '700',
  },
  heroStatusTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.ink,
  },
  heroStoreName: {
    fontSize: 13.5,
    color: '#1E293B',
    fontWeight: '600',
    marginTop: 3,
  },
  simNextBtn: {
    marginTop: 14,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  simNextText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    ...SHADOWS.soft,
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 14,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineLeft: {
    alignItems: 'center',
  },
  stepCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleDone: {
    backgroundColor: COLORS.primarySoft,
  },
  stepCircleCurrent: {
    backgroundColor: COLORS.primary,
  },
  stepLine: {
    width: 2,
    height: 26,
    backgroundColor: COLORS.border,
  },
  stepLineDone: {
    backgroundColor: COLORS.primary,
  },
  timelineBody: {
    flex: 1,
    paddingBottom: 16,
  },
  stepTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  stepSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  courierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  courierAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  courierName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  courierSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  helpBotPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  helpBotText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
  },
  orderItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  orderItemImg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.cardMedia,
  },
  orderItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  orderItemPres: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  orderItemPrice: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 10,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  totalVal: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.ink,
  },
  reorderBtn: {
    marginTop: 14,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 12,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  reorderBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
