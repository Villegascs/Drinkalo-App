import { client } from './online';
import type { RegisterPayload } from '@/context/AppContext';

export type AccountRole = 'client' | 'driver' | 'merchant';
export async function authenticate(
  email: string,
  password: string,
  registration?: { role: AccountRole; [k: string]: unknown },
  merchantLogin = false
) {
  if (!client) throw Error('No se pudo conectar con Drinkalo.');
  const credentials = { email: email.trim().toLowerCase(), password };
  const { data, error } = registration
    ? await client.auth.signUp({
        ...credentials,
        options: {
          data: { drinkalo_registration: registration },
          emailRedirectTo:
            typeof location === 'undefined' ? undefined : location.origin + '/',
        },
      })
    : await client.auth.signInWithPassword(credentials);
  if (error) {
    if (error.code === 'email_not_confirmed')
      throw Error('Abre el enlace de confirmación que enviamos a tu correo.');
    if (error.status === 429)
      throw Error('Se alcanzó el límite de envíos. Intenta más tarde.');
    if (
      error.code === 'email_address_not_authorized' ||
      error.code === 'unexpected_failure'
    )
      throw Error(
        'No se pudo completar el registro. Verifica tu correo o contacta a Drinkalo.'
      );
    throw Error(
      registration
        ? 'No se pudo crear la cuenta. Revisa los datos o inicia sesión si ya tienes cuenta.'
        : 'Revisa tu correo y contraseña.'
    );
  }
  if (!data.session) {
    if (registration && data.user?.identities?.length === 0)
      throw Error('Si ya tienes cuenta, inicia sesión con tu contraseña original. Volver a registrarte no la cambia.');
    return null;
  }
  const { data: member } = await client
    .from('drinkalo_members')
    .select('id,role,profile')
    .eq('id', data.session.user.id)
    .maybeSingle();
  if (!member && merchantLogin && !registration) {
    const claim = await client.rpc('drinkalo_claim_merchant');
    if (claim.data === true) {
      return { id: data.session.user.id, role: 'merchant' as const, email: credentials.email };
    }
  }
  if (!member || !['merchant', 'client', 'driver'].includes(member.role)) {
    await client.auth.signOut({ scope: 'local' });
    throw Error('Esta cuenta no tiene un perfil en la aplicación.');
  }
  return {
    ...member.profile,
    id: member.id,
    role: member.role,
    email: credentials.email,
    password: '',
  } as Omit<RegisterPayload, 'role'> & { role: AccountRole; id: string };
}
export const confirmation =
  'Revisa tu correo, confirma el registro y vuelve aquí para iniciar sesión.';
