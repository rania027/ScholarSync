import { apiRequest, apiUploadWithProgress } from '../lib/apiClient';
import { isSupabaseConfigured } from '../lib/env';
import { getFileNameFromPath } from '../lib/formatters';
import { supabase } from '../lib/supabaseClient';

export const RESOURCE_CATEGORIES = [
  'Lecture Notes',
  'Question Papers',
  'Assignments',
  'Reference Materials',
];

export const RESOURCE_SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

function assertSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Please configure frontend/.env with your Supabase project credentials.'
    );
  }
}

export async function fetchResources({
  search = '',
  subject = 'all',
  semester = 'all',
  category = 'all',
  page = 1,
  pageSize = 24,
} = {}) {
  assertSupabase();

  let query = supabase
    .from('resources')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  const trimmed = search.trim();
  if (trimmed) {
    const escaped = trimmed.replace(/[%_,]/g, '');
    if (escaped) {
      query = query.or(
        `title.ilike.%${escaped}%,subject.ilike.%${escaped}%,category.ilike.%${escaped}%`
      );
    }
  }

  if (subject && subject !== 'all') {
    query = query.eq('subject', subject);
  }
  if (semester && semester !== 'all') {
    query = query.eq('semester', semester);
  }
  if (category && category !== 'all') {
    query = query.eq('category', category);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) {
    throw new Error(error.message || 'Unable to load academic resources.');
  }

  return {
    items: data || [],
    total: count ?? (data ? data.length : 0),
  };
}

export async function fetchAllResourceFacets() {
  assertSupabase();
  const { data, error } = await supabase
    .from('resources')
    .select('id, subject, semester, category, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to load resource metadata.');
  }

  const rows = data || [];
  const subjects = [...new Set(rows.map((r) => r.subject).filter(Boolean))].sort();
  const semesters = [...new Set(rows.map((r) => r.semester).filter(Boolean))].sort();
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentCount = rows.filter((r) => new Date(r.created_at).getTime() >= sevenDaysAgo).length;

  return {
    totalCount: rows.length,
    subjects,
    semesters,
    recentCount,
  };
}

export async function fetchResourceById(resourceId) {
  assertSupabase();
  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .eq('id', resourceId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load resource details.');
  }
  if (!data) {
    throw new Error('The requested resource could not be found.');
  }
  return data;
}

export async function getSignedPdfUrl(resource, { download = false } = {}) {
  assertSupabase();
  const filename = getFileNameFromPath(resource.file_path, resource.title);

  try {
    const query = download ? '?download=true' : '';
    const data = await apiRequest(`/api/resources/${resource.id}/signed-url${query}`);
    if (data?.signed_url) {
      return { signedUrl: data.signed_url, filename: data.filename || filename };
    }
  } catch (err) {
    // Only fall back to direct Supabase Storage signed URL if backend is unreachable
    if (err?.code !== 'NETWORK_ERROR') {
      throw err;
    }
  }

  const { data, error } = await supabase.storage
    .from('academic-resources')
    .createSignedUrl(
      resource.file_path,
      300,
      download ? { download: filename } : undefined
    );

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate a secure PDF access link.');
  }

  return { signedUrl: data.signedUrl, filename };
}

export async function downloadResourcePdf(resource) {
  const { signedUrl, filename } = await getSignedPdfUrl(resource, { download: true });
  const link = document.createElement('a');
  link.href = signedUrl;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function adminCreateResource(
  { title, subject, semester, category, description, file },
  onProgress
) {
  const formData = new FormData();
  formData.append('title', title.trim());
  formData.append('subject', subject.trim());
  formData.append('semester', semester || '');
  formData.append('category', category || '');
  formData.append('description', description.trim());
  formData.append('file', file);

  return apiUploadWithProgress('/api/admin/resources', formData, {
    method: 'POST',
    onProgress,
  });
}

export async function adminUpdateResource(
  resourceId,
  { title, subject, semester, category, description, file },
  onProgress
) {
  const formData = new FormData();
  formData.append('title', title.trim());
  formData.append('subject', subject.trim());
  formData.append('semester', semester || '');
  formData.append('category', category || '');
  formData.append('description', description.trim());
  if (file) {
    formData.append('file', file);
  }

  return apiUploadWithProgress(`/api/admin/resources/${resourceId}`, formData, {
    method: 'PATCH',
    onProgress,
  });
}

export async function adminDeleteResource(resourceId) {
  return apiRequest(`/api/admin/resources/${resourceId}`, {
    method: 'DELETE',
  });
}
