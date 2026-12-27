import {useCatalog} from '@/context/useCatalog';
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
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductCard } from '@/components/ProductCard';
import { StoreCard } from '@/components/StoreCard';
import { useApp } from '@/context/AppContext';
import { COLORS, SHADOWS } from '@/theme/colors';

type FavTab = 'productos' | 'frecuentes' | 'negocios';

export default function FavoritesScreen() {
  const {PRODUCTS, STORES}=useCatalog();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    favoriteProducts,
    followedStores,
    orders,
    reorderToCart,
    addToCart,
    cartCount,
  } = useApp();

  const [tab, setTab] = useState<FavTab>('productos');

  const favProductsList = useMemo(
    () => PRODUCTS.filter((p) => favoriteProducts.includes(p.id)),
    [favoriteProducts,PRODUCTS]
  );

  const favProductRows = useMemo(() => {
    const rows: typeof favProductsList[] = [];
    for (let i = 0; i < favProductsList.length; i += 2) {
      rows.push(favProductsList.slice(i, i + 2));
    }
    return rows;
  }, [favProductsList]);

  const followedStoresList = useMemo(
    () => STORES.filter((s) => followedStores.includes(s.id)),
    [followedStores,STORES]
  );

  // Productos comprados seguidamente calculados a partir del historial de pedidos
  const frequentSingleProducts = useMemo(() => {
    const counts = new Map<string, number>();
    orders.forEach((o) => {
      o.items.forEach((it) => {
        counts.set(it.productId, (counts.get(it.productId) || 0) + it.quantity);
      });
    });
    return PRODUCTS.filter((p) => counts.has(p.id)).sort(
      (a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0)
    );
  }, [orders,PRODUCTS]);

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, Platform.OS === 'web' ? 18 : 12) + 8,
          },
        ]}
      >
        <MotionButton onPress={()=>router.canGoBack()?router.back():router.replace('/')}><Text style={{fontWeight:'700',paddingVertical:10}}>‹ Volver</Text></MotionButton>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.pageTitle}>Favoritos y Frecuentes</Text>
            <Text style={styles.pageSub}>
              Tus bebidas favoritas y pedidos para repetir al instante
            </Text>
          </View>
          <MotionButton
            onPress={() => router.push('/cart')}
            style={styles.bagCircle}
          >
            <Ionicons name="bag-handle-outline" size={20} color={COLORS.ink} />
            {cartCount > 0 ? (
              <View style={styles.bagBadge}>
                <Text style={styles.bagBadgeText}>{cartCount}</Text>
              </View>
            ) : null}
          </MotionButton>
        </View>

        {/* Selector de pestañas en Azul Pastel */}
        <View style={styles.segmentedCapsule}>
          <MotionButton
            onPress={() => setTab('productos')}
            style={[
              styles.segBtn,
              tab === 'productos' && styles.segBtnActive,
            ]}
          >
            <Text
              style={[
                styles.segText,
                tab === 'productos' && styles.segTextActive,
              ]}
            >
              Favoritos ({favProductsList.length})
            </Text>
          </MotionButton>

          <MotionButton
            onPress={() => setTab('frecuentes')}
            style={[
              styles.segBtn,
              tab === 'frecuentes' && styles.segBtnActive,
            ]}
          >
            <Text
              style={[
                styles.segText,
                tab === 'frecuentes' && styles.segTextActive,
              ]}
            >
              Pedidos seguidos
            </Text>
          </MotionButton>

          <MotionButton
            onPress={() => setTab('negocios')}
            style={[
              styles.segBtn,
              tab === 'negocios' && styles.segBtnActive,
            ]}
          >
            <Text
              style={[
                styles.segText,
                tab === 'negocios' && styles.segTextActive,
              ]}
            >
              Tiendas ({followedStoresList.length})
            </Text>
          </MotionButton>
        </View>

        {/* TAB 1: PRODUCTOS FAVORITOS */}
        {tab === 'productos' ? (
          favProductsList.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="heart-outline" size={38} color={COLORS.primaryDeep} />
              <Text style={styles.emptyTitle}>Aún no tienes favoritos</Text>
              <Text style={styles.emptySub}>
                Toca el corazón en cualquier licor, cerveza, cigarro o bolsa de hielo para guardarlo aquí.
              </Text>
              <MotionButton
                onPress={() => router.push('/')}
                style={styles.ctaPill}
              >
                <Text style={styles.ctaPillText}>Explorar catálogo</Text>
              </MotionButton>
            </View>
          ) : (
            <>
              <MotionButton
                onPress={() => {
                  favProductsList.forEach((p) =>
                    addToCart(p, p.presentations[0], 1)
                  );
                }}
                style={styles.addAllBanner}
              >
                <View style={styles.addAllIcon}>
                  <Ionicons name="flash" size={18} color={COLORS.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addAllTitle}>
                    Armar carrito con mis favoritos
                  </Text>
                  <Text style={styles.addAllSub}>
                    Agrega tus {favProductsList.length} productos favoritos de una vez
                  </Text>
                </View>
                <Text style={styles.addAllAction}>Agregar todo</Text>
              </MotionButton>

              {favProductRows.map((row, idx) => (
                <View key={`fav-r-${idx}`} style={styles.gridRow}>
                  <View style={styles.gridCol}>
                    <ProductCard product={row[0]} />
                  </View>
                  <View style={styles.gridCol}>
                    {row[1] ? (
                      <ProductCard product={row[1]} />
                    ) : (
                      <View style={{ flex: 1 }} />
                    )}
                  </View>
                </View>
              ))}
            </>
          )
        ) : null}

        {/* TAB 2: PEDIDOS SEGUIDOS / REPETIR PEDIDO */}
        {tab === 'frecuentes' ? (
          <>
            {frequentSingleProducts.length > 0 ? (
              <View style={{ marginBottom: 18 }}>
                <Text style={styles.subHeading}>Lo que pides seguidamente</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10 }}
                >
                  {frequentSingleProducts.map((prod) => (
                    <View key={prod.id} style={styles.freqMiniCard}>
                      <Image
                        source={{ uri: prod.image }}
                        style={styles.freqMiniImg}
                        contentFit="cover"
                      />
                      <Text numberOfLines={1} style={styles.freqMiniName}>
                        {prod.name}
                      </Text>
                      <Text style={styles.freqMiniPrice}>
                        ${prod.basePrice.toFixed(2)}
                      </Text>
                      <MotionButton
                        onPress={() => addToCart(prod, prod.presentations[0], 1)}
                        style={styles.freqMiniBtn}
                      >
                        <Ionicons name="add" size={14} color={COLORS.ink} />
                        <Text style={styles.freqMiniBtnText}>Pedir</Text>
                      </MotionButton>
                    </View>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <Text style={styles.subHeading}>Tus combos y pedidos anteriores</Text>

            {orders.map((ord) => (
              <View key={ord.id} style={styles.orderCard}>
                <View style={styles.orderTop}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.orderTitleRow}>
                      <Text style={styles.orderStore}>{ord.storeName}</Text>
                      <View
                        style={[
                          styles.statusTag,
                          ord.status !== 'Entregado' && {
                            backgroundColor: COLORS.primary,
                          },
                        ]}
                      >
                        <Text style={styles.statusTagText}>{ord.status}</Text>
                      </View>
                    </View>
                    <Text style={styles.orderMeta}>
                      Pedido #{ord.id} · {ord.createdAt}
                    </Text>
                  </View>
                  <Text style={styles.orderTotal}>${ord.total.toFixed(2)}</Text>
                </View>

                <View style={styles.orderItemsPreview}>
                  {ord.items.map((it, i) => (
                    <View key={`${ord.id}-${i}`} style={styles.previewPill}>
                      <Image
                        source={{ uri: it.image }}
                        style={styles.previewThumb}
                        contentFit="cover"
                      />
                      <Text numberOfLines={1} style={styles.previewText}>
                        {it.quantity}x {it.name} ({it.presentationLabel})
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={styles.orderActionsRow}>
                  <MotionButton
                    onPress={() =>
                      router.push({
                        pathname: '/order/[id]',
                        params: { id: ord.id },
                      })
                    }
                    style={styles.detailGhostBtn}
                  >
                    <Text style={styles.detailGhostText}>Ver detalle</Text>
                  </MotionButton>

                  <MotionButton
                    onPress={() => {
                      reorderToCart(ord.id);
                      router.push('/cart');
                    }}
                    style={styles.repeatOrderBtn}
                  >
                    <Ionicons name="repeat" size={16} color={COLORS.ink} />
                    <Text style={styles.repeatOrderText}>Pedir de nuevo</Text>
                  </MotionButton>
                </View>
              </View>
            ))}
          </>
        ) : null}

        {/* TAB 3: NEGOCIOS SEGUIDOS */}
        {tab === 'negocios' ? (
          followedStoresList.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons
                name="storefront-outline"
                size={38}
                color={COLORS.primaryDeep}
              />
              <Text style={styles.emptyTitle}>No sigues ningún negocio aún</Text>
              <Text style={styles.emptySub}>
                Entra a tu licorería favorita y pulsa &quot;Seguir&quot; para tener acceso rápido aquí.
              </Text>
              <MotionButton
                onPress={() => router.push('/')}
                style={styles.ctaPill}
              >
                <Text style={styles.ctaPillText}>Ver negocios</Text>
              </MotionButton>
            </View>
          ) : (
            followedStoresList.map((st) => <StoreCard key={st.id} store={st} />)
          )
        ) : null}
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
    paddingBottom: 126,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.ink,
  },
  pageSub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  bagCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...SHADOWS.soft,
  },
  bagBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bagBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.ink,
  },
  segmentedCapsule: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    padding: 5,
    flexDirection: 'row',
    marginBottom: 18,
    ...SHADOWS.soft,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: COLORS.primary,
  },
  segText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  segTextActive: {
    color: COLORS.ink,
    fontWeight: '800',
  },
  addAllBanner: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 20,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  addAllIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAllTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  addAllSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  addAllAction: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORS.primaryDeep,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 14,
  },
  gridCol: {
    flex: 1,
  },
  subHeading: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 12,
  },
  freqMiniCard: {
    width: 138,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 10,
    ...SHADOWS.soft,
  },
  freqMiniImg: {
    width: '100%',
    height: 86,
    borderRadius: 13,
    backgroundColor: COLORS.cardMedia,
    marginBottom: 8,
  },
  freqMiniName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  freqMiniPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 2,
    marginBottom: 8,
  },
  freqMiniBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  freqMiniBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    ...SHADOWS.soft,
  },
  orderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  orderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  orderStore: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  statusTag: {
    backgroundColor: COLORS.chipBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  orderMeta: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  orderTotal: {
    fontSize: 16.5,
    fontWeight: '900',
    color: COLORS.ink,
  },
  orderItemsPreview: {
    gap: 6,
    marginBottom: 14,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 7,
  },
  previewThumb: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.cardMedia,
  },
  previewText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.ink,
    fontWeight: '600',
  },
  orderActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  detailGhostBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: COLORS.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailGhostText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  repeatOrderBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 11,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  repeatOrderText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.soft,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 8,
  },
  ctaPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
  },
  ctaPillText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
