import { useCatalog } from '@/context/useCatalog';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, {
  ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useApp } from '@/context/AppContext';
import {
  CategoryId,
  PROMO_BANNERS as originals,
  PromoBanner,
} from '@/data/catalog';
import { COLORS, SHADOWS } from '@/theme/colors';

interface PromoCarouselProps {
  onSelectCategory?: (category: CategoryId) => void;
}

const AUTO_PLAY_MS = 4200;

export function PromoCarousel({ onSelectCategory }: PromoCarouselProps) {
  const router = useRouter();
  const { applyCoupon } = useApp();
  const { PRODUCTS, STORES } = useCatalog();
  const PROMO_BANNERS = React.useMemo<PromoBanner[]>(
    () => [
      ...PRODUCTS.filter((p) => p.badge?.startsWith('-')).map((p) => ({
        id: 'offer-' + p.id,
        tag: p.badge!,
        sponsor: STORES.find((s) => s.id === p.storeId)?.name ?? 'Drinkalo',
        title: p.name,
        subtitle: p.subtitle + ' · $' + p.basePrice.toFixed(2),
        ctaText: 'Ver producto',
        bgColor: '#96CBFF',
        waveColor: '#DCEEFF',
        image: p.image,
        targetProductId: p.id,
      })),
      ...originals.filter(
        (b) =>
          (!b.targetStoreId || STORES.some((s) => s.id === b.targetStoreId)) &&
          (!b.targetProductId ||
            PRODUCTS.some((p) => p.id === b.targetProductId))
      ),
    ],
    [PRODUCTS, STORES]
  );
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [slideWidth, setSlideWidth] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== slideWidth) {
      setSlideWidth(w);
    }
  };

  const goToSlide = useCallback(
    (index: number) => {
      const safeIndex =
        ((index % PROMO_BANNERS.length) + PROMO_BANNERS.length) %
        PROMO_BANNERS.length;
      setActiveIdx(safeIndex);
      if (slideWidth > 0) {
        scrollRef.current?.scrollTo({
          x: safeIndex * slideWidth,
          animated: true,
        });
      }
    },
    [slideWidth, PROMO_BANNERS.length]
  );

  // Rotación automática de anuncios cada 4.2 segundos
  useEffect(() => {
    if (slideWidth <= 0 || isDragging || PROMO_BANNERS.length <= 1) return;
    const timer = setInterval(() => {
      goToSlide(activeIdx + 1);
    }, AUTO_PLAY_MS);
    return () => clearInterval(timer);
  }, [activeIdx, slideWidth, isDragging, goToSlide, PROMO_BANNERS.length]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (slideWidth <= 0) return;
    const offsetX = e.nativeEvent.contentOffset.x;
    const next = Math.round(offsetX / slideWidth);
    if (next >= 0 && next < PROMO_BANNERS.length && next !== activeIdx) {
      setActiveIdx(next);
    }
  };

  if (!PROMO_BANNERS.length) return null;
  const handlePressAd = (ad: PromoBanner) => {
    if (ad.couponCode) {
      applyCoupon(ad.couponCode);
    }
    if (ad.targetProductId) {
      router.push({
        pathname: '/product/[id]',
        params: { id: ad.targetProductId },
      });
      return;
    }
    if (ad.targetStoreId) {
      router.push({
        pathname: '/store/[id]',
        params: { id: ad.targetStoreId },
      });
      return;
    }
    if (ad.targetCategory && onSelectCategory) {
      onSelectCategory(ad.targetCategory);
    }
  };

  return (
    <View style={styles.wrapper} onLayout={handleLayout}>
      <View style={styles.carouselViewport}>
        {slideWidth > 0 ? (
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={slideWidth}
            snapToAlignment="start"
            scrollEventThrottle={16}
            onScroll={handleScroll}
            onScrollBeginDrag={() => setIsDragging(true)}
            onScrollEndDrag={() => setIsDragging(false)}
            onMomentumScrollEnd={() => setIsDragging(false)}
          >
            {PROMO_BANNERS.map((ad) => (
              <View
                key={ad.id}
                style={[styles.slideSlot, { width: slideWidth }]}
              >
                <MotionButton
                  onPress={() => handlePressAd(ad)}
                  style={[styles.heroBanner, { backgroundColor: ad.bgColor }]}
                >
                  <View
                    style={[
                      styles.waveCircleOne,
                      { backgroundColor: ad.waveColor },
                    ]}
                  />
                  <View style={styles.waveCircleTwo} />

                  <View style={styles.bannerLeft}>
                    <View style={styles.badgesTopRow}>
                      <View style={styles.limitedTag}>
                        <Text style={styles.limitedTagText}>{ad.tag}</Text>
                      </View>
                      <View style={styles.sponsorPill}>
                        <Text numberOfLines={1} style={styles.sponsorText}>
                          {ad.sponsor}
                        </Text>
                      </View>
                    </View>

                    <Text numberOfLines={2} style={styles.bannerTitle}>
                      {ad.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.bannerSubtitle}>
                      {ad.subtitle}
                    </Text>

                    <View style={styles.shopNowBtn}>
                      <Text style={styles.shopNowText}>{ad.ctaText}</Text>
                      <View style={styles.shopNowArrow}>
                        <Ionicons
                          name="arrow-up-outline"
                          size={15}
                          color={COLORS.ink}
                          style={{ transform: [{ rotate: '45deg' }] }}
                        />
                      </View>
                    </View>
                  </View>

                  <View style={styles.bannerImageWrap}>
                    <Image
                      source={{ uri: ad.image }}
                      style={styles.bannerImage}
                      contentFit="cover"
                      transition={200}
                    />
                  </View>
                </MotionButton>
              </View>
            ))}
          </ScrollView>
        ) : null}

        {/* Flechas discretas en Web para navegar con clic además de swipe/autoplay */}
        {Platform.OS === 'web' && slideWidth > 0 ? (
          <>
            <MotionButton
              hitSlop={8}
              onPress={() => goToSlide(activeIdx - 1)}
              style={[styles.webNavArrow, { left: 8 }]}
            >
              <Ionicons name="chevron-back" size={16} color={COLORS.ink} />
            </MotionButton>
            <MotionButton
              hitSlop={8}
              onPress={() => goToSlide(activeIdx + 1)}
              style={[styles.webNavArrow, { right: 8 }]}
            >
              <Ionicons name="chevron-forward" size={16} color={COLORS.ink} />
            </MotionButton>
          </>
        ) : null}
      </View>

      {/* Indicadores interactivos del carrusel + contador sutil */}
      <View style={styles.footerRow}>
        <View style={styles.dotsRow}>
          {PROMO_BANNERS.map((b, idx) => {
            const active = idx === activeIdx;
            return (
              <MotionButton
                key={b.id}
                hitSlop={8}
                onPress={() => goToSlide(idx)}
                style={[styles.dot, active && styles.dotActive]}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    marginBottom: 20,
  },
  carouselViewport: {
    width: '100%',
    borderRadius: 26,
    overflow: 'hidden',
    position: 'relative',
    ...SHADOWS.pastel,
  },
  slideSlot: {
    paddingHorizontal: 0,
  },
  heroBanner: {
    backgroundColor: COLORS.primary,
    borderRadius: 26,
    padding: 18,
    minHeight: 182,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  waveCircleOne: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: COLORS.primaryWave,
    top: -70,
    right: -40,
    opacity: 0.72,
  },
  waveCircleTwo: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#C4E2FE',
    bottom: -55,
    left: 110,
    opacity: 0.5,
  },
  bannerLeft: {
    flex: 1.28,
    zIndex: 2,
    paddingRight: 10,
  },
  badgesTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  limitedTag: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  limitedTagText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  sponsorPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.58)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
    maxWidth: 140,
  },
  sponsorText: {
    color: COLORS.ink,
    fontSize: 9.5,
    fontWeight: '700',
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
    lineHeight: 21.5,
  },
  bannerSubtitle: {
    fontSize: 11.5,
    color: '#1E293B',
    marginTop: 4,
    marginBottom: 12,
    fontWeight: '600',
  },
  shopNowBtn: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.ink,
    borderRadius: 999,
    paddingVertical: 6,
    paddingLeft: 14,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  shopNowText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  shopNowArrow: {
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerImageWrap: {
    width: 114,
    height: 138,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: COLORS.primarySoft,
    zIndex: 2,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.68)',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  webNavArrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -15,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D6DFEB',
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.primary,
  },
});
