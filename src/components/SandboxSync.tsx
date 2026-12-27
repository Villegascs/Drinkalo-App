import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import { Action, Field, ui } from './OperationsUI';
import type { Ops } from '@/services/operations';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const apikey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
type Session = { token: string; version: number; remote?: Ops };
export function SandboxSync() {
  const { ops, commit, showToast } = useApp();
  const [email, E] = useState(''),
    [password, P] = useState(''),
    [session, S] = useState<Session>(),
    [busy, B] = useState(false);
  const [confirm, C] = useState(false);
  if (!url || !apikey || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))
    return <Text style={ui.sub}>Modo local · Supabase sin configurar</Text>;
  async function run(save: boolean) {
    if (busy || !apikey) return;
    B(true);
    try {
      const headers = { apikey, 'Content-Type': 'application/json' };
      if (!save) {
        const auth = await fetch(url + '/auth/v1/token?grant_type=password', {
          method: 'POST',
          headers,
          body: JSON.stringify({ email: email.trim(), password }),
        });
        P('');
        if (!auth.ok) throw Error();
        const { access_token: token } = await auth.json();
        const response = await fetch(
          url + '/rest/v1/drinkalo_sandboxes?select=version,payload',
          { headers: { ...headers, Authorization: 'Bearer ' + token } }
        );
        if (!response.ok) throw Error();
        const [row] = await response.json();
        S({ token, version: row?.version ?? 0, remote: row?.payload });
      } else if (session) {
        const response = await fetch(
          url + '/rest/v1/rpc/save_drinkalo_sandbox',
          {
            method: 'POST',
            headers: { ...headers, Authorization: 'Bearer ' + session.token },
            body: JSON.stringify({ expected: session.version, snapshot: ops }),
          }
        );
        if (!response.ok) throw Error();
        S({ ...session, version: await response.json(), remote: ops });
        showToast('Copia guardada');
      }
    } catch {
      showToast('Revisa conexión, acceso o versión. Vuelve a iniciar sesión.');
    } finally {
      B(false);
      C(false);
    }
  }
  return (
    <View style={ui.panel}>
      <Text style={ui.title}>Copias de seguridad</Text>
      <Text style={ui.sub}>
        Incluye pedidos, contactos y retiros.
        Las credenciales locales quedan fuera.
      </Text>
      {busy ? (
        <Text>Conectando…</Text>
      ) : !session ? (
        <>
          <Field label="Correo de Supabase" value={email} set={E} />
          <TextInput
            secureTextEntry
            style={ui.field}
            value={password}
            onChangeText={P}
            placeholder="Contraseña"
          />
          <Action title="Consultar copia" go={() => run(false)} />
        </>
      ) : (
        <>
          <Text>Versión remota {session.version}</Text>
          <Action
            title="Guardar operaciones en Supabase"
            go={() => run(true)}
          />
          {session.remote && (
            <Action
              title={
                confirm
                  ? 'Confirmar reemplazo de operaciones locales'
                  : 'Restaurar copia'
              }
              go={() => {
                if (!confirm) return C(true);
                const data = session.remote!;
                if (
                  ![
                    'shops',
                    'stock',
                    'tickets',
                    'orders',
                    'blocked',
                    'verified',
                    'issues',
                    'requests',
                  ].every((k) => Array.isArray(data[k as keyof Ops]))
                )
                  return showToast('Copia incompatible');
                commit(() => data);
                C(false);
                showToast('Operaciones restauradas');
              }}
            />
          )}
          <Action
            title="Desconectar"
            go={() => {
              S(undefined);
              C(false);
            }}
          />
        </>
      )}
    </View>
  );
}
