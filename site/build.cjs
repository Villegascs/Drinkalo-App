// Public Supabase client settings. Vercel overrides take precedence as a pair.
const { execFileSync } = require('node:child_process');
const env = { ...process.env, DRINKALO_SITE: '1' };
if (!env.EXPO_PUBLIC_SUPABASE_URL && !env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  env.EXPO_PUBLIC_SUPABASE_URL = 'https://mtwleiekiqxokuwjconx.supabase.co';
  env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_hRIsXtysZCBj0ilm6yWN3g_q7PeiqYi';
}
if (!env.EXPO_PUBLIC_SUPABASE_URL || !env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
  throw Error('Configure both public Supabase settings.');
}
execFileSync(process.execPath, [require.resolve('expo/bin/cli'), 'export', '--platform', 'web'], {env, stdio:'inherit'});
require('./finish.cjs');
