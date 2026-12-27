import { adult } from '@/services/operations';
import { partnerMode } from '@/services/partnerMode';
import { SavedAddressPicker } from '@/components/AddressPicker';
import { MotionButton } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CedulaInput,
  DocPrefix,
  splitDocumentValue,
} from '@/components/CedulaInput';
import { useApp } from '@/context/AppContext';
import { COLORS, SHADOWS } from '@/theme/colors';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    profile,
    updateProfile,
    orders,
    favoriteProducts,
    followedStores,
    activeOrder,
    showToast,
    switchAccountOrLogout,
  } = useApp();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [email, setEmail] = useState(profile.email);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [docPrefix, setDocPrefix] = useState<DocPrefix>(
    () => splitDocumentValue(profile.idDocument).prefix
  );
  const [docNumber, setDocNumber] = useState(
    () => splitDocumentValue(profile.idDocument).number
  );
  const [addressModal, setAddressModal] = useState(false);

  const openEditModal = () => {
    const parsedDoc = splitDocumentValue(profile.idDocument);
    setName(profile.name);
    setPhone(profile.phone);
    setEmail(profile.email);
    setBirthDate(profile.birthDate);
    setDocPrefix(parsedDoc.prefix);
    setDocNumber(parsedDoc.number);
    setEditModalVisible(true);
  };

  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const handleSave = () => {
    if (
      !adult(birthDate) ||
      !/^\d{5,10}$/.test(docNumber.replace(/\./g, '')) ||
      !/^\d{7,15}$/.test(phone.replace(/\D/g, '')) ||
      name.trim().split(/\s+/).length < 2
    )
      return showToast(
        'Revisa nombre, apellido, teléfono, cédula y fecha de nacimiento.'
      );
    updateProfile({
      name: name.trim() || profile.name,
      phone: phone.trim(),
      email: email.trim(),
      birthDate: birthDate.trim(),
      idDocument: `${docPrefix}-${docNumber.replace(/\./g, '')}`,
    });
    setEditModalVisible(false);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop:
              Math.max(insets.top, Platform.OS === 'web' ? 18 : 12) + 8,
          },
        ]}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <Text style={styles.pageTitle}>Mi Perfil</Text>
          <MotionButton onPress={openEditModal} style={styles.editTogglePill}>
            <Ionicons name="create-outline" size={16} color={COLORS.ink} />
            <Text style={styles.editToggleText}>Editar perfil</Text>
          </MotionButton>
        </View>

        {/* Tarjeta resumen del usuario */}
        <View style={styles.userCard}>
          <View style={styles.userTopRow}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{initials || 'DR'}</Text>
              <View style={styles.ageCheckBadge}>
                <Text style={styles.ageCheckText}>+18</Text>
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{profile.name}</Text>
              <Text style={styles.userContact}>{profile.email}</Text>
            </View>

            <MotionButton
              onPress={openEditModal}
              style={styles.miniEditIconBtn}
            >
              <Ionicons name="pencil" size={15} color={COLORS.ink} />
            </MotionButton>
          </View>

          <View style={styles.statsRow}>
            <MotionButton
              onPress={() => router.push('/favorites')}
              style={styles.statBox}
            >
              <Text style={styles.statNum}>{orders.length}</Text>
              <Text style={styles.statLabel}>Pedidos</Text>
            </MotionButton>
            <View style={styles.statDivider} />
            <MotionButton
              onPress={() => router.push('/favorites')}
              style={styles.statBox}
            >
              <Text style={styles.statNum}>{favoriteProducts.length}</Text>
              <Text style={styles.statLabel}>Favoritos</Text>
            </MotionButton>
            <View style={styles.statDivider} />
            <MotionButton
              onPress={() => router.push('/favorites')}
              style={styles.statBox}
            >
              <Text style={styles.statNum}>{followedStores.length}</Text>
              <Text style={styles.statLabel}>Tiendas</Text>
            </MotionButton>
          </View>
        </View>

        <MotionButton
          accessibilityRole="button"
          style={styles.supportHeroCard}
          onPress={() => router.push('/support')}
        >
          <Ionicons name="sparkles" size={20} color={COLORS.ink} />
          <Text style={styles.botTitle}>Drinkalo Bot IA</Text>
        </MotionButton>

        {/* Menú limpio de Mi Cuenta (los datos personales solo aparecen al pulsar Modificar / Editar perfil) */}
        <View style={styles.menuCard}>
          <Text style={styles.menuSectionTitle}>Mi cuenta</Text>
          <MotionButton onPress={openEditModal} style={styles.menuRow}>
            <View style={styles.menuIconBox}>
              <Ionicons name="person-outline" size={19} color={COLORS.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuRowTitle}>Modificar perfil</Text>
              <Text style={styles.menuRowSub}>
                Editar mis datos personales, teléfono y documento
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </MotionButton>

          <View style={styles.menuDivider} />

          <MotionButton
            onPress={() => setAddressModal(true)}
            style={styles.menuRow}
          >
            <View style={styles.menuIconBox}>
              <Ionicons name="location-outline" size={19} color={COLORS.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuRowTitle}>Dirección de entrega</Text>
              <Text numberOfLines={1} style={styles.menuRowSub}>
                {profile.address || 'Agregar dirección'}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </MotionButton>

          <View style={styles.menuDivider} />

          <MotionButton
            onPress={() => router.push('/favorites')}
            style={styles.menuRow}
          >
            <View style={styles.menuIconBox}>
              <Ionicons name="receipt-outline" size={19} color={COLORS.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuRowTitle}>Mis pedidos y frecuentes</Text>
              <Text style={styles.menuRowSub}>
                Historial de compras y repetir pedido en 1 toque
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </MotionButton>

          <View style={styles.menuDivider} />

          <MotionButton
            onPress={() => router.push('/cart')}
            style={styles.menuRow}
          >
            <View style={styles.menuIconBox}>
              <Ionicons name="card-outline" size={19} color={COLORS.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuRowTitle}>Carrito y métodos de pago</Text>
              <Text style={styles.menuRowSub}>
                Tarjetas, billetera digital, transferencia o efectivo
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </MotionButton>

          <View style={styles.menuDivider} />

          <MotionButton
            onPress={() => {
              switchAccountOrLogout();
              router.replace('/onboarding');
            }}
            style={styles.menuRow}
          >
            <View
              style={[
                styles.menuIconBox,
                { backgroundColor: COLORS.primarySoft },
              ]}
            >
              <Ionicons
                name="swap-horizontal-outline"
                size={19}
                color={COLORS.ink}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuRowTitle}>
                Cambiar a Repartidor / Cerrar sesión
              </Text>
              <Text style={styles.menuRowSub}>
                Volver a la pantalla Cliente o Repartidor (Delivery)
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </MotionButton>
        </View>

        {/* Acceso rápido a pedido activo si existe */}
        {activeOrder ? (
          <MotionButton
            onPress={() =>
              router.push({
                pathname: '/order/[id]',
                params: { id: activeOrder.id },
              })
            }
            style={styles.quickLinkCard}
          >
            <View style={styles.quickLinkIcon}>
              <Ionicons name="bicycle" size={20} color={COLORS.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.quickLinkTitle}>
                Seguir pedido activo #{activeOrder.id}
              </Text>
              <Text style={styles.quickLinkSub}>
                {activeOrder.status} · {activeOrder.eta}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textMuted}
            />
          </MotionButton>
        ) : null}
      </ScrollView>

      {addressModal && (
        <SavedAddressPicker onClose={() => setAddressModal(false)} />
      )}

      {/* Modal deslizable: Mis Datos Personales (solo visible al pulsar Editar / Modificar perfil) */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable
            onPress={() => setEditModalVisible(false)}
            style={styles.backdropDismissArea}
          />

          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <View style={styles.sheetHandle} />

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Editar perfil</Text>
                <Text style={styles.modalSub}>
                  Actualiza tus datos personales y dirección
                </Text>
              </View>
              <MotionButton
                onPress={() => setEditModalVisible(false)}
                style={styles.closeCircleBtn}
              >
                <Ionicons name="close" size={20} color={COLORS.ink} />
              </MotionButton>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalFormContent}
            >
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Nombre completo</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Tu nombre y apellido"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Número de cédula / documento (+18)
                </Text>
                <CedulaInput
                  prefix={docPrefix}
                  number={docNumber}
                  onChangePrefix={setDocPrefix}
                  onChangeNumber={setDocNumber}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Teléfono</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  style={styles.input}
                />
              </View>

              <View style={styles.twoCols}>
                <View style={[styles.fieldGroup, { flex: 1.3 }]}>
                  <Text style={styles.label}>Correo electrónico</Text>
                  <TextInput
                    editable={!partnerMode}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.input}
                  />
                </View>
                <View style={[styles.fieldGroup, { flex: 0.9 }]}>
                  <Text style={styles.label}>Nacimiento</Text>
                  <TextInput
                    value={birthDate}
                    onChangeText={setBirthDate}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.modalActionsRow}>
                <MotionButton
                  onPress={() => setEditModalVisible(false)}
                  style={styles.cancelBtn}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </MotionButton>

                <MotionButton onPress={handleSave} style={styles.saveBtn}>
                  <Ionicons
                    name="checkmark-circle"
                    size={19}
                    color={COLORS.ink}
                  />
                  <Text style={styles.saveBtnText}>Guardar cambios</Text>
                </MotionButton>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    paddingBottom: 126,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.ink,
  },
  editTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  editToggleText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  userCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    ...SHADOWS.soft,
  },
  userTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarText: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.ink,
  },
  ageCheckBadge: {
    position: 'absolute',
    bottom: -2,
    right: -4,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
  },
  ageCheckText: {
    color: COLORS.white,
    fontSize: 9.5,
    fontWeight: '800',
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
  },
  userContact: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  miniEditIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.ink,
  },
  statLabel: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: COLORS.divider,
  },
  supportHeroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginBottom: 16,
  },
  botTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  menuCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 16,
    marginBottom: 14,
    ...SHADOWS.soft,
  },
  menuSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 4,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  menuRowSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginLeft: 56,
  },
  quickLinkCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...SHADOWS.soft,
  },
  quickLinkIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLinkTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  quickLinkSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdropDismissArea: {
    flex: 1,
    width: '100%',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 10,
    paddingHorizontal: 20,
    ...SHADOWS.floating,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.ink,
  },
  modalSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalFormContent: {
    paddingBottom: 12,
  },
  fieldGroup: {
    marginBottom: 12,
  },
  twoCols: {
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 5,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 13.5,
    color: COLORS.ink,
    fontWeight: '600',
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  cancelBtn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: COLORS.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  saveBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    ...SHADOWS.pastel,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
