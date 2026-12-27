import { PartnerGate } from '@/components/PartnerGate';
import { ReducedMotion, useMotionPreference } from '@/components/MotionButton';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GlobalOverlays } from '@/components/GlobalOverlays';
import { AppProvider, useApp } from '@/context/AppContext';
import { COLORS } from '@/theme/colors';

function RootNavigator() {
  const reduced = React.useContext(ReducedMotion);
  const { hydrated, userRole } = useApp();

  if (!hydrated) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.primaryDeep} />
      </View>
    );
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reduced
            ? 'none'
            : Platform.OS === 'android'
              ? 'slide_from_right'
              : 'default',
          contentStyle: { backgroundColor: COLORS.background },
        }}
      >
        <Stack.Protected guard={userRole === null}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>

        <Stack.Protected guard={false}>
          <Stack.Screen name="admin" />
          <Stack.Screen name="merchant" />
        </Stack.Protected>
        <Stack.Protected
          guard={userRole === 'driver'}
          redirectTo={userRole === 'client' ? '(tabs)' : 'onboarding'}
        >
          <Stack.Screen name="driver" />
        </Stack.Protected>

        <Stack.Protected
          guard={userRole === 'client'}
          redirectTo={userRole === 'driver' ? 'driver' : 'onboarding'}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="store/[id]" />
          <Stack.Screen name="product/[id]" />
          <Stack.Screen name="support" />
          <Stack.Screen name="favorites" />

          <Stack.Screen name="order/[id]" />
        </Stack.Protected>
      </Stack>
      <GlobalOverlays />
    </>
  );
}

export default function RootLayout() {
  const reduced = useMotionPreference();
  const path = usePathname();
  const panel = path === '/admin' || path === '/merchant';
  return (
    <SafeAreaProvider>
      <PartnerGate>
        <AppProvider>
          <View style={styles.outerCanvas}>
            <View
              style={[
                styles.phoneFrame,
                Platform.OS === 'web' && panel && { maxWidth: 860 },
              ]}
            >
              <StatusBar style="dark" />
              <ReducedMotion.Provider value={reduced}>
                <RootNavigator />
              </ReducedMotion.Provider>
            </View>
          </View>
        </AppProvider>
      </PartnerGate>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outerCanvas: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E4ECF5' : COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 440 : undefined,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? {
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 14 },
          shadowOpacity: 0.12,
          shadowRadius: 36,
        }
      : {}),
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
});
