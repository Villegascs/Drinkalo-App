import { validPassword } from '@/services/passwordRules';
import { PasswordChecklist } from '@/components/PasswordChecklist';
import { partnerMode } from '@/services/partnerMode';
import { RoleCards } from '@/components/RoleCards';
import { InstallDrinkalo } from '@/components/InstallDrinkalo';
import { authenticate, confirmation } from '@/services/accounts';
import { client } from '@/services/online';
import { adult } from '@/services/operations';
import { AddressPicker } from '@/components/AddressPicker';
import type { GeoPoint } from '@/components/RouteMapView';
import { MotionButton, useScreenTransition } from '@/components/MotionButton';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Animated,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CedulaInput, DocPrefix } from '@/components/CedulaInput';
import { useApp } from '@/context/AppContext';
import { COLORS, SHADOWS } from '@/theme/colors';

type OnboardingMode = 'choose_role' | 'register' | 'login';
type VehicleKind = 'Moto' | 'Carro';

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { registerAccount, loginWithEmail, accounts, showToast } = useApp();

  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<OnboardingMode>('choose_role');
  const [selectedRole, setSelectedRole] = useState<'client' | 'driver'>(
    'client'
  );
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const transition = useScreenTransition(mode + step);

  // Campos del formulario de registro (divididos en 3 pasos ligeros)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [docPrefix, setDocPrefix] = useState<DocPrefix>('V');
  const [docNumber, setDocNumber] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [addressModal, setAddressModal] = useState(false);
  const [addressCoords, setAddressCoords] = useState<GeoPoint>();
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [vehicleKind, setVehicleKind] = useState<VehicleKind>('Moto');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Login rápido
  const [notice, setNotice] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const handleSelectRole = (role: 'client' | 'driver') => {
    setSelectedRole(role);
    setPassword('');
    setShowPassword(false);
    setStep(1);
    setErrorMsg(null);
    setMode('register');
  };

  const formatBirthDate = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  };

  const handleNextStep = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!firstName.trim() || !lastName.trim()) {
        setErrorMsg('Por favor ingresa tu nombre y apellido.');
        return;
      }
      if (
        !['V', 'E'].includes(docPrefix) ||
        !/^\d{5,10}$/.test(docNumber.replace(/\./g, ''))
      ) {
        setErrorMsg('Ingresa tu cédula V o E con 5 a 10 dígitos.');
        return;
      }
      if (!adult(birthDate)) {
        setErrorMsg('Debes tener 18 años y una fecha válida (DD/MM/AAAA).');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!/^\d{7,15}$/.test(phone.replace(/\D/g, ''))) {
        setErrorMsg('Ingresa un número de teléfono válido.');
        return;
      }
      if (selectedRole === 'driver') {
        if (!vehicleModel.trim()) {
          setErrorMsg(
            `Ingresa la marca y modelo de tu ${vehicleKind.toLowerCase()}.`
          );
          return;
        }
        if (!/^[a-z0-9-]{4,10}$/i.test(vehiclePlate.trim())) {
          setErrorMsg(
            `Ingresa el número de placa de tu ${vehicleKind.toLowerCase()}.`
          );
          return;
        }
      }
      setStep(3);
    }
  };

  const handleCompleteRegistration = () => {
    setErrorMsg(null);
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (accounts.some((a) => a.email === email.trim().toLowerCase())) {
      setErrorMsg('Este correo ya tiene una cuenta');
      return;
    }
    if (!validPassword(password)) {
      setErrorMsg('Completa todos los requisitos de la contraseña.');
      return;
    }

    const formattedVehicle =
      selectedRole === 'driver'
        ? `${vehicleKind} · ${vehicleModel.trim()}${
            vehicleColor.trim() ? ` ${vehicleColor.trim()}` : ''
          } (${vehiclePlate.trim().toUpperCase()})`
        : 'Cliente';

    const fullDocument = docPrefix + '-' + docNumber.replace(/\./g, '');

    const registration = {
      role: selectedRole,
      firstName,
      lastName,
      idDocument: fullDocument,
      phone,
      birthDate,
      email,
      address: selectedRole === 'client' ? address.trim() : 'En ruta activa',
      notes: selectedRole === 'client' ? notes : '',
      addressCoords: selectedRole === 'client' ? addressCoords : undefined,
      vehicleType: formattedVehicle,
    };
    if (partnerMode) {
      void access(true, registration);
      return;
    }
    registerAccount({ ...registration, password });
  };

  async function access(
    create: boolean,
    registration?: Parameters<typeof authenticate>[2]
  ) {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const user = await authenticate(
        create ? email : loginEmail,
        create ? password : loginPassword,
        registration
      );
      if (!user) {
        setLoginEmail(email);
        setPassword('');
        setMode('login');
        showToast(confirmation);
        setErrorMsg(null);
        setNotice(confirmation);
        return;
      }
      if (user.role === 'merchant') {
        await client?.auth.signOut({ scope: 'local' });
        setErrorMsg('Ingresa desde la web de comercios.');
        return;
      }
      registerAccount({ ...user, role: user.role }, user.id);
      setLoginPassword('');
      setPassword('');
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Comprueba tu conexión.');
    } finally {
      setBusy(false);
    }
  }
  const handleLoginSubmit = () => {
    setErrorMsg(null);
    if (partnerMode) {
      void access(false);
      return;
    }
    const res = loginWithEmail(loginEmail, loginPassword);
    if (!res.ok) {
      setErrorMsg(res.message || 'No se pudo iniciar sesión');
      return;
    }
    if (res.role === 'driver') {
      router.replace('/driver');
    } else {
      router.replace('/');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Animated.ScrollView
        key={mode + step}
        style={transition}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop:
              Math.max(insets.top, Platform.OS === 'web' ? 24 : 16) + 12,
            paddingBottom: Math.max(insets.bottom, 28),
          },
        ]}
      >
        {/* VISTA 1: PREGUNTA INICIAL ¿CLIENTE O REPARTIDOR? */}
        {mode === 'choose_role' ? (
          <View style={styles.centeredRoleContainer}>
            <RoleCards select={handleSelectRole} />
            {/* Cuentas ya registradas en este teléfono para cambiar en 1 toque */}
            {!partnerMode && accounts.length > 0 ? (
              <View style={styles.savedAccountsBox}>
                <Text style={styles.savedAccountsTitle}>
                  Tus cuentas registradas en este dispositivo
                </Text>
                {accounts.map((acc) => (
                  <MotionButton
                    key={acc.id}
                    onPress={() => {
                      const res = loginWithEmail(acc.email, acc.password);
                      if (res.ok) {
                        router.replace(res.role === 'driver' ? '/driver' : '/');
                      } else showToast(res.message || 'Acceso no disponible');
                    }}
                    style={styles.savedAccRow}
                  >
                    <View
                      style={[
                        styles.savedAccBadge,
                        acc.role === 'driver' && {
                          backgroundColor: COLORS.ink,
                        },
                      ]}
                    >
                      <Ionicons
                        name={acc.role === 'driver' ? 'bicycle' : 'person'}
                        size={16}
                        color={
                          acc.role === 'driver' ? COLORS.white : COLORS.ink
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.savedAccName}>
                        {acc.firstName} {acc.lastName}
                      </Text>
                      <Text style={styles.savedAccMeta}>
                        {acc.role === 'driver' ? 'Repartidor' : 'Cliente'} ·{' '}
                        {acc.email}
                      </Text>
                    </View>
                    <Text style={styles.enterQuickText}>Entrar →</Text>
                  </MotionButton>
                ))}
              </View>
            ) : null}

            <MotionButton
              onPress={() => {
                setErrorMsg(null);
                setMode('login');
              }}
              style={styles.switchAuthBtn}
            >
              <Text style={styles.switchAuthText}>
                ¿Ya tienes una cuenta?{' '}
                <Text style={styles.switchAuthHighlight}>
                  Inicia sesión aquí
                </Text>
              </Text>
            </MotionButton>
            {partnerMode && <InstallDrinkalo />}
          </View>
        ) : null}

        {/* VISTA 2: FORMULARIO DE REGISTRO MULTI-PASO (3 PASOS LIGEROS) */}
        {mode === 'register' ? (
          <>
            <View style={styles.topWizardBar}>
              <MotionButton
                onPress={() => {
                  setErrorMsg(null);
                  if (step > 1) setStep((s) => (s - 1) as 1 | 2 | 3);
                  else setMode('choose_role');
                }}
                style={styles.backCircle}
              >
                <Ionicons name="chevron-back" size={21} color={COLORS.ink} />
              </MotionButton>

              <View style={styles.roleIndicatorPill}>
                <Ionicons
                  name={selectedRole === 'driver' ? 'bicycle' : 'bag-handle'}
                  size={15}
                  color={COLORS.ink}
                />
                <Text style={styles.roleIndicatorText}>
                  {selectedRole === 'driver'
                    ? 'Registro de Repartidor'
                    : 'Registro de Cliente'}
                </Text>
              </View>

              <Text style={styles.stepCounterText}>Paso {step}/3</Text>
            </View>

            {/* Barra visual de progreso de 3 pasos */}
            <View style={styles.progressBarRow}>
              {[1, 2, 3].map((s) => (
                <View
                  key={s}
                  style={[
                    styles.progressSegment,
                    s <= step && styles.progressSegmentActive,
                  ]}
                />
              ))}
            </View>

            <View style={styles.wizardCard}>
              {step === 1 ? (
                <>
                  <Text style={styles.stepTitle}>Tus datos personales</Text>
                  <Text style={styles.stepSub}>
                    Empecemos con tu identificación (+18 años requerido)
                  </Text>

                  <View style={styles.field}>
                    <Text style={styles.label}>Nombre</Text>
                    <TextInput
                      value={firstName}
                      onChangeText={setFirstName}
                      placeholder="Ej. Armando"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Apellido</Text>
                    <TextInput
                      value={lastName}
                      onChangeText={setLastName}
                      placeholder="Ej. Rivera"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Número de cédula / documento
                    </Text>
                    <CedulaInput
                      prefix={docPrefix}
                      number={docNumber}
                      onChangePrefix={setDocPrefix}
                      onChangeNumber={setDocNumber}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Fecha de nacimiento</Text>
                    <TextInput
                      value={birthDate}
                      onChangeText={(t) => setBirthDate(formatBirthDate(t))}
                      placeholder="DD/MM/AAAA"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="number-pad"
                      maxLength={10}
                      style={styles.input}
                    />
                  </View>
                </>
              ) : null}

              {step === 2 ? (
                <>
                  <Text style={styles.stepTitle}>
                    {selectedRole === 'driver'
                      ? 'Contacto y registro de vehículo'
                      : 'Contacto y entrega'}
                  </Text>
                  <Text style={styles.stepSub}>
                    {selectedRole === 'driver'
                      ? 'Selecciona si repartirás en Moto o Carro y registra los datos de tu vehículo'
                      : 'Para que el repartidor pueda ubicarte fácilmente al llegar'}
                  </Text>

                  <View style={styles.field}>
                    <Text style={styles.label}>Número de teléfono</Text>
                    <TextInput
                      value={phone}
                      onChangeText={setPhone}
                      placeholder="Ej. +58 412 555 0192"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="phone-pad"
                      style={styles.input}
                    />
                  </View>

                  {selectedRole === 'client' ? (
                    <View style={styles.field}>
                      <Text style={styles.label}>
                        Dirección de entrega (opcional)
                      </Text>
                      <MotionButton
                        onPress={() => setAddressModal(true)}
                        style={{
                          backgroundColor: COLORS.primaryTint,
                          padding: 14,
                          borderRadius: 15,
                          gap: 6,
                        }}
                      >
                        <Text style={{ color: COLORS.ink }}>
                          {address || 'Elegir dirección'}
                        </Text>
                        <Text style={{ color: '#2166AA', fontWeight: '700' }}>
                          ⌖ Buscar en el mapa
                        </Text>
                      </MotionButton>
                      {addressModal && (
                        <AddressPicker
                          address={address}
                          notes={notes}
                          addressCoords={addressCoords}
                          onSave={(value) => {
                            setNotes(value.notes);
                            setAddress(value.address);
                            setAddressCoords(value.addressCoords);
                          }}
                          onClose={() => setAddressModal(false)}
                        />
                      )}
                    </View>
                  ) : (
                    <>
                      <View style={styles.field}>
                        <Text style={styles.label}>Tipo de vehículo</Text>
                        <View style={styles.vehicleDualRow}>
                          {[
                            {
                              kind: 'Moto' as const,
                              icon: 'bicycle' as const,
                              sub: 'Entregas rápidas',
                            },
                            {
                              kind: 'Carro' as const,
                              icon: 'car-sport' as const,
                              sub: 'Mayor capacidad',
                            },
                          ].map((opt) => {
                            const active = vehicleKind === opt.kind;
                            return (
                              <MotionButton
                                key={opt.kind}
                                onPress={() => setVehicleKind(opt.kind)}
                                style={[
                                  styles.vehicleTypeCard,
                                  active && styles.vehicleTypeCardActive,
                                ]}
                              >
                                <View
                                  style={[
                                    styles.vehicleIconCircle,
                                    active && styles.vehicleIconCircleActive,
                                  ]}
                                >
                                  <Ionicons
                                    name={opt.icon}
                                    size={22}
                                    color={COLORS.ink}
                                  />
                                </View>
                                <Text style={styles.vehicleTypeTitle}>
                                  {opt.kind}
                                </Text>
                                <Text style={styles.vehicleTypeSub}>
                                  {opt.sub}
                                </Text>
                              </MotionButton>
                            );
                          })}
                        </View>
                      </View>

                      <View style={styles.field}>
                        <Text style={styles.label}>
                          Marca y modelo de tu {vehicleKind.toLowerCase()}
                        </Text>
                        <TextInput
                          value={vehicleModel}
                          onChangeText={setVehicleModel}
                          placeholder={
                            vehicleKind === 'Moto'
                              ? 'Ej. Bera SBR 150 / Empire Horse'
                              : 'Ej. Toyota Corolla / Chevrolet Aveo'
                          }
                          placeholderTextColor={COLORS.textMuted}
                          style={styles.input}
                        />
                      </View>

                      <View style={styles.twoColFields}>
                        <View style={[styles.field, { flex: 1 }]}>
                          <Text style={styles.label}>Número de placa</Text>
                          <TextInput
                            value={vehiclePlate}
                            onChangeText={(t) =>
                              setVehiclePlate(t.toUpperCase())
                            }
                            placeholder="Ej. AB123CD"
                            placeholderTextColor={COLORS.textMuted}
                            autoCapitalize="characters"
                            style={styles.input}
                          />
                        </View>

                        <View style={[styles.field, { flex: 1 }]}>
                          <Text style={styles.label}>Color</Text>
                          <TextInput
                            value={vehicleColor}
                            onChangeText={setVehicleColor}
                            placeholder="Ej. Negro / Azul"
                            placeholderTextColor={COLORS.textMuted}
                            style={styles.input}
                          />
                        </View>
                      </View>
                    </>
                  )}
                </>
              ) : null}

              {step === 3 ? (
                <>
                  <Text style={styles.stepTitle}>Crea tu acceso</Text>
                  <Text style={styles.stepSub}>
                    Elige un correo que puedas confirmar y una contraseña
                    segura.
                  </Text>

                  <View style={styles.field}>
                    <Text style={styles.label}>Correo electrónico</Text>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="tucorreo@ejemplo.com"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Contraseña</Text>
                    <View style={styles.passwordWrap}>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Crea tu contraseña"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="new-password"
                        placeholderTextColor={COLORS.textMuted}
                        secureTextEntry={!showPassword}
                        style={styles.passwordInput}
                      />
                      <MotionButton
                        hitSlop={8}
                        onPress={() => setShowPassword((v) => !v)}
                      >
                        <Ionicons
                          name={
                            showPassword ? 'eye-off-outline' : 'eye-outline'
                          }
                          size={20}
                          color={COLORS.textSecondary}
                        />
                      </MotionButton>
                    </View>
                    <PasswordChecklist value={password} />
                  </View>

                  <View style={styles.summaryPreviewBox}>
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={COLORS.primaryDeep}
                    />
                    <Text style={styles.summaryPreviewText}>
                      {firstName} {lastName} · {docPrefix}-{docNumber}
                      {selectedRole === 'driver'
                        ? ` · ${vehicleKind} (${vehiclePlate.toUpperCase()})`
                        : ` · ${phone}`}
                    </Text>
                  </View>
                </>
              ) : null}

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Ionicons
                    name="alert-circle"
                    size={17}
                    color={COLORS.danger}
                  />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              <MotionButton
                onPress={step < 3 ? handleNextStep : handleCompleteRegistration}
                style={styles.primaryWizardBtn}
              >
                <Text style={styles.primaryWizardBtnText}>
                  {busy
                    ? 'Creando cuenta…'
                    : step < 3
                      ? 'Continuar al siguiente paso'
                      : selectedRole === 'driver'
                        ? 'Registrarme y ver pedidos disponibles'
                        : 'Completar registro y empezar a pedir'}
                </Text>
                <View style={styles.wizardBtnCircle}>
                  <Ionicons
                    name={step < 3 ? 'arrow-forward' : 'checkmark'}
                    size={17}
                    color={COLORS.ink}
                  />
                </View>
              </MotionButton>
            </View>
          </>
        ) : null}

        {/* VISTA 3: INICIAR SESIÓN */}
        {mode === 'login' ? (
          <>
            <View style={styles.topWizardBar}>
              <MotionButton
                onPress={() => {
                  setErrorMsg(null);
                  setMode('choose_role');
                }}
                style={styles.backCircle}
              >
                <Ionicons name="chevron-back" size={21} color={COLORS.ink} />
              </MotionButton>
              <Text style={styles.stepTitle}>Iniciar sesión</Text>
              <View style={{ width: 42 }} />
            </View>

            <View style={styles.wizardCard}>
              <Text style={styles.stepSub}>
                Ingresa con el correo y contraseña que registraste como Cliente
                o Repartidor.
              </Text>

              {!!notice && <Text style={styles.stepSub}>{notice}</Text>}
              <View style={[styles.field, { marginTop: 14 }]}>
                <Text style={styles.label}>Correo electrónico</Text>
                <TextInput
                  value={loginEmail}
                  onChangeText={setLoginEmail}
                  placeholder="tucorreo@ejemplo.com"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Contraseña</Text>
                <TextInput
                  value={loginPassword}
                  onChangeText={setLoginPassword}
                  placeholder="Tu contraseña"
                  placeholderTextColor={COLORS.textMuted}
                  secureTextEntry
                  autoCorrect={false}
                  autoComplete="current-password"
                  style={styles.input}
                />
              </View>

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Ionicons
                    name="alert-circle"
                    size={17}
                    color={COLORS.danger}
                  />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              <MotionButton
                onPress={handleLoginSubmit}
                style={styles.primaryWizardBtn}
              >
                <Text style={styles.primaryWizardBtnText}>
                  {busy ? 'Ingresando…' : 'Entrar a mi cuenta'}
                </Text>
                <View style={styles.wizardBtnCircle}>
                  <Ionicons name="arrow-forward" size={17} color={COLORS.ink} />
                </View>
              </MotionButton>

              <MotionButton
                onPress={() => {
                  showToast('Elige Cliente o Repartidor para crear tu cuenta');
                  setMode('choose_role');
                }}
                style={[styles.switchAuthBtn, { marginTop: 16 }]}
              >
                <Text style={styles.switchAuthText}>
                  ¿Aún no tienes cuenta?{' '}
                  <Text style={styles.switchAuthHighlight}>
                    Regístrate aquí
                  </Text>
                </Text>
              </MotionButton>
            </View>
          </>
        ) : null}
      </Animated.ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  centeredRoleContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 16,
  },
  savedAccountsBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 15,
    marginTop: 6,
    ...SHADOWS.soft,
  },
  savedAccountsTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  savedAccRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  savedAccBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedAccName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  savedAccMeta: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  enterQuickText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORS.primaryDeep,
  },
  switchAuthBtn: {
    marginTop: 18,
    alignItems: 'center',
    paddingVertical: 8,
  },
  switchAuthText: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  switchAuthHighlight: {
    color: COLORS.primaryDeep,
    fontWeight: '800',
  },
  topWizardBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  roleIndicatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  roleIndicatorText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORS.ink,
  },
  stepCounterText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDeep,
  },
  progressBarRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  progressSegment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.border,
  },
  progressSegmentActive: {
    backgroundColor: COLORS.primary,
  },
  wizardCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 26,
    padding: 20,
    ...SHADOWS.soft,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.ink,
  },
  stepSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 18,
    lineHeight: 18,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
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
  vehicleDualRow: {
    flexDirection: 'row',
    gap: 12,
  },
  vehicleTypeCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  vehicleTypeCardActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  vehicleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  vehicleIconCircleActive: {
    backgroundColor: COLORS.primary,
  },
  vehicleTypeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  vehicleTypeSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  twoColFields: {
    flexDirection: 'row',
    gap: 10,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    paddingHorizontal: 14,
    height: 48,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.ink,
    fontWeight: '600',
    height: '100%',
  },
  summaryPreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryTint,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  summaryPreviewText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.ink,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 14,
    padding: 11,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.danger,
  },
  primaryWizardBtn: {
    marginTop: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 10,
    paddingLeft: 20,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...SHADOWS.pastel,
  },
  primaryWizardBtnText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  wizardBtnCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
