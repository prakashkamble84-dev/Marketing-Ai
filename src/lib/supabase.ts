import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { validateClientSupabaseConfig } from '../utils/envConfig';

const clientSupabaseConfig = validateClientSupabaseConfig({
  url: import.meta.env.VITE_SUPABASE_URL,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
});

export const isSupabaseConfigured = clientSupabaseConfig.isConfigured;
export const supabaseConfigError = clientSupabaseConfig.errorMessage;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(clientSupabaseConfig.url, clientSupabaseConfig.anonKey)
  : null;
