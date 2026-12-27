import { MotionButton } from './MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SHADOWS } from '@/theme/colors';
export type Role = 'client' | 'driver';
export function RoleCards({
  select: handleSelectRole,
}: {
  select: (role: Role) => void;
}) {
  return (
    <>
      <View style={styles.cleanHeaderSpacer}>
        <Text style={styles.welcomeQuestion}>¿Cómo deseas ingresar hoy?</Text>
        <Text style={styles.welcomeSub}>Elige tu perfil para continuar</Text>
      </View>

      {/* Opción 1: Quiero ser Cliente */}
      <MotionButton
        onPress={() => handleSelectRole('client')}
        style={styles.roleCard}
      >
        <View style={styles.roleIconPastel}>
          <Ionicons name="bag-handle" size={26} color={COLORS.ink} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.roleTitleRow}>
            <Text style={styles.roleTitle}>Quiero ser Cliente</Text>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>Comprar</Text>
            </View>
          </View>
          <Text style={styles.roleDesc}>
            Explora negocios y promociones, haz tu pedido y sigue la entrega.
          </Text>
        </View>
        <View style={styles.roleArrow}>
          <Ionicons name="arrow-forward" size={18} color={COLORS.ink} />
        </View>
      </MotionButton>

      {/* Opción 2: Quiero ser Delivery */}
      <MotionButton
        onPress={() => handleSelectRole('driver')}
        style={[styles.roleCard, styles.roleCardDriver]}
      >
        <View style={styles.roleIconDark}>
          <Ionicons name="bicycle" size={26} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.roleTitleRow}>
            <Text style={styles.roleTitle}>Quiero ser Delivery</Text>
            <View style={[styles.rolePill, { backgroundColor: COLORS.ink }]}>
              <Text style={[styles.rolePillText, { color: COLORS.white }]}>
                Repartir
              </Text>
            </View>
          </View>
          <Text style={styles.roleDesc}>
            Elige tus entregas, abre la ruta y consulta tus ganancias.
          </Text>
        </View>
        <View style={styles.roleArrow}>
          <Ionicons name="arrow-forward" size={18} color={COLORS.ink} />
        </View>
      </MotionButton>
    </>
  );
}
const styles = StyleSheet.create({
  cleanHeaderSpacer: {
    marginBottom: 40,
  },
  welcomeQuestion: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.ink,
    textAlign: 'center',
  },
  welcomeSub: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  roleCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    ...SHADOWS.soft,
  },
  roleCardDriver: {
    borderColor: COLORS.border,
  },
  roleIconPastel: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIconDark: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  roleTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  rolePill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  rolePillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  roleDesc: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginTop: 4,
  },
  roleArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
