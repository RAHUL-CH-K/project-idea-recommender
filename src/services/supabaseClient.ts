import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const metaEnv = (
  import.meta as ImportMeta & { env?: Record<string, string | undefined> }
).env;

const supabaseUrl = metaEnv?.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = metaEnv?.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase client is not configured. Ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in .env.local.',
    );
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? getSupabaseClient()
  : null;
