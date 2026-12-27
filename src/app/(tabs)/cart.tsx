import { useCatalog } from '@/context/useCatalog';
import { SavedAddressPicker } from '@/components/AddressPicker';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import { COLORS, SHADOWS } from '@/theme/colors';

const TIP_OPTIONS = [
  { label: 'Sin propina', rate: 0 },
  { label: '5%', rate: 0.05 },
  { label: '10%', rate: 0.1 },
  { label: '15%', rate: 0.15 },
];

export default function CartScreen() {
  const { PRODUCTS, getStoreById, getProductById } = useCatalog();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    cart,
    cartCount,
    ops,
    cartSubtotal,
    cartDeliveryFee,
    cartDiscount,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    addToCart,
    updateCartQuantity,
    clearCart,
    profile,
    placeOrder,
  } = useApp();

  const [addressModal, setAddressModal] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [tipRate, setTipRate] = useState(0.05);

  const [paymentMethods] = useState([
    {
      id: 'visa',
      title: 'Tarjeta Visa •••• 4242',
      subtitle: 'Pago instantáneo 1-clic',
      icon: 'card-outline' as const,
    },
    {
      id: 'wallet',
      title: Platform.OS === 'ios' ? 'Apple Pay' : 'Google Pay / Billetera',
      subtitle: 'Sin comisiones adicionales',
      icon: 'phone-portrait-outline' as const,
    },
    {
      id: 'transfer',
      title: 'Pago Móvil / Transferencia',
      subtitle: 'Confirmación inmediata',
      icon: 'swap-horizontal-outline' as const,
    },
    {
      id: 'cash',
      title: 'Efectivo al recibir',
      subtitle: 'Paga directamente al repartidor',
      icon: 'cash-outline' as const,
    },
  ]);
  const [selectedPayId, setSelectedPayId] = useState('visa');

  // Sugerencias inteligentes (Hielo y Cigarros si faltan en el carrito)
  const upsellProducts = useMemo(() => {
    const inCartIds = new Set(cart.map((c) => c.productId));
    return PRODUCTS.filter(
      (p) =>
        !inCartIds.has(p.id) &&
        (p.id === 'prod-hielo-cristal-5kg' ||
          p.id === 'prod-marlboro-gold' ||
          p.id === 'prod-hielo-frappe-express' ||
          p.id === 'prod-lucky-strike-mint')
    ).slice(0, 3);
  }, [cart, PRODUCTS]);

  const tipAmount = Number((cartSubtotal * tipRate).toFixed(2));
  const grandTotal = Math.max(
    0,
    Number(
      (
        cartSubtotal +
        cartDeliveryFee -
        cartDiscount +
        tipAmount +
        ops.fee / 100
      ).toFixed(2)
    )
  );

  const selectedMethodObj =
    paymentMethods.find((m) => m.id === selectedPayId) || paymentMethods[0];

  const placing=React.useRef(false);
  const handleCheckout = async () => {
    if(placing.current)return;
    if (!profile.address.trim()) {
      setAddressModal(true);
      return;
    }
    placing.current=true;
    const order = await placeOrder({
      tipRate,
      paymentMethod: selectedMethodObj.title,
    });
    placing.current=false;
    if (order) {
      router.push({
        pathname: '/order/[id]',
        params: { id: order.id },
      });
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop:
              Math.max(insets.top, Platform.OS === 'web' ? 18 : 12) + 8,
          },
        ]}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.pageTitle}>Mi carrito</Text>
            <Text style={styles.pageSub}>
              {cartCount > 0
                ? `${cartCount} producto${cartCount > 1 ? 's' : ''} listos para entregar`
                : 'Agrega tus bebidas, cigarros o hielo'}
            </Text>
          </View>
          {cart.length > 0 ? (
            <MotionButton onPress={clearCart} style={styles.clearBtn}>
              <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
              <Text style={styles.clearBtnText}>Vaciar</Text>
            </MotionButton>
          ) : null}
        </View>

        {cart.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons
                name="bag-handle-outline"
                size={38}
                color={COLORS.ink}
              />
            </View>
            <Text style={styles.emptyTitle}>Tu carrito está vacío</Text>
            <Text style={styles.emptySub}>
              Explora licorerías abiertas 24/7 o repite uno de tus pedidos
              frecuentes en un toque.
            </Text>

            <View style={styles.emptyActions}>
              <MotionButton
                onPress={() => router.push('/')}
                style={styles.primaryEmptyBtn}
              >
                <Text style={styles.primaryEmptyBtnText}>
                  Explorar Negocios
                </Text>
              </MotionButton>
              <MotionButton
                onPress={() => router.push('/favorites')}
                style={styles.secondaryEmptyBtn}
              >
                <Ionicons name="repeat-outline" size={17} color={COLORS.ink} />
                <Text style={styles.secondaryEmptyBtnText}>Repetir pedido</Text>
              </MotionButton>
            </View>
          </View>
        ) : (
          <>
            {/* Dirección de entrega */}
            <MotionButton
              onPress={() => setAddressModal(true)}
              style={styles.addressCard}
            >
              <View style={styles.addressIconBox}>
                <Ionicons name="location" size={19} color={COLORS.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.addressLabel}>Dirección de entrega</Text>
                <Text numberOfLines={1} style={styles.addressValue}>
                  {profile.address || 'Elegir dirección'}
                </Text>
                {profile.notes ? (
                  <Text numberOfLines={1} style={styles.addressNotes}>
                    Nota: {profile.notes}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.changeLink}>Cambiar</Text>
            </MotionButton>

            {/* Productos en el Carrito */}
            <View style={styles.cardBlock}>
              <Text style={styles.blockTitle}>Tus productos</Text>
              {cart.map((item) => {
                const product = getProductById(item.productId);
                const store = getStoreById(item.storeId);
                if (!product)
                  return (
                    <MotionButton
                      key={item.key}
                      onPress={() =>
                        updateCartQuantity(item.key, -item.quantity)
                      }
                    >
                      <Text style={styles.changeLink}>
                        Producto no disponible · Quitar del carrito
                      </Text>
                    </MotionButton>
                  );

                return (
                  <View key={item.key} style={styles.cartItemRow}>
                    <MotionButton
                      onPress={() =>
                        router.push({
                          pathname: '/product/[id]',
                          params: { id: product.id },
                        })
                      }
                    >
                      <Image
                        source={{ uri: product.image }}
                        style={styles.itemThumb}
                        contentFit="cover"
                      />
                    </MotionButton>

                    <View style={{ flex: 1 }}>
                      {store ? (
                        <MotionButton
                          onPress={() =>
                            router.push({
                              pathname: '/store/[id]',
                              params: { id: store.id },
                            })
                          }
                        >
                          <Text style={styles.itemStore}>{store.name}</Text>
                        </MotionButton>
                      ) : null}
                      <Text numberOfLines={1} style={styles.itemName}>
                        {product.name}
                      </Text>
                      <Text style={styles.itemPres}>
                        {item.presentation.label}
                      </Text>
                      <Text style={styles.itemPrice}>
                        ${(item.presentation.price * item.quantity).toFixed(2)}
                      </Text>
                    </View>

                    <View style={styles.stepperCapsule}>
                      <MotionButton
                        hitSlop={6}
                        onPress={() => updateCartQuantity(item.key, -1)}
                        style={styles.stepBtn}
                      >
                        <Ionicons
                          name={
                            item.quantity === 1 ? 'trash-outline' : 'remove'
                          }
                          size={15}
                          color={
                            item.quantity === 1 ? COLORS.danger : COLORS.ink
                          }
                        />
                      </MotionButton>
                      <Text style={styles.stepCount}>{item.quantity}</Text>
                      <MotionButton
                        hitSlop={6}
                        onPress={() => updateCartQuantity(item.key, 1)}
                        style={styles.stepBtn}
                      >
                        <Ionicons name="add" size={15} color={COLORS.ink} />
                      </MotionButton>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Cross-sell inteligente: ¿Te falta hielo o cigarros? */}
            {upsellProducts.length > 0 ? (
              <View style={styles.upsellSection}>
                <Text style={styles.upsellHeading}>
                  ¿Te falta hielo o cigarros? Agrega en 1 toque
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10 }}
                >
                  {upsellProducts.map((up) => (
                    <View key={up.id} style={styles.upsellCard}>
                      <Image
                        source={{ uri: up.image }}
                        style={styles.upsellImg}
                        contentFit="cover"
                      />
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={styles.upsellName}>
                          {up.name}
                        </Text>
                        <Text style={styles.upsellSub}>
                          {up.presentations[0].label} · $
                          {up.presentations[0].price.toFixed(2)}
                        </Text>
                      </View>
                      <MotionButton
                        onPress={() => addToCart(up, up.presentations[0], 1)}
                        style={styles.upsellAddBtn}
                      >
                        <Ionicons name="add" size={18} color={COLORS.ink} />
                      </MotionButton>
                    </View>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* Cupón promocional */}
            <View style={styles.cardBlock}>
              <Text style={styles.blockTitle}>Cupón de descuento</Text>
              {appliedCoupon ? (
                <View style={styles.appliedCouponPill}>
                  <Ionicons
                    name="pricetag"
                    size={16}
                    color={COLORS.primaryDeep}
                  />
                  <Text style={styles.appliedCouponText}>
                    Código{' '}
                    <Text style={{ fontWeight: '800' }}>{appliedCoupon}</Text>{' '}
                    activo
                  </Text>
                  <MotionButton onPress={removeCoupon}>
                    <Text style={styles.removeCouponLink}>Quitar</Text>
                  </MotionButton>
                </View>
              ) : (
                <>
                  <View style={styles.couponInputRow}>
                    <TextInput
                      value={couponInput}
                      onChangeText={(t) => {
                        setCouponInput(t);
                        setCouponFeedback(null);
                      }}
                      placeholder="Ej. DRINKALO10 o ENVIOGRATIS"
                      placeholderTextColor={COLORS.textMuted}
                      autoCapitalize="characters"
                      style={styles.couponInput}
                    />
                    <MotionButton
                      onPress={() => {
                        const res = applyCoupon(couponInput);
                        setCouponFeedback(res.message);
                        if (res.ok) setCouponInput('');
                      }}
                      style={styles.applyCouponBtn}
                    >
                      <Text style={styles.applyCouponText}>Aplicar</Text>
                    </MotionButton>
                  </View>

                  <View style={styles.quickCouponsRow}>
                    {['DRINKALO10', 'ENVIOGRATIS'].map((code) => (
                      <MotionButton
                        key={code}
                        onPress={() => applyCoupon(code)}
                        style={styles.quickCouponChip}
                      >
                        <Ionicons
                          name="sparkles-outline"
                          size={12}
                          color={COLORS.primaryDeep}
                        />
                        <Text style={styles.quickCouponText}>Usar {code}</Text>
                      </MotionButton>
                    ))}
                  </View>
                  {couponFeedback ? (
                    <Text style={styles.couponFeedback}>{couponFeedback}</Text>
                  ) : null}
                </>
              )}
            </View>

            {/* Propina al repartidor */}
            <View style={styles.cardBlock}>
              <Text style={styles.blockTitle}>Propina para tu repartidor</Text>
              <View style={styles.tipsRow}>
                {TIP_OPTIONS.map((opt) => {
                  const active = tipRate === opt.rate;
                  return (
                    <MotionButton
                      key={opt.label}
                      onPress={() => setTipRate(opt.rate)}
                      style={[styles.tipPill, active && styles.tipPillActive]}
                    >
                      <Text
                        style={[
                          styles.tipPillText,
                          active && { fontWeight: '800', color: COLORS.ink },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </MotionButton>
                  );
                })}
              </View>
            </View>

            {/* Métodos de Pago */}
            <View style={styles.cardBlock}>
              <View style={styles.payHeaderRow}>
                <Text style={styles.blockTitle}>
                  Sin cobro ni despacho
                </Text>
              </View>

              {paymentMethods.map((pm) => {
                const selected = pm.id === selectedPayId;
                return (
                  <MotionButton
                    key={pm.id}
                    onPress={() => setSelectedPayId(pm.id)}
                    style={[
                      styles.payMethodRow,
                      selected && styles.payMethodRowActive,
                    ]}
                  >
                    <View
                      style={[
                        styles.payIconCircle,
                        selected && { backgroundColor: COLORS.primary },
                      ]}
                    >
                      <Ionicons name={pm.icon} size={18} color={COLORS.ink} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.payTitle}>{pm.title}</Text>
                      <Text style={styles.paySub}>{pm.subtitle}</Text>
                    </View>
                    <Ionicons
                      name={selected ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={selected ? COLORS.primaryDeep : COLORS.textMuted}
                    />
                  </MotionButton>
                );
              })}
            </View>

            {/* Desglose y Botón de Pago */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Subtotal productos</Text>
                <Text style={styles.summaryVal}>
                  ${cartSubtotal.toFixed(2)}
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Costo de envío</Text>
                <Text
                  style={[
                    styles.summaryVal,
                    cartDeliveryFee === 0 && { color: COLORS.primaryDeep },
                  ]}
                >
                  {cartDeliveryFee === 0
                    ? 'Gratis'
                    : `$${cartDeliveryFee.toFixed(2)}`}
                </Text>
              </View>
              {cartDiscount > 0 ? (
                <View style={styles.summaryLine}>
                  <Text
                    style={[styles.summaryLabel, { color: COLORS.success }]}
                  >
                    Descuento ({appliedCoupon})
                  </Text>
                  <Text style={[styles.summaryVal, { color: COLORS.success }]}>
                    -${cartDiscount.toFixed(2)}
                  </Text>
                </View>
              ) : null}
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Servicio</Text>
                <Text style={styles.summaryVal}>
                  ${(ops.fee / 100).toFixed(2)}
                </Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Propina repartidor</Text>
                <Text style={styles.summaryVal}>${tipAmount.toFixed(2)}</Text>
              </View>

              <View style={styles.totalDivider} />

              <View style={styles.summaryLine}>
                <Text style={styles.grandTotalLabel}>Total a pagar</Text>
                <Text style={styles.grandTotalVal}>
                  ${grandTotal.toFixed(2)}
                </Text>
              </View>

              <MotionButton
                onPress={handleCheckout}
                style={styles.payConfirmBtn}
              >
                <View>
                  <Text style={styles.payConfirmSub}>
                    Pagar con {selectedMethodObj.title}
                  </Text>
                  <Text style={styles.payConfirmMain}>
                    Confirmar Pedido · ${grandTotal.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.payArrowCircle}>
                  <Ionicons name="checkmark" size={20} color={COLORS.ink} />
                </View>
              </MotionButton>
            </View>
          </>
        )}
      </ScrollView>

      {addressModal && (
        <SavedAddressPicker onClose={() => setAddressModal(false)} />
      )}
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
    paddingBottom: 126,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.ink,
  },
  pageSub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 26,
    padding: 28,
    alignItems: 'center',
    marginTop: 12,
    ...SHADOWS.soft,
  },
  emptyIconCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 22,
  },
  emptyActions: {
    width: '100%',
    gap: 10,
  },
  primaryEmptyBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    ...SHADOWS.pastel,
  },
  primaryEmptyBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  secondaryEmptyBtn: {
    backgroundColor: COLORS.chipBg,
    paddingVertical: 13,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryEmptyBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  addressCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
    ...SHADOWS.soft,
  },
  addressIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  addressValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 1,
  },
  addressNotes: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  changeLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primaryDeep,
  },
  cardBlock: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    ...SHADOWS.soft,
  },
  blockTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 12,
  },
  cartItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  itemThumb: {
    width: 62,
    height: 62,
    borderRadius: 15,
    backgroundColor: COLORS.cardMedia,
  },
  itemStore: {
    fontSize: 11,
    color: COLORS.primaryDeep,
    fontWeight: '600',
  },
  itemName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 1,
  },
  itemPres: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  itemPrice: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 3,
  },
  stepperCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 5,
    gap: 8,
  },
  stepBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCount: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink,
    minWidth: 14,
    textAlign: 'center',
  },
  upsellSection: {
    marginBottom: 14,
  },
  upsellHeading: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 9,
  },
  upsellCard: {
    width: 235,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...SHADOWS.soft,
  },
  upsellImg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.cardMedia,
  },
  upsellName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  upsellSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  upsellAddBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  couponInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 14,
    paddingHorizontal: 13,
    height: 44,
    fontSize: 13,
    color: COLORS.ink,
  },
  applyCouponBtn: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyCouponText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  quickCouponsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  quickCouponChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryTint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  quickCouponText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primaryDeep,
  },
  couponFeedback: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  appliedCouponPill: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appliedCouponText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.ink,
  },
  removeCouponLink: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  tipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tipPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.chipBg,
    alignItems: 'center',
  },
  tipPillActive: {
    backgroundColor: COLORS.primary,
  },
  tipPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  payHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  payMethodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 11,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  payMethodRowActive: {
    backgroundColor: COLORS.primaryTint,
    borderColor: COLORS.primary,
  },
  payIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  paySub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 18,
    ...SHADOWS.floating,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  summaryVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  totalDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 10,
  },
  grandTotalLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  grandTotalVal: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.ink,
  },
  payConfirmBtn: {
    marginTop: 14,
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 12,
    paddingLeft: 20,
    paddingRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.pastel,
  },
  payConfirmSub: {
    fontSize: 10.5,
    color: '#1E293B',
    fontWeight: '600',
  },
  payConfirmMain: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
  },
  payArrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  fieldInput: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: COLORS.ink,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  saveCardBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  saveCardBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
