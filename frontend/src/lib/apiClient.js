import { env } from './env';
import { supabase } from './supabaseClient';

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function getAccessToken() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

export async function apiRequest(path, { method = 'GET', body = null, headers = {}, requireAuth = true } = {}) {
  const token = requireAuth ? await getAccessToken() : null;
  if (requireAuth && !token) {
    throw new ApiError('Your session has expired. Please sign in again.', {
      status: 401,
      code: 'SESSION_EXPIRED',
    });
  }

  const finalHeaders = { ...headers };
  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }
  if (body && !(body instanceof FormData) && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      method,
      headers: finalHeaders,
      body: body && !(body instanceof FormData) && typeof body !== 'string' ? JSON.stringify(body) : body,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the ScholarSync backend server. Please verify the FastAPI server is running.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const detail = payload?.detail;
    const message =
      (typeof detail === 'object' && detail?.message) ||
      (typeof detail === 'string' && detail) ||
      payload?.message ||
      `Request failed with status ${response.status}.`;
    const code = (typeof detail === 'object' && detail?.code) || 'REQUEST_FAILED';
    throw new ApiError(message, { status: response.status, code });
  }

  return payload;
}

/**
 * XHR-backed multipart upload with real upload progress callback.
 */
export async function apiUploadWithProgress(path, formData, { method = 'POST', onProgress } = {}) {
  const token = await getAccessToken();
  if (!token) {
    throw new ApiError('Your session has expired. Please sign in again.', {
      status: 401,
      code: 'SESSION_EXPIRED',
    });
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `${env.apiBaseUrl}${path}`, true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };

    xhr.onerror = () => {
      reject(
        new ApiError(
          'Unable to reach the ScholarSync backend server. Please verify the FastAPI server is running.',
          { status: 0, code: 'NETWORK_ERROR' }
        )
      );
    };

    xhr.onload = () => {
      let payload = null;
      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload);
        return;
      }

      const detail = payload?.detail;
      const message =
        (typeof detail === 'object' && detail?.message) ||
        (typeof detail === 'string' && detail) ||
        payload?.message ||
        `Upload failed with status ${xhr.status}.`;
      const code = (typeof detail === 'object' && detail?.code) || 'UPLOAD_FAILED';
      reject(new ApiError(message, { status: xhr.status, code }));
    };

    xhr.send(formData);
  });
}
