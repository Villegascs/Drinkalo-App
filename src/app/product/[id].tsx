import {useCatalog} from '@/context/useCatalog';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import { COLORS, SHADOWS } from '@/theme/colors';

export default function ProductDetailScreen() {
  const {getStoreById,getProductById}=useCatalog();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const product = getProductById(id || '');
  const store = getStoreById(product?.storeId??'');

  const {
    cartCount,
    isProductFavorite,
    toggleFavoriteProduct,
    isStoreFollowed,
    toggleFollowStore,
    addToCart,
  } = useApp();

  const defaultPresIndex = (product?.presentations.length??0) > 1 ? 1 : 0;
  const [selectedPresIdx, setSelectedPresIdx] = useState(defaultPresIndex);
  const [quantity, setQuantity] = useState(1);
  const [photoIdx, setPhotoIdx] = useState(0);

  if(!product)return <MotionButton onPress={()=>router.replace('/')} style={{padding:45}}><Text>Producto no disponible · Volver al inicio</Text></MotionButton>;
  const selectedPresentation =
    product.presentations[selectedPresIdx] || product.presentations[0];
  const totalPrice = selectedPresentation.price * quantity;
  const fav = isProductFavorite(product.id);
  const followed = store ? isStoreFollowed(store.id) : false;
  const gallery =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [product.image];

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, Platform.OS === 'web' ? 18 : 12) + 6,
          },
        ]}
      >
        {/* Header estilo "Details" de la imagen de referencia */}
        <View style={styles.headerRow}>
          <MotionButton
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/')
            }
            style={styles.circleBtn}
          >
            <Ionicons name="chevron-back" size={21} color={COLORS.ink} />
          </MotionButton>

          <Text style={styles.headerTitle}>Detalles</Text>

          <MotionButton
            onPress={() => router.push('/cart')}
            style={styles.circleBtn}
          >
            <Ionicons name="bag-handle-outline" size={20} color={COLORS.ink} />
            {cartCount > 0 ? (
              <View style={styles.bagBadge}>
                <Text style={styles.bagBadgeText}>{cartCount}</Text>
              </View>
            ) : null}
          </MotionButton>
        </View>

        {/* Tarjeta grande cuadrada redondeada del producto */}
        <MotionButton
          onPress={() =>
            gallery.length > 1 &&
            setPhotoIdx((prev) => (prev + 1) % gallery.length)
          }
          style={styles.showcaseCard}
        >
          <Image
            source={{ uri: gallery[photoIdx] || product.image }}
            style={styles.showcaseImage}
            contentFit="cover"
            transition={200}
          />
          {product.isColdGuaranteed ? (
            <View style={styles.coldPill}>
              <Ionicons name="snow" size={13} color={COLORS.ink} />
              <Text style={styles.coldPillText}>Entrega Fría Garantizada</Text>
            </View>
          ) : null}
        </MotionButton>

        {/* Puntos indicadores bajo la foto */}
        <View style={styles.dotsRow}>
          {(gallery.length > 1 ? gallery : [product.image, product.image]).map(
            (_, i) => {
              const active = i === photoIdx;
              return (
                <MotionButton
                  key={`gal-${i}`}
                  onPress={() => i < gallery.length && setPhotoIdx(i)}
                  style={[styles.dot, active && styles.dotActive]}
                />
              );
            }
          )}
        </View>

        {/* Categoría + Título + Corazón */}
        <View style={styles.titleSection}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.categoryText}>{product.categoryLabel}</Text>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.productSub}>{product.subtitle}</Text>
          </View>

          <MotionButton
            onPress={() => toggleFavoriteProduct(product.id)}
            style={styles.heartCircle}
          >
            <Ionicons
              name={fav ? 'heart' : 'heart-outline'}
              size={21}
              color={fav ? COLORS.heartActive : COLORS.textSecondary}
            />
          </MotionButton>
        </View>

        {/* Fila del Negocio (tal cual "Velora Store ✓ / Official store" + botón oscuro "Following") */}
        {store ? (
          <View style={styles.storeRow}>
            <MotionButton
              onPress={() =>
                router.push({
                  pathname: '/store/[id]',
                  params: { id: store.id },
                })
              }
              style={styles.storeLeftClick}
            >
              <Image
                source={{ uri: store.logoImage }}
                style={styles.storeAvatar}
                contentFit="cover"
              />
              <View style={{ flex: 1 }}>
                <View style={styles.storeNameRow}>
                  <Text numberOfLines={1} style={styles.storeName}>
                    {store.name}
                  </Text>
                  {store.verified ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={COLORS.ink}
                    />
                  ) : null}
                </View>
                <Text style={styles.storeOfficial}>
                  Tienda oficial · {store.deliveryTime} · Ver catálogo →
                </Text>
              </View>
            </MotionButton>

            <MotionButton
              onPress={() => toggleFollowStore(store.id)}
              style={[
                styles.followingPill,
                !followed && { backgroundColor: COLORS.primarySoft },
              ]}
            >
              <Ionicons
                name={followed ? 'checkmark-circle' : 'add-circle-outline'}
                size={14}
                color={followed ? COLORS.white : COLORS.ink}
              />
              <Text
                style={[
                  styles.followingText,
                  !followed && { color: COLORS.ink },
                ]}
              >
                {followed ? 'Siguiendo' : 'Seguir'}
              </Text>
            </MotionButton>
          </View>
        ) : null}

        {/* Selector de Presentación (estilo S / M / L / XL en Azul Pastel) + CANT (- 1 +) */}
        <View style={styles.selectorLabelsRow}>
          <Text style={styles.selectorLabel}>
            Presentación: <Text style={styles.selectedPresName}>{selectedPresentation.label}</Text>
          </Text>
          <Text style={styles.selectorLabel}>CANT</Text>
        </View>

        <View style={styles.selectorControlsRow}>
          <View style={styles.sizesGroup}>
            {product.presentations.map((pres, idx) => {
              const active = idx === selectedPresIdx;
              return (
                <MotionButton
                  key={pres.id}
                  onPress={() => setSelectedPresIdx(idx)}
                  style={[styles.sizeBox, active && styles.sizeBoxActive]}
                >
                  <Text
                    style={[styles.sizeBoxText, active && styles.sizeBoxTextActive]}
                  >
                    {pres.shortCode}
                  </Text>
                </MotionButton>
              );
            })}
          </View>

          <View style={styles.qtyCapsule}>
            <MotionButton
              hitSlop={6}
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
              style={styles.qtyBtn}
            >
              <Ionicons name="remove" size={17} color={COLORS.ink} />
            </MotionButton>
            <Text style={styles.qtyNumber}>{quantity}</Text>
            <MotionButton
              hitSlop={6}
              onPress={() => setQuantity((q) => q + 1)}
              style={styles.qtyBtn}
            >
              <Ionicons name="add" size={17} color={COLORS.ink} />
            </MotionButton>
          </View>
        </View>

        {/* Descripción */}
        <View style={styles.descSection}>
          <Text style={styles.descHeading}>Descripción</Text>
          <Text style={styles.descBody}>{product.description}</Text>

          {product.requiresAgeCheck ? (
            <View style={styles.ageWarningBox}>
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={COLORS.primaryDeep}
              />
              <Text style={styles.ageWarningText}>
                Venta responsable +18. El repartidor podrá verificar mayoría de edad al entregar.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Barra inferior flotante estilo cápsula con Precio Total y botón Azul Pastel "Agregar al carrito" */}
      <View
        style={[
          styles.bottomBarOuter,
          { bottom: Math.max(insets.bottom, 16) },
        ]}
      >
        <View style={styles.bottomCapsule}>
          <View>
            <Text style={styles.totalLabel}>Precio total</Text>
            <Text style={styles.totalAmount}>${totalPrice.toFixed(2)}</Text>
          </View>

          <MotionButton
            onPress={() => {
              addToCart(product, selectedPresentation, quantity);
            }}
            style={styles.addToCartPill}
          >
            <Ionicons name="bag-handle-outline" size={19} color={COLORS.ink} />
            <Text style={styles.addToCartText}>Agregar al carrito</Text>
          </MotionButton>
        </View>
      </View>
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
    paddingBottom: 132,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...SHADOWS.soft,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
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
  showcaseCard: {
    width: '100%',
    height: 310,
    borderRadius: 28,
    backgroundColor: COLORS.cardMedia,
    overflow: 'hidden',
    position: 'relative',
  },
  showcaseImage: {
    width: '100%',
    height: '100%',
  },
  coldPill: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  coldPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    marginBottom: 16,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D6DFEB',
  },
  dotActive: {
    width: 22,
    backgroundColor: COLORS.ink,
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  categoryText: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginBottom: 4,
  },
  productName: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.ink,
    lineHeight: 26,
  },
  productSub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  heartCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: 20,
    marginBottom: 18,
    gap: 10,
    ...SHADOWS.soft,
  },
  storeLeftClick: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  storeAvatar: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.primarySoft,
  },
  storeNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  storeName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    flexShrink: 1,
  },
  storeOfficial: {
    fontSize: 11.5,
    color: COLORS.primaryDeep,
    fontWeight: '600',
    marginTop: 2,
  },
  followingPill: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  followingText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  selectorLabelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  selectorLabel: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  selectedPresName: {
    color: COLORS.ink,
    fontWeight: '700',
  },
  selectorControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 20,
  },
  sizesGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
  },
  sizeBox: {
    minWidth: 46,
    height: 42,
    paddingHorizontal: 11,
    borderRadius: 12,
    backgroundColor: COLORS.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeBoxActive: {
    backgroundColor: COLORS.primary,
    ...SHADOWS.pastel,
  },
  sizeBoxText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  sizeBoxTextActive: {
    fontWeight: '800',
    color: COLORS.ink,
  },
  qtyCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    height: 42,
    paddingHorizontal: 6,
    gap: 10,
  },
  qtyBtn: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyNumber: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
    minWidth: 16,
    textAlign: 'center',
  },
  descSection: {
    marginTop: 2,
  },
  descHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  descBody: {
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  ageWarningBox: {
    marginTop: 14,
    backgroundColor: COLORS.primaryTint,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ageWarningText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.ink,
    lineHeight: 17,
  },
  bottomBarOuter: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  bottomCapsule: {
    backgroundColor: COLORS.surface,
    borderRadius: 34,
    paddingVertical: 12,
    paddingLeft: 22,
    paddingRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.floating,
  },
  totalLabel: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.ink,
    marginTop: 1,
  },
  addToCartPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.pastel,
  },
  addToCartText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
