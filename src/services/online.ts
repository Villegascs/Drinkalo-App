import { createClient } from '@supabase/supabase-js';
import { partnerMode } from './partnerMode';
const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
export const client =
  partnerMode &&
  url &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
  key?.startsWith('sb_publishable_')
    ? createClient(url, key, {
        auth: {
          persistSession: false,
          detectSessionInUrl: false,
          autoRefreshToken: true,
        },
      })
    : null;
