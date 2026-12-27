import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Store } from '@/data/catalog';
import { COLORS, SHADOWS } from '@/theme/colors';

interface StoreCardProps {
  store: Store;
  compact?: boolean;
}

export function StoreCard({ store, compact = false }: StoreCardProps) {
  const router = useRouter();

  return (
    <MotionButton
      onPress={() =>
        router.push({
          pathname: '/store/[id]',
          params: { id: store.id },
        })
      }
      style={[styles.card, compact && styles.cardCompact]}
    >
      <View style={[styles.coverWrap, compact && styles.coverWrapCompact]}>
        <Image
          source={{ uri: store.coverImage }}
          style={styles.cover}
          contentFit="cover"
          transition={200}
        />
        <View style={styles.timePill}>
          <Ionicons name="bicycle-outline" size={13} color={COLORS.ink} />
          <Text style={styles.timeText}>{store.deliveryTime}</Text>
        </View>
        {store.deliveryFee === 0 ? (
          <View style={styles.freeBadge}>
            <Text style={styles.freeBadgeText}>Envío Gratis</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Text numberOfLines={1} style={styles.name}>
              {store.name}
            </Text>
            {store.verified ? (
              <Ionicons name="checkmark-circle" size={16} color={COLORS.primaryDeep} />
            ) : null}
          </View>
          <View style={styles.ratingPill}>
            <Ionicons name="star" size={12} color="#F59E0B" />
            <Text style={styles.ratingText}>{store.rating.toFixed(1)}</Text>
          </View>
        </View>

        <Text numberOfLines={1} style={styles.meta}>
          {store.deliveryFee === 0
            ? 'Envío Gratis'
            : `Envío $${store.deliveryFee.toFixed(2)}`}{' '}
          · {store.distance} · {store.schedule}
        </Text>

        <View style={styles.tagsRow}>
          {store.tags.slice(0, 4).map((tag) => (
            <View key={tag} style={styles.tagChip}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      </View>
    </MotionButton>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    overflow: 'hidden',
    marginBottom: 14,
    ...SHADOWS.soft,
  },
  cardCompact: {
    width: 272,
    marginRight: 14,
    marginBottom: 4,
  },
  coverWrap: {
    width: '100%',
    height: 126,
    backgroundColor: COLORS.cardMedia,
    position: 'relative',
  },
  coverWrapCompact: {
    height: 112,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  timePill: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    ...SHADOWS.soft,
  },
  timeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  freeBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  freeBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  body: {
    padding: 13,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  name: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.ink,
    flexShrink: 1,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.chipBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 9,
  },
  tagChip: {
    backgroundColor: COLORS.primaryTint,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primaryDeep,
  },
});
