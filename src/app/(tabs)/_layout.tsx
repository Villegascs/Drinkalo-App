import { usePathname } from 'expo-router';
import { useScreenTransition } from '@/components/MotionButton';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import React from 'react';
import { Animated, Platform, StyleSheet } from 'react-native';
import { TabButton } from '@/components/TabButton';
import { useApp } from '@/context/AppContext';
import { COLORS, SHADOWS } from '@/theme/colors';

export default function TabsLayout() {
  const transition = useScreenTransition(usePathname());
  const { cartCount } = useApp();

  return (
    <Tabs style={styles.container}>
      <Animated.View style={[styles.slotArea, transition]}>
        <TabSlot />
      </Animated.View>

      <TabList style={styles.floatingCapsule}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton accessibilityLabel="Inicio" icon="home-outline" activeIcon="home" />
        </TabTrigger>

        <TabTrigger name="cart" href="/cart" asChild>
          <TabButton
            accessibilityLabel="Carrito" icon="cart-outline"
            activeIcon="cart"
            badgeCount={cartCount}
          />
        </TabTrigger>

        <TabTrigger name="profile" href="/profile" asChild>
          <TabButton accessibilityLabel="Usuario" icon="person-outline" activeIcon="person" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  slotArea: {
    flex: 1,
  },
  floatingCapsule: {
    position: 'absolute',
    left: 22,
    right: 22,
    bottom: Platform.OS === 'ios' ? 24 : 16,
    backgroundColor: COLORS.surface,
    borderRadius: 38,
    paddingVertical: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    ...SHADOWS.floating,
  },
});
