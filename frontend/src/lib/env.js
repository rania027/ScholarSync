const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').trim();

export const env = {
  supabaseUrl: rawSupabaseUrl,
  supabaseAnonKey: rawSupabaseAnonKey,
  apiBaseUrl: rawApiBaseUrl.replace(/\/+$/, ''),
};

export const isSupabaseConfigured =
  Boolean(env.supabaseUrl) &&
  Boolean(env.supabaseAnonKey) &&
  !env.supabaseUrl.includes('your_supabase') &&
  !env.supabaseAnonKey.includes('your_supabase') &&
  /^https?:\/\//i.test(env.supabaseUrl);
