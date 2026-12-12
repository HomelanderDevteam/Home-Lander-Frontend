import { apiConfig } from '../../config/api';

let csrfToken: string | null = null;

function isUnsafeMethod(method = 'GET') {
  return !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method.toUpperCase());
}

function readCsrfCookie() {
  if (typeof document === 'undefined') {
    return null;
  }
  const token = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('csrftoken='))
    ?.slice('csrftoken='.length);
  return token ? decodeURIComponent(token) : null;
}

async function getCsrfToken(fetchImpl: typeof fetch) {
  const cookieToken = readCsrfCookie();
  if (cookieToken) {
    csrfToken = cookieToken;
    return cookieToken;
  }
  if (csrfToken) {
    return csrfToken;
  }

  const response = await fetchImpl(new URL('/api/v1/auth/csrf/', apiConfig.baseUrl), {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Could not initialize secure API session (HTTP ${response.status}).`);
  }
  const payload = (await response.json()) as { csrfToken?: string };
  if (!payload.csrfToken) {
    throw new Error('The API did not return a CSRF token.');
  }
  csrfToken = payload.csrfToken;
  return csrfToken;
}

export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
  fetchImpl: typeof fetch = fetch,
) {
  const request = input instanceof Request ? input : undefined;
  const method = init?.method ?? request?.method ?? 'GET';
  const headers = new Headers(request?.headers);
  new Headers(init?.headers).forEach((value, key) => headers.set(key, value));

  if (isUnsafeMethod(method) && typeof document !== 'undefined') {
    headers.set('X-CSRFToken', await getCsrfToken(fetchImpl));
  }

  return fetchImpl(input, {
    ...init,
    credentials: 'include',
    headers,
  });
}
