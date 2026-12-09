import { isSupabaseConfigured } from '../lib/env';
import { supabase } from '../lib/supabaseClient';

function assertSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
}

export async function fetchUserBookmarkIds(userId) {
  if (!userId || !isSupabaseConfigured || !supabase) return new Set();
  const { data, error } = await supabase
    .from('bookmarks')
    .select('resource_id')
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Unable to load bookmarks.');
  }
  return new Set((data || []).map((row) => row.resource_id));
}

export async function fetchUserBookmarkedResources(userId) {
  assertSupabase();
  const { data, error } = await supabase
    .from('bookmarks')
    .select('id, created_at, resource:resources(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to load your bookmarked resources.');
  }

  return (data || [])
    .filter((row) => row.resource)
    .map((row) => ({
      bookmarkId: row.id,
      bookmarkedAt: row.created_at,
      ...row.resource,
    }));
}

export async function addBookmark(userId, resourceId) {
  assertSupabase();
  const { error } = await supabase.from('bookmarks').insert({
    user_id: userId,
    resource_id: resourceId,
  });

  if (error && error.code !== '23505') {
    throw new Error(error.message || 'Unable to bookmark this resource.');
  }
}

export async function removeBookmark(userId, resourceId) {
  assertSupabase();
  const { error } = await supabase
    .from('bookmarks')
    .delete()
    .eq('user_id', userId)
    .eq('resource_id', resourceId);

  if (error) {
    throw new Error(error.message || 'Unable to remove bookmark.');
  }
}
