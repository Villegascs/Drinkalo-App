import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import { COLORS, SHADOWS } from '@/theme/colors';

export function GlobalOverlays() {
  const { hydrated, userRole, ageVerified, confirmAgeVerified, toastMessage } =
    useApp();

  return (
    <>
      {toastMessage ? (
        <View pointerEvents="none" style={styles.toastWrap}>
          <View style={styles.toastPill}>
            <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
            <Text style={styles.toastText}>{toastMessage}</Text>
          </View>
        </View>
      ) : null}

      <Modal
        visible={hydrated && userRole !== null && !ageVerified}
        transparent
        animationType="fade"
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.ageBadge}>
              <Text style={styles.ageBadgeText}>+18</Text>
            </View>
            <Text style={styles.modalTitle}>Bienvenido a Drinkalo</Text>
            <Text style={styles.modalDesc}>
              Entregamos bebidas alcohólicas, cigarros y hielo a domicilio en minutos. Para
              continuar, confirma que eres mayor de edad legal (+18 años).
            </Text>

            <MotionButton
              onPress={confirmAgeVerified}
              style={styles.confirmBtn}
            >
              <Text style={styles.confirmBtnText}>Sí, tengo 18 años o más</Text>
              <View style={styles.arrowCircle}>
                <Ionicons name="arrow-forward" size={16} color={COLORS.ink} />
              </View>
            </MotionButton>

            <Text style={styles.legalNote}>
              El repartidor podrá solicitar documento de identidad al entregar alcohol o tabaco.
            </Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    top: 56,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 999,
  },
  toastPill: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.floating,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.surface,
    borderRadius: 30,
    padding: 26,
    alignItems: 'center',
    ...SHADOWS.floating,
  },
  ageBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  ageBadgeText: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.ink,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 8,
    textAlign: 'center',
  },
  modalDesc: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 22,
  },
  confirmBtn: {
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 12,
    paddingLeft: 22,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.pastel,
  },
  confirmBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  arrowCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legalNote: {
    marginTop: 14,
    fontSize: 11.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
});
