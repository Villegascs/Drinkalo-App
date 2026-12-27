import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { TabTriggerSlotProps } from 'expo-router/ui';
import React, { ComponentProps, ComponentRef, Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, SHADOWS } from '@/theme/colors';

type IconName = ComponentProps<typeof Ionicons>['name'];

export type TabButtonProps = TabTriggerSlotProps & {
  icon: IconName;
  activeIcon: IconName;
  badgeCount?: number;
  ref?: Ref<ComponentRef<typeof MotionButton>>;
};

export function TabButton({
  icon,
  activeIcon,
  badgeCount = 0,
  isFocused,
  ...props
}: TabButtonProps) {
  return (
    <MotionButton {...props} style={styles.btnTouch}>
      <View style={[styles.iconWrap, isFocused && styles.activeIconCircle]}>
        <Ionicons
          name={isFocused ? activeIcon : icon}
          size={21}
          color={COLORS.ink}
        />
        {badgeCount > 0 ? (
          <View
            style={[
              styles.badge,
              isFocused && { backgroundColor: COLORS.ink },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                isFocused && { color: COLORS.white },
              ]}
            >
              {badgeCount > 9 ? '9+' : badgeCount}
            </Text>
          </View>
        ) : null}
      </View>
    </MotionButton>
  );
}

const styles = StyleSheet.create({
  btnTouch: {
    width: 52,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeIconCircle: {
    backgroundColor: COLORS.primary,
    ...SHADOWS.pastel,
  },
  badge: {
    position: 'absolute',
    top: -1,
    right: -1,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
