import {useCatalog} from '@/context/useCatalog';
import { SavedAddressPicker } from '@/components/AddressPicker';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductCard } from '@/components/ProductCard';
import { PromoCarousel } from '@/components/PromoCarousel';
import { StoreCard } from '@/components/StoreCard';
import { useApp } from '@/context/AppContext';
import {
  CATEGORIES,
  CategoryId,
} from '@/data/catalog';
import { COLORS, SHADOWS } from '@/theme/colors';

export default function HomeScreen() {
  const {PRODUCTS, STORES}=useCatalog();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    profile,
    cartCount,
    activeOrder,
  } = useApp();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [showAllStores, setShowAllStores] = useState(false);

  // Filtros rápidos
  const [filterModal, setFilterModal] = useState(false);
  const [onlyFreeDelivery, setOnlyFreeDelivery] = useState(false);
  const [onlyCold, setOnlyCold] = useState(false);
  const [sortByPriceAsc, setSortByPriceAsc] = useState(false);

  // Modal rápido de dirección
  const [addressModal, setAddressModal] = useState(false);

  const filteredStores = useMemo(() => {
    return STORES.filter((s) => {
      if (selectedCategory !== 'all' && !s.categories.includes(selectedCategory)) {
        return false;
      }
      if (onlyFreeDelivery && s.deliveryFee > 0) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = s.name.toLowerCase().includes(q);
        const matchTags = s.tags.some((t) => t.toLowerCase().includes(q));
        const hasMatchingProd = PRODUCTS.some(
          (p) => p.storeId === s.id && p.name.toLowerCase().includes(q)
        );
        return matchName || matchTags || hasMatchingProd;
      }
      return true;
    });
  }, [PRODUCTS,STORES,selectedCategory, onlyFreeDelivery, search]);

  const filteredProducts = useMemo(() => {
    let list = PRODUCTS.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) {
        return false;
      }
      if (onlyCold && !p.isColdGuaranteed) return false;
      if (onlyFreeDelivery) {
        const st = STORES.find((s) => s.id === p.storeId);
        if (st && st.deliveryFee > 0) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortByPriceAsc) {
      list = [...list].sort((a, b) => a.basePrice - b.basePrice);
    }
    return list;
  }, [PRODUCTS,STORES,selectedCategory, onlyCold, onlyFreeDelivery, search, sortByPriceAsc]);

  const activeFiltersCount =
    (onlyFreeDelivery ? 1 : 0) + (onlyCold ? 1 : 0) + (sortByPriceAsc ? 1 : 0);

  // Dividir productos en filas de 2 columnas para mantener layout limpio en todas las plataformas
  const productRows = useMemo(() => {
    const rows: typeof filteredProducts[] = [];
    for (let i = 0; i < filteredProducts.length; i += 2) {
      rows.push(filteredProducts.slice(i, i + 2));
    }
    return rows;
  }, [filteredProducts]);

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top, Platform.OS === 'web' ? 18 : 12) + 6 },
        ]}
      >
        {/* Top Bar inspirado en la referencia: botón circular izquierda + ubicación + bolsa derecha */}
        <View style={styles.topBar}>
          <MotionButton
            onPress={() => {
              setAddressModal(true);
            }}
            style={styles.circleIconBtn}
          >
            <Ionicons name="menu-outline" size={22} color={COLORS.ink} />
          </MotionButton>

          <MotionButton
            onPress={() => {
              setAddressModal(true);
            }}
            style={styles.locationPill}
          >
            <View style={styles.locationDot}>
              <Ionicons name="location" size={13} color={COLORS.ink} />
            </View>
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.deliverToLabel}>Entregar ahora en</Text>
              <Text numberOfLines={1} style={styles.addressText}>
                {profile.address || 'Elegir dirección'}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={15} color={COLORS.textSecondary} />
          </MotionButton>

          <MotionButton
            onPress={() => router.push('/cart')}
            style={styles.circleIconBtn}
          >
            <Ionicons name="bag-handle-outline" size={21} color={COLORS.ink} />
            {cartCount > 0 ? (
              <View style={styles.topBagBadge}>
                <Text style={styles.topBagBadgeText}>{cartCount}</Text>
              </View>
            ) : null}
          </MotionButton>
        </View>

        {/* Banner en vivo si hay un pedido activo */}
        {activeOrder ? (
          <MotionButton
            onPress={() =>
              router.push({
                pathname: '/order/[id]',
                params: { id: activeOrder.id },
              })
            }
            style={styles.liveOrderStrip}
          >
            <View style={styles.livePulseCircle}>
              <Ionicons name="bicycle" size={17} color={COLORS.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.liveOrderTitle}>
                Pedido #{activeOrder.id} · {activeOrder.status}
              </Text>
              <Text style={styles.liveOrderSub}>
                {activeOrder.storeName} · {activeOrder.eta}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.ink} />
          </MotionButton>
        ) : null}

        {/* Barra de búsqueda + botón de filtros (idéntico a la imagen de referencia) */}
        <View style={styles.searchCapsule}>
          <Ionicons name="search-outline" size={20} color={COLORS.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="¿Qué bebida, cigarro o hielo buscas?"
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {search.length > 0 ? (
            <MotionButton onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </MotionButton>
          ) : null}
          <View style={styles.searchDivider} />
          <MotionButton
            onPress={() => setFilterModal(true)}
            hitSlop={8}
            style={styles.filterBtn}
          >
            <Ionicons name="options-outline" size={20} color={COLORS.ink} />
            {activeFiltersCount > 0 ? <View style={styles.filterDot} /> : null}
          </MotionButton>
        </View>

        {/* Carrusel interactivo y automático de anuncios en Azul Pastel */}
        <PromoCarousel onSelectCategory={setSelectedCategory} />

        {/* Sección Categorías (Tarjetas horizontales con título a la izquierda e imagen a la derecha) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Categorías</Text>
          {selectedCategory !== 'all' ? (
            <MotionButton onPress={() => setSelectedCategory('all')}>
              <Text style={styles.seeAllText}>Ver todo</Text>
            </MotionButton>
          ) : (
            <MotionButton onPress={() => setShowAllStores((v) => !v)}>
              <Text style={styles.seeAllText}>Explorar</Text>
            </MotionButton>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <MotionButton
                key={cat.id}
                onPress={() =>
                  setSelectedCategory(isSelected ? 'all' : cat.id)
                }
                style={[
                  styles.categoryCard,
                  isSelected && styles.categoryCardActive,
                ]}
              >
                <View style={styles.categoryTextCol}>
                  <Text
                    style={[
                      styles.categoryTitle,
                      isSelected && { color: COLORS.ink, fontWeight: '800' },
                    ]}
                  >
                    {cat.title}
                  </Text>
                </View>
                <Image
                  source={{ uri: cat.image }}
                  style={styles.categoryThumb}
                  contentFit="cover"
                />
              </MotionButton>
            );
          })}
        </ScrollView>

        {/* Sección Productos Destacados (Grid de 2 columnas tal cual "New Arrival" de la referencia) */}
        <View style={[styles.sectionHeader, { marginTop: 18 }]}>
          <Text style={styles.sectionTitle}>
            {selectedCategory === 'all'
              ? 'Más pedidos hoy'
              : `Destacados en ${
                  CATEGORIES.find((c) => c.id === selectedCategory)?.title.replace(
                    '\n',
                    ' '
                  ) || ''
                }`}
          </Text>
          {selectedCategory !== 'all' || search ? (
            <MotionButton
              onPress={() => {
                setSelectedCategory('all');
                setSearch('');
              }}
            >
              <Text style={styles.seeAllText}>Limpiar</Text>
            </MotionButton>
          ) : (
            <MotionButton onPress={() => router.push('/favorites')}>
              <Text style={styles.seeAllText}>Mis favoritos</Text>
            </MotionButton>
          )}
        </View>

        {productRows.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={32} color={COLORS.primaryDeep} />
            <Text style={styles.emptyText}>
              No hay productos que coincidan con tu búsqueda.
            </Text>
            <MotionButton
              onPress={() => {
                setSearch('');
                setSelectedCategory('all');
                setOnlyCold(false);
                setOnlyFreeDelivery(false);
              }}
              style={styles.resetPill}
            >
              <Text style={styles.resetPillText}>Ver todo el catálogo</Text>
            </MotionButton>
          </View>
        ) : (
          productRows.map((row, rIdx) => (
            <View key={`row-${rIdx}`} style={styles.gridRow}>
              <View style={styles.gridCol}>
                <ProductCard product={row[0]} />
              </View>
              <View style={styles.gridCol}>
                {row[1] ? <ProductCard product={row[1]} /> : <View style={{ flex: 1 }} />}
              </View>
            </View>
          ))
        )}
        {/* Sección Negocios / Licorerías con Subpáginas dedicadas */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Negocios disponibles</Text>
            <Text style={styles.sectionSub}>
              Toca cualquier negocio para entrar a su tienda
            </Text>
          </View>
          <MotionButton onPress={() => setShowAllStores((prev) => !prev)}>
            <Text style={styles.seeAllText}>
              {showAllStores ? 'Compactar' : 'Ver todos'}
            </Text>
          </MotionButton>
        </View>

        {filteredStores.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No encontramos negocios con ese filtro.
            </Text>
          </View>
        ) : showAllStores ? (
          <View>
            {filteredStores.map((store) => (
              <StoreCard key={store.id} store={store} />
            ))}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storesHorizontal}
          >
            {filteredStores.map((store) => (
              <StoreCard key={store.id} store={store} compact />
            ))}
          </ScrollView>
        )}

      </ScrollView>

      {/* Modal de Filtros Rápidos */}
      <Modal
        visible={filterModal}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModal(false)}
      >
        <Pressable
          onPress={() => setFilterModal(false)}
          style={styles.modalBackdrop}
        >
          <Pressable onPress={() => {}} style={styles.sheetCard}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filtrar catálogo</Text>
              <MotionButton onPress={() => setFilterModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </MotionButton>
            </View>

            <MotionButton
              onPress={() => setOnlyFreeDelivery((v) => !v)}
              style={[
                styles.filterOption,
                onlyFreeDelivery && styles.filterOptionActive,
              ]}
            >
              <Ionicons
                name="bicycle-outline"
                size={20}
                color={COLORS.ink}
              />
              <Text style={styles.filterOptionText}>Solo tiendas con Envío Gratis</Text>
              <Ionicons
                name={onlyFreeDelivery ? 'checkbox' : 'square-outline'}
                size={21}
                color={onlyFreeDelivery ? COLORS.primaryDeep : COLORS.textMuted}
              />
            </MotionButton>

            <MotionButton
              onPress={() => setOnlyCold((v) => !v)}
              style={[styles.filterOption, onlyCold && styles.filterOptionActive]}
            >
              <Ionicons name="snow-outline" size={20} color={COLORS.ink} />
              <Text style={styles.filterOptionText}>Garantía Ultra Frío (-2°C / Hielo)</Text>
              <Ionicons
                name={onlyCold ? 'checkbox' : 'square-outline'}
                size={21}
                color={onlyCold ? COLORS.primaryDeep : COLORS.textMuted}
              />
            </MotionButton>

            <MotionButton
              onPress={() => setSortByPriceAsc((v) => !v)}
              style={[
                styles.filterOption,
                sortByPriceAsc && styles.filterOptionActive,
              ]}
            >
              <Ionicons name="pricetag-outline" size={20} color={COLORS.ink} />
              <Text style={styles.filterOptionText}>Ordenar de menor a mayor precio</Text>
              <Ionicons
                name={sortByPriceAsc ? 'checkbox' : 'square-outline'}
                size={21}
                color={sortByPriceAsc ? COLORS.primaryDeep : COLORS.textMuted}
              />
            </MotionButton>

            <View style={styles.sheetActions}>
              <MotionButton
                onPress={() => {
                  setOnlyFreeDelivery(false);
                  setOnlyCold(false);
                  setSortByPriceAsc(false);
                }}
                style={styles.clearFilterBtn}
              >
                <Text style={styles.clearFilterText}>Limpiar</Text>
              </MotionButton>
              <MotionButton
                onPress={() => setFilterModal(false)}
                style={styles.applyFilterBtn}
              >
                <Text style={styles.applyFilterText}>Aplicar filtros</Text>
              </MotionButton>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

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
    paddingBottom: 120,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 16,
  },
  circleIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...SHADOWS.soft,
  },
  topBagBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  topBagBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.ink,
  },
  locationPill: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.soft,
  },
  locationDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deliverToLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  addressText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  liveOrderStrip: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 20,
    padding: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  livePulseCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveOrderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  liveOrderSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  searchCapsule: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
    ...SHADOWS.soft,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.ink,
    height: '100%',
  },
  searchDivider: {
    width: 1,
    height: 22,
    backgroundColor: COLORS.border,
  },
  filterBtn: {
    paddingLeft: 4,
    position: 'relative',
  },
  filterDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primaryDeep,
  },
  bannerWrapper: {
    marginBottom: 20,
  },
  heroBanner: {
    backgroundColor: COLORS.primary,
    borderRadius: 26,
    padding: 18,
    minHeight: 174,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    ...SHADOWS.pastel,
  },
  waveCircleOne: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: COLORS.primaryWave,
    top: -70,
    right: -40,
    opacity: 0.7,
  },
  waveCircleTwo: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#B8DCFC',
    bottom: -55,
    left: 110,
    opacity: 0.55,
  },
  bannerLeft: {
    flex: 1.25,
    zIndex: 2,
    paddingRight: 8,
  },
  limitedTag: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.ink,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 9,
  },
  limitedTagText: {
    color: COLORS.white,
    fontSize: 10.5,
    fontWeight: '700',
  },
  bannerTitle: {
    fontSize: 17.5,
    fontWeight: '800',
    color: COLORS.ink,
    lineHeight: 22,
  },
  bannerSubtitle: {
    fontSize: 11.5,
    color: '#1E293B',
    marginTop: 4,
    marginBottom: 13,
    fontWeight: '500',
  },
  shopNowBtn: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingVertical: 6,
    paddingLeft: 15,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  shopNowText: {
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '700',
  },
  shopNowArrow: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerImageWrap: {
    width: 116,
    height: 136,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: COLORS.primarySoft,
    zIndex: 2,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D6DFEB',
  },
  dotActive: {
    width: 22,
    backgroundColor: COLORS.primary,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  sectionSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDeep,
  },
  categoriesScroll: {
    paddingBottom: 18,
    gap: 10,
  },
  categoryCard: {
    width: 142,
    height: 68,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...SHADOWS.soft,
  },
  categoryCardActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  categoryTextCol: {
    flex: 1,
    paddingRight: 6,
  },
  categoryTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.ink,
    lineHeight: 16,
  },
  categoryThumb: {
    width: 50,
    height: 54,
    borderRadius: 13,
    backgroundColor: COLORS.cardMedia,
  },
  storesHorizontal: {
    paddingBottom: 6,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 14,
  },
  gridCol: {
    flex: 1,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  resetPill: {
    marginTop: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  resetPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheetCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    marginBottom: 10,
  },
  filterOptionActive: {
    backgroundColor: COLORS.primarySoft,
  },
  filterOptionText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.ink,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  clearFilterBtn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: COLORS.chipBg,
  },
  clearFilterText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  applyFilterBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyFilterText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
});
