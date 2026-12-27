const RAW_API_URL = import.meta.env.VITE_API_URL || '';
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

if (!API_BASE_URL) {
  console.warn('VITE_API_URL is not defined. Check your .env file.');
}

export const TOKEN_KEY = 'auth_token';
export const USER_KEY = 'auth_user';

let memoryAccessToken = null;
let refreshPromise = null;
let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export function resolveApiUrl(endpoint) {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }

  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function getAuthToken() {
  return memoryAccessToken;
}

export function setAccessToken(token) {
  memoryAccessToken = token || null;
}

export function updateStoredTokens({ accessToken, token }) {
  const nextAccessToken = accessToken || token || null;
  memoryAccessToken = nextAccessToken;
}

export function clearAuthStorage() {
  memoryAccessToken = null;

  [localStorage, sessionStorage].forEach((storage) => {
    storage.removeItem(TOKEN_KEY);
    storage.removeItem('auth_refresh_token');
    storage.removeItem(USER_KEY);
  });
}

export async function parseJsonResponse(response) {
  const rawText = await response.text();
  let json = null;

  if (rawText) {
    try {
      json = JSON.parse(rawText);
    } catch {
      json = null;
    }
  }

  if (!response.ok) {
    // const message =
    //   json?.message || json?.error || `HTTP error ${response.status}`;
    // const error = new Error(message);
    // error.status = response.status;
    // error.payload = json;
    // throw error;
    const details = Array.isArray(json?.errors)
      ? json.errors.map((e) => `${e.field}: ${e.message}`).join('; ')
      : '';
    const error = new Error(details ? `${json.message}: ${details}` : (json?.message || 'Request failed'));
    error.errors = json?.errors;
    throw error;
  }

  return json ?? {};
}

export async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(resolveApiUrl('/auth/refresh'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json; charset=UTF-8',
        },
      });

      if (response.status === 401 || response.status === 403) {
        return { token: null, unauthorized: true };
      }

      if (!response.ok) {
        return { token: null, unauthorized: false };
      }

      const json = await parseJsonResponse(response);
      const payload = json?.data ?? json ?? {};
      const nextAccessToken = payload.accessToken || payload.token || null;

      if (!nextAccessToken) {
        return { token: null, unauthorized: false };
      }

      memoryAccessToken = nextAccessToken;
      return { token: nextAccessToken, unauthorized: false };
    } catch {
      return { token: null, unauthorized: false };
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function buildHeaders(rawHeaders, token, body) {
  const headers = new Headers(rawHeaders || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (body instanceof FormData) {
    headers.delete('Content-Type');
  }

  return headers;
}

export async function apiFetch(endpoint, options = {}) {
  const url = resolveApiUrl(endpoint);
  const headers = buildHeaders(options.headers, null, options.body);

  return fetch(url, {
    ...options,
    credentials: options.credentials ?? 'include',
    headers,
  });
}

export async function authFetch(
  endpoint,
  options = {},
  { retryOnAuth = true } = {}
) {
  const url = resolveApiUrl(endpoint);
  const token = getAuthToken();

  const response = await fetch(url, {
    ...options,
    credentials: options.credentials ?? 'include',
    headers: buildHeaders(options.headers, token, options.body),
  });

  if (response.status !== 401 || !retryOnAuth) {
    return response;
  }

  const refreshed = await refreshAccessToken();

  if (!refreshed.token) {
    if (refreshed.unauthorized) {
      clearAuthStorage();
      await onUnauthorizedHandler?.();
    }
    return response;
  }

  return fetch(url, {
    ...options,
    credentials: options.credentials ?? 'include',
    headers: buildHeaders(options.headers, refreshed.token, options.body),
  });
}

export async function requestJson(
  endpoint,
  options = {},
  { auth = false, retryOnAuth = true } = {}
) {
  const response = auth
    ? await authFetch(endpoint, options, { retryOnAuth })
    : await apiFetch(endpoint, options);

  const json = await parseJsonResponse(response);
  return json?.data ?? json;
}