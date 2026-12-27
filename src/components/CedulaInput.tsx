import { MotionButton, ReducedMotion } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useContext, useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { COLORS } from '@/theme/colors';

export type DocPrefix = 'V' | 'E' | 'J' | 'P' | 'G';

const DOC_TYPES: { code: DocPrefix; label: string }[] = [
  { code: 'V', label: 'Venezolano' },
  { code: 'E', label: 'Extranjero' },
];

export function splitDocumentValue(fullDoc: string): {
  prefix: DocPrefix;
  number: string;
} {
  const trimmed = (fullDoc || '').trim();
  const match = trimmed.match(/^([VEJPGvejpg])[-\s.]*(.*)$/);
  if (match) {
    return {
      prefix: match[1].toUpperCase() as DocPrefix,
      number: match[2],
    };
  }
  return { prefix: 'V', number: trimmed };
}

interface CedulaInputProps {
  prefix: DocPrefix;
  number: string;
  onChangePrefix: (p: DocPrefix) => void;
  onChangeNumber: (n: string) => void;
  placeholder?: string;
}

export function CedulaInput({
  prefix,
  number,
  onChangePrefix,
  onChangeNumber,
  placeholder = 'Ej. 24819302',
}: CedulaInputProps) {
  const [openMenu, setOpenMenu] = useState(false);
  const [height, setHeight] = useState(0);
  const reduced = useContext(ReducedMotion);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const toValue = openMenu ? 1 : 0;
    if (reduced) {
      progress.setValue(toValue);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue,
      duration: openMenu ? 210 : 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // Animate layout so the fields below move with the menu.
    });
    animation.start();
    return () => animation.stop();
  }, [openMenu, progress, reduced]);

  return (
    <View>
      <View style={styles.row}>
        <MotionButton
          accessibilityState={{ expanded: openMenu }}
          accessibilityLabel="Tipo de documento"
          onPress={() => setOpenMenu((v) => !v)}
          style={[styles.prefixBtn, openMenu && styles.prefixBtnOpen]}
        >
          <Text style={styles.prefixText}>{prefix}</Text>
          <Animated.View
            style={{
              transform: [
                {
                  rotate: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '180deg'],
                  }),
                },
              ],
            }}
          >
            <Ionicons name="chevron-down" size={15} color={COLORS.ink} />
          </Animated.View>
        </MotionButton>

        <TextInput
          value={number}
          onChangeText={(txt) => {
            const clean =
              prefix === 'P'
                ? txt.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase()
                : txt.replace(/[^\d.]/g, '');
            onChangeNumber(clean);
          }}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          keyboardType={prefix === 'P' ? 'default' : 'number-pad'}
          autoCapitalize="characters"
          style={styles.numberInput}
        />
      </View>

      <Animated.View
        pointerEvents={openMenu ? 'auto' : 'none'}
        accessibilityElementsHidden={!openMenu}
        importantForAccessibility={openMenu ? 'auto' : 'no-hide-descendants'}
        style={{
          overflow: 'hidden',
          height: Animated.multiply(progress, height),
          opacity: progress,
        }}
      >
        <View
          style={{ position: 'absolute', top: 0, left: 0, right: 0 }}
          onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        >
          <View style={styles.dropdownRow}>
            {DOC_TYPES.map((dt) => {
              const active = dt.code === prefix;
              return (
                <MotionButton
                  key={dt.code}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    onChangePrefix(dt.code);
                    setOpenMenu(false);
                  }}
                  style={[styles.typeChip, active && styles.typeChipActive]}
                >
                  <Text
                    style={[
                      styles.typeChipCode,
                      active && { fontWeight: '900' },
                    ]}
                  >
                    {dt.code}
                  </Text>
                  <Text style={styles.typeChipLabel}>{dt.label}</Text>
                </MotionButton>
              );
            })}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prefixBtn: {
    height: 48,
    minWidth: 68,
    paddingHorizontal: 13,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  prefixBtnOpen: {
    backgroundColor: COLORS.primary,
  },
  prefixText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
  },
  numberInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
    color: COLORS.ink,
    fontWeight: '600',
  },
  dropdownRow: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    backgroundColor: COLORS.primaryTint,
    padding: 9,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.primarySoft,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeChipCode: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  typeChipLabel: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
});
