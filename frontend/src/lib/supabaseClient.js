import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env';

const REMEMBER_ME_KEY = 'scholarsync_remember_me';

export function getRememberMePreference() {
  try {
    const val = window.localStorage.getItem(REMEMBER_ME_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setRememberMePreference(remember) {
  try {
    window.localStorage.setItem(REMEMBER_ME_KEY, remember ? 'true' : 'false');
  } catch {
    // Ignore storage errors in restricted environments
  }
}

const adaptiveStorage = {
  getItem(key) {
    try {
      const preferLocal = getRememberMePreference();
      const primary = preferLocal ? window.localStorage : window.sessionStorage;
      const secondary = preferLocal ? window.sessionStorage : window.localStorage;
      return primary.getItem(key) ?? secondary.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      const preferLocal = getRememberMePreference();
      if (preferLocal) {
        window.sessionStorage.removeItem(key);
        window.localStorage.setItem(key, value);
      } else {
        window.localStorage.removeItem(key);
        window.sessionStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage errors
    }
  },
  removeItem(key) {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  },
};

export const supabase = isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: adaptiveStorage,
      },
    })
  : null;
