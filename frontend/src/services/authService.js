import { isSupabaseConfigured } from '../lib/env';
import { setRememberMePreference, supabase } from '../lib/supabaseClient';

function assertSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.'
    );
  }
}

export async function signInWithPassword({ email, password, rememberMe = true }) {
  assertSupabase();
  setRememberMePreference(rememberMe);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(error.message || 'Invalid email or password.');
  }
  return data;
}

export async function signUpStudent({ fullName, email, password }) {
  assertSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
      },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });
  if (error) {
    throw new Error(error.message || 'Unable to create your account.');
  }

  // Fallback client-side insert only if session exists and trigger did not yet populate profile
  if (data?.session && data?.user) {
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', data.user.id)
      .maybeSingle();

    if (!existingProfile) {
      await supabase.from('profiles').insert({
        id: data.user.id,
        full_name: fullName.trim(),
        email: email.trim(),
      });
    }
  }

  return data;
}

export async function sendPasswordResetEmail(email) {
  assertSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) {
    throw new Error(error.message || 'Unable to send reset link.');
  }
}

export async function updatePassword(newPassword) {
  assertSupabase();
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) {
    throw new Error(error.message || 'Unable to update your password.');
  }
  return data;
}

export async function signOut() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message || 'Failed to sign out.');
  }
}

export async function fetchUserProfile(userId) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Unable to load profile.');
  }
  return data;
}
