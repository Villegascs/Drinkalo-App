import {useCatalog} from '@/context/useCatalog';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import { Product } from '@/data/catalog';
import { COLORS, SHADOWS } from '@/theme/colors';

interface ProductCardProps {
  product: Product;
  showStoreName?: boolean;
}

export function ProductCard({ product, showStoreName = true }: ProductCardProps) {
  const {getStoreById}=useCatalog();
  const router = useRouter();
  const { isProductFavorite, toggleFavoriteProduct, addToCart } = useApp();
  const [imgError, setImgError] = useState(false);

  const fav = isProductFavorite(product.id);
  const store = getStoreById(product.storeId);

  return (
    <MotionButton
      onPress={() =>
        router.push({
          pathname: '/product/[id]',
          params: { id: product.id },
        })
      }
      style={styles.card}
    >
      <View style={styles.mediaBox}>
        {!imgError ? (
          <Image
            source={{ uri: product.image }}
            style={styles.image}
            contentFit="cover"
            transition={200}
            onError={() => setImgError(true)}
          />
        ) : (
          <View style={styles.fallbackBox}>
            <Ionicons name="wine-outline" size={40} color={COLORS.primaryDeep} />
          </View>
        )}

        {product.badge ? (
          <View
            style={[
              styles.badgePill,
              product.isColdGuaranteed && { backgroundColor: COLORS.primary },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                product.isColdGuaranteed && { color: COLORS.ink },
              ]}
            >
              {product.badge}
            </Text>
          </View>
        ) : null}

        <MotionButton
          hitSlop={8}
          onPress={(e) => {
            e.stopPropagation();
            toggleFavoriteProduct(product.id);
          }}
          style={styles.heartBtn}
        >
          <Ionicons
            name={fav ? 'heart' : 'heart-outline'}
            size={18}
            color={fav ? COLORS.heartActive : COLORS.textSecondary}
          />
        </MotionButton>
      </View>

      <View style={styles.infoBox}>
        {showStoreName && store ? (
          <Text numberOfLines={1} style={styles.storeLabel}>
            {store.name}
          </Text>
        ) : (
          <Text numberOfLines={1} style={styles.storeLabel}>
            {product.categoryLabel}
          </Text>
        )}

        <Text numberOfLines={2} style={styles.title}>
          {product.name}
        </Text>

        <View style={styles.bottomRow}>
          <View>
            <Text style={styles.price}>${product.basePrice.toFixed(2)}</Text>
            {product.originalPrice ? (
              <Text style={styles.oldPrice}>${product.originalPrice.toFixed(2)}</Text>
            ) : null}
          </View>

          <MotionButton
            hitSlop={6}
            onPress={(e) => {
              e.stopPropagation();
              addToCart(product, product.presentations[0], 1);
            }}
            style={styles.quickAddBtn}
          >
            <Ionicons name="add" size={19} color={COLORS.ink} />
          </MotionButton>
        </View>
      </View>
    </MotionButton>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    marginBottom: 16,
  },
  mediaBox: {
    width: '100%',
    height: 172,
    borderRadius: 22,
    backgroundColor: COLORS.cardMedia,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallbackBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primarySoft,
  },
  badgePill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  heartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  infoBox: {
    paddingTop: 8,
    paddingHorizontal: 2,
  },
  storeLabel: {
    fontSize: 11,
    color: COLORS.primaryDeep,
    fontWeight: '600',
    marginBottom: 2,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.ink,
    lineHeight: 18,
    minHeight: 36,
  },
  bottomRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  oldPrice: {
    fontSize: 11,
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  quickAddBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
