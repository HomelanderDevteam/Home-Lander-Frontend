import createClient, { type Client, type ClientOptions, type Middleware } from 'openapi-fetch';
import type { paths } from './generated/schema';
import { apiConfig } from '../../config/api';
import { apiFetch } from './request';

export type ApiClient = Client<paths>;

export interface ApiClientOptions {
  baseUrl?: string;
  getAuthHeaders?: () => HeadersInit | Promise<HeadersInit>;
  fetch?: ClientOptions['fetch'];
}

export class ApiConfigurationError extends Error {
  constructor() {
    super('Set VITE_API_BASE_URL before making API requests.');
    this.name = 'ApiConfigurationError';
  }
}

export class ApiHttpError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly url: string;

  constructor(status: number, statusText: string, url: string, detail?: string) {
    super(detail || `API request failed with HTTP ${status}${statusText ? ` ${statusText}` : ''}.`);
    this.name = 'ApiHttpError';
    this.status = status;
    this.statusText = statusText;
    this.url = url;
  }
}

export function createApiClient<Paths extends object = paths>(
  options: ApiClientOptions = {},
): Client<Paths> {
  const baseUrl = options.baseUrl ?? apiConfig.baseUrl;
  const requestBaseUrl = baseUrl || (typeof window === 'undefined' ? '' : window.location.origin);
  const clientFetch = options.fetch;
  const fetchImpl: typeof fetch = clientFetch
    ? (input, init) => clientFetch(new Request(input, init))
    : (input, init) => globalThis.fetch(input, init);
  const client = createClient<Paths>({
    baseUrl: requestBaseUrl,
    fetch: (request) => apiFetch(request, undefined, fetchImpl),
    headers: { Accept: 'application/json' },
  });

  const middleware: Middleware = {
    async onRequest({ request }) {
      if (!baseUrl) {
        throw new ApiConfigurationError();
      }

      if (!options.getAuthHeaders) {
        return request;
      }

      const headers = new Headers(request.headers);
      new Headers(await options.getAuthHeaders()).forEach((value, key) => {
        headers.set(key, value);
      });

      return new Request(request, { headers });
    },
    async onResponse({ request, response }) {
      if (!response.ok) {
        const detail = await getApiErrorDetail(response.clone());
        throw new ApiHttpError(response.status, response.statusText, request.url, detail);
      }
    },
  };
  client.use(middleware);

  return client;
}

export const apiClient = createApiClient();

export async function getApiErrorDetail(response: Response): Promise<string | undefined> {
  const text = await response.text();
  if (!text) {
    return undefined;
  }
  try {
    const body: unknown = JSON.parse(text);
    if (typeof body === 'string') {
      return body;
    }
    if (typeof body === 'object' && body !== null) {
      const record = body as Record<string, unknown>;
      if (typeof record.detail === 'string') {
        return record.detail;
      }
      return Object.entries(record)
        .map(([field, messages]) => {
          const value = Array.isArray(messages) ? messages.join(' ') : String(messages);
          return `${field}: ${value}`;
        })
        .join(' ');
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }
  return undefined;
}
