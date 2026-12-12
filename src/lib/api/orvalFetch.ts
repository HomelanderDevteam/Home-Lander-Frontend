import { apiConfig } from '../../config/api';
import { ApiConfigurationError, ApiHttpError, getApiErrorDetail } from './client';
import { apiFetch } from './request';

export async function customFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const baseUrl = apiConfig.baseUrl;
  if (!baseUrl) {
    throw new ApiConfigurationError();
  }

  const requestUrl = new URL(url, baseUrl).toString();
  const headers = new Headers({ Accept: 'application/json' });
  new Headers(options?.headers).forEach((value, key) => headers.set(key, value));
  if (typeof options?.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await apiFetch(requestUrl, { ...options, headers });
  if (!response.ok) {
    const detail = await getApiErrorDetail(response.clone());
    throw new ApiHttpError(response.status, response.statusText, requestUrl, detail);
  }
  if (response.status === 204) {
    return { data: undefined, status: response.status, headers: response.headers } as T;
  }

  return {
    data: await response.json(),
    status: response.status,
    headers: response.headers,
  } as T;
}
