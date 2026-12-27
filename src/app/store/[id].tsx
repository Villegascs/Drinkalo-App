import {useCatalog} from '@/context/useCatalog';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { ProductCard } from '@/components/ProductCard';
import { useApp } from '@/context/AppContext';
import {
  CATEGORIES,
  CategoryId,
} from '@/data/catalog';
import { COLORS, SHADOWS } from '@/theme/colors';

export default function StoreSubpageScreen() {
  const {PRODUCTS,getStoreById}=useCatalog();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    cartCount,
    cartSubtotal,
    isStoreFollowed,
    toggleFollowStore,
  } = useApp();

  const store = getStoreById(id || '');
  const storeProducts = useMemo(() => PRODUCTS.filter(p=>p.storeId===id), [id,PRODUCTS]);

  const [selectedAisle, setSelectedAisle] = useState<CategoryId>('all');
  const [query, setQuery] = useState('');

  const followed = isStoreFollowed(id||'');

  const availableAisles = useMemo(() => {
    const presentIds = new Set(storeProducts.map((p) => p.categoryId));
    return CATEGORIES.filter((c) => presentIds.has(c.id));
  }, [storeProducts]);

  const visibleProducts = useMemo(() => {
    return storeProducts.filter((p) => {
      if (selectedAisle !== 'all' && p.categoryId !== selectedAisle) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [storeProducts, selectedAisle, query]);

  const productRows = useMemo(() => {
    const rows: typeof visibleProducts[] = [];
    for (let i = 0; i < visibleProducts.length; i += 2) {
      rows.push(visibleProducts.slice(i, i + 2));
    }
    return rows;
  }, [visibleProducts]);

  if(!store)return <MotionButton onPress={()=>router.replace('/')} style={{padding:45}}><Text>Negocio no disponible · Volver al inicio</Text></MotionButton>;
  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: cartCount > 0 ? 120 : 40 }}
      >
        {/* Portada del Negocio */}
        <View style={styles.heroWrap}>
          <Image
            source={{ uri: store.coverImage }}
            style={styles.heroCover}
            contentFit="cover"
          />
          <View style={styles.heroOverlay} />

          <View
            style={[
              styles.topFloatingRow,
              { top: Math.max(insets.top, Platform.OS === 'web' ? 16 : 12) },
            ]}
          >
            <MotionButton
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/')
              }
              style={styles.circleBtn}
            >
              <Ionicons name="chevron-back" size={21} color={COLORS.ink} />
            </MotionButton>

            <MotionButton
              onPress={() => router.push('/cart')}
              style={styles.circleBtn}
            >
              <Ionicons name="bag-handle-outline" size={20} color={COLORS.ink} />
              {cartCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{cartCount}</Text>
                </View>
              ) : null}
            </MotionButton>
          </View>
        </View>

        {/* Tarjeta principal de información del negocio */}
        <View style={styles.storeInfoCard}>
          <View style={styles.storeTopRow}>
            <Image
              source={{ uri: store.logoImage }}
              style={styles.storeAvatar}
              contentFit="cover"
            />
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text numberOfLines={1} style={styles.storeName}>
                  {store.name}
                </Text>
                {store.verified ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={17}
                    color={COLORS.primaryDeep}
                  />
                ) : null}
              </View>
              <Text numberOfLines={2} style={styles.tagline}>
                {store.tagline}
              </Text>
            </View>

            <MotionButton
              onPress={() => toggleFollowStore(store.id)}
              style={[
                styles.followBtn,
                followed ? styles.followBtnActive : styles.followBtnInactive,
              ]}
            >
              <Ionicons
                name={followed ? 'checkmark-circle' : 'add-circle-outline'}
                size={14}
                color={followed ? COLORS.white : COLORS.ink}
              />
              <Text
                style={[
                  styles.followBtnText,
                  followed ? { color: COLORS.white } : { color: COLORS.ink },
                ]}
              >
                {followed ? 'Siguiendo' : 'Seguir'}
              </Text>
            </MotionButton>
          </View>

          <View style={styles.statsStrip}>
            <View style={styles.statItem}>
              <View style={styles.statIconRow}>
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text style={styles.statValue}>{store.rating.toFixed(1)}</Text>
              </View>
              <Text style={styles.statLabel}>{store.reviewCount}+ reseñas</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statValue}>{store.deliveryTime}</Text>
              <Text style={styles.statLabel}>Entrega</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text
                style={[
                  styles.statValue,
                  store.deliveryFee === 0 && { color: COLORS.primaryDeep },
                ]}
              >
                {store.deliveryFee === 0
                  ? 'Gratis'
                  : `$${store.deliveryFee.toFixed(2)}`}
              </Text>
              <Text style={styles.statLabel}>Envío</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statValue}>{store.distance}</Text>
              <Text style={styles.statLabel}>Distancia</Text>
            </View>
          </View>
        </View>

        <View style={styles.contentBody}>
          {/* Buscador interno del negocio */}
          <View style={styles.inStoreSearch}>
            <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={`Buscar en ${store.name}...`}
              placeholderTextColor={COLORS.textMuted}
              style={styles.inStoreInput}
            />
            {query.length > 0 ? (
              <MotionButton onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
              </MotionButton>
            ) : null}
          </View>

          {/* Pasillos del negocio */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.aislesScroll}
          >
            <MotionButton
              onPress={() => setSelectedAisle('all')}
              style={[
                styles.aislePill,
                selectedAisle === 'all' && styles.aislePillActive,
              ]}
            >
              <Text
                style={[
                  styles.aisleText,
                  selectedAisle === 'all' && styles.aisleTextActive,
                ]}
              >
                Todo ({storeProducts.length})
              </Text>
            </MotionButton>

            {availableAisles.map((cat) => {
              const active = selectedAisle === cat.id;
              return (
                <MotionButton
                  key={cat.id}
                  onPress={() => setSelectedAisle(active ? 'all' : cat.id)}
                  style={[styles.aislePill, active && styles.aislePillActive]}
                >
                  <Text
                    style={[styles.aisleText, active && styles.aisleTextActive]}
                  >
                    {cat.title.replace('\n', ' ')}
                  </Text>
                </MotionButton>
              );
            })}
          </ScrollView>

          {/* Catálogo del negocio */}
          {productRows.length === 0 ? (
            <View style={styles.emptyStoreBox}>
              <Text style={styles.emptyStoreText}>
                No encontramos productos en este pasillo.
              </Text>
            </View>
          ) : (
            productRows.map((row, idx) => (
              <View key={`st-row-${idx}`} style={styles.gridRow}>
                <View style={styles.gridCol}>
                  <ProductCard product={row[0]} showStoreName={false} />
                </View>
                <View style={styles.gridCol}>
                  {row[1] ? (
                    <ProductCard product={row[1]} showStoreName={false} />
                  ) : (
                    <View style={{ flex: 1 }} />
                  )}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Barra flotante de Carrito estilo Uber Eats + cápsula pastel */}
      {cartCount > 0 ? (
        <View
          style={[
            styles.bottomCartWrap,
            { bottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <MotionButton
            onPress={() => router.push('/cart')}
            style={styles.bottomCartCapsule}
          >
            <View>
              <Text style={styles.cartMiniLabel}>
                {cartCount} artículo{cartCount > 1 ? 's' : ''} en tu pedido
              </Text>
              <Text style={styles.cartMiniPrice}>
                ${cartSubtotal.toFixed(2)}
              </Text>
            </View>

            <View style={styles.goToCartBtn}>
              <Ionicons name="bag-check-outline" size={18} color={COLORS.ink} />
              <Text style={styles.goToCartText}>Ver Carrito</Text>
            </View>
          </MotionButton>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  heroWrap: {
    width: '100%',
    height: 190,
    position: 'relative',
    backgroundColor: COLORS.cardMedia,
  },
  heroCover: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.22)',
  },
  topFloatingRow: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...SHADOWS.soft,
  },
  badge: {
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
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.ink,
  },
  storeInfoCard: {
    marginHorizontal: 18,
    marginTop: -36,
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 16,
    ...SHADOWS.floating,
  },
  storeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  storeAvatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.primarySoft,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  storeName: {
    fontSize: 16.5,
    fontWeight: '800',
    color: COLORS.ink,
    flexShrink: 1,
  },
  tagline: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  followBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  followBtnActive: {
    backgroundColor: COLORS.ink,
  },
  followBtnInactive: {
    backgroundColor: COLORS.primary,
  },
  followBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  statLabel: {
    fontSize: 10.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.divider,
  },
  contentBody: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  inStoreSearch: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    height: 46,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
    ...SHADOWS.soft,
  },
  inStoreInput: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  aislesScroll: {
    gap: 8,
    paddingBottom: 16,
  },
  aislePill: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  aislePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  aisleText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  aisleTextActive: {
    color: COLORS.ink,
    fontWeight: '800',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 14,
  },
  gridCol: {
    flex: 1,
  },
  emptyStoreBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  emptyStoreText: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  bottomCartWrap: {
    position: 'absolute',
    left: 18,
    right: 18,
  },
  bottomCartCapsule: {
    backgroundColor: COLORS.surface,
    borderRadius: 32,
    paddingVertical: 11,
    paddingLeft: 20,
    paddingRight: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.floating,
  },
  cartMiniLabel: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  cartMiniPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
  },
  goToCartBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  goToCartText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
