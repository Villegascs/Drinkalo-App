import { validPassword } from '@/services/passwordRules';
import { PasswordChecklist } from '@/components/PasswordChecklist';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';

import { Action, Field, ui } from './OperationsUI';
import { partnerMode } from '@/services/partnerMode';

import { client } from '@/services/online';
import { MerchantPortal } from './MerchantPortal';
import { Management } from './Management';
const panel =
  typeof window !== 'undefined' &&
  (window.location?.hostname === 'drinkalo-socios--gestion.expo.app' ||
    /^\/admin\/?$/.test(window.location?.pathname ?? ''));
type Entry = {
  id: number;
  heading: string;
  detail: string;
  stage: string;
  published_at: string;
};
const merchantWeb =
  typeof window !== 'undefined' &&
  (window.location?.hostname === 'drinkalo-socios--comercios.expo.app' ||
    window.location?.pathname === '/merchant');
export function PartnerGate({ children }: { children: React.ReactNode }) {
  if (!partnerMode) return <>{children}</>;
  if (panel) return <ManagerGate />;
  if (merchantWeb) return <MerchantPortal />;
  return <>{children}</>;
}
function ManagerGate() {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [error, setError] = useState('');
  const [rows, setRows] = useState<Entry[] | null>(null),
    [busy, setBusy] = useState(false);
  const [allowed, allow] = useState(false);
  const generation = React.useRef(0);
  const end = useCallback(() => {
    generation.current++;
    setRows(null);
    allow(false);
    setPassword('');
    setBusy(true);
    void client?.auth.signOut({ scope: 'local' }).finally(() => setBusy(false));
  }, []);
  const refresh = useCallback(async () => {
    if (!client) return;
    const start = generation.current;
    const { data, error } = await client
      .from('drinkalo_progress')
      .select('id,heading,detail,stage,published_at')
      .order('id');
    if (start !== generation.current) return;
    if (error || !data?.length) {
      end();
      setError(
        'No se pudo verificar el acceso. Comprueba tu invitación o vuelve a ingresar.'
      );
      return;
    }
    if (panel) {
      const check = await client
        .from('drinkalo_managers')
        .select('user_id')
        .maybeSingle();
      if (start !== generation.current) return;
      if (!check.data) {
        end();
        setError('Esta cuenta no tiene permiso de administración.');
        return;
      }
      allow(true);
    }
    setRows(data);
  }, [end]);
  const active = !!rows;
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => void refresh(), 60000);
    return () => clearInterval(timer);
  }, [active, refresh]);
  const [first, setFirst] = useState(false);
  const [notice, setNotice] = useState('');
  async function login() {
    if (!client || busy) return;
    setError('');
    setNotice('');
    if (
      !email.trim().includes('@') ||
      !password ||
      (first && !validPassword(password))
    ) {
      setError(
        first
          ? 'Revisa el correo autorizado y los requisitos de la contraseña.'
          : 'Escribe tu correo y tu contraseña.'
      );
      return;
    }
    setBusy(true);
    try {
      if (first) {
        const { error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo:
              typeof window !== 'undefined' && window.location?.origin
                ? window.location.origin + '/'
                : undefined,
          },
        });
        setPassword('');
        if (error) {
          setError(
            'No se pudo iniciar el registro. Comprueba el correo y los límites de envío.'
          );
          return;
        }
        setFirst(false);
        setNotice(
          'Revisa tu correo y confirma el registro. Luego vuelve aquí para entrar. Solo los correos autorizados pueden ingresar.'
        );
        return;
      }
      const { error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      setPassword('');
      if (error) setError('No se pudo iniciar sesión con esta cuenta.');
      else await refresh();
    } catch {
      setError('No se pudo conectar. Revisa la red e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }
  if (panel && rows && allowed) return <Management end={end} rows={rows} />;
  return (
    <SafeAreaView style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}
      >
        <View style={{ maxWidth: 420, width: '100%', gap: 18 }}>
          <View style={ui.row}>
            <Ionicons name="water" size={34} color="#2873b6" />
            <Text style={ui.h}>Drinkalo</Text>
          </View>
          <View style={[ui.panel, { padding: 24, gap: 16 }]}>
            <Text style={ui.label}>GESTIÓN PRIVADA</Text>
            <Text style={ui.h}>
              {first ? 'Crea tu cuenta' : 'Inicia sesión'}
            </Text>
            <Text style={ui.sub}>
              {panel
                ? 'Si es tu primera vez, pulsa Crear contraseña y confirma el correo de la cuenta maestra.'
                : 'Ingresa con el correo de tu invitación.'}
            </Text>
            {!client ? (
              <Text style={ui.title}>
                El acceso no está disponible en este momento.
              </Text>
            ) : (
              <>
                <Field
                  label="Correo del administrador"
                  type="email-address"
                  value={email}
                  set={setEmail}
                />
                <TextInput
                  style={ui.field}
                  placeholder={first ? 'Nueva contraseña' : 'Contraseña'}
                  accessibilityLabel="Contraseña"
                  secureTextEntry
                  autoCorrect={false}
                  autoComplete={first ? 'new-password' : 'current-password'}
                  autoCapitalize="none"
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={login}
                />
                {first && <PasswordChecklist value={password} />}
                {busy ? (
                  <ActivityIndicator />
                ) : (
                  <>
                    <Action
                      title={
                        first ? 'Enviar confirmación a mi correo' : 'Continuar'
                      }
                      dark
                      go={login}
                    />
                    <Action
                      title={
                        first
                          ? 'Ya tengo cuenta'
                          : 'Primer acceso · Crear contraseña'
                      }
                      go={() => {
                        setFirst(!first);
                        setNotice('');
                        setError('');
                        setPassword('');
                      }}
                    />
                  </>
                )}
                {!!notice && <Text style={ui.sub}>{notice}</Text>}
                {!!error && (
                  <Text accessibilityRole="alert" style={{ color: '#ac2039' }}>
                    {error}
                  </Text>
                )}
              </>
            )}
          </View>
          <Text style={ui.sub}>
            {panel ? 'Acceso exclusivo de administración.' : 'Drinkalo'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
