import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiConfig } from '../../config/api';
import { ApiConfigurationError, ApiHttpError } from './client';
import { customFetch } from './orvalFetch';

describe('Orval fetch mutator', () => {
  const originalBaseUrl = apiConfig.baseUrl;

  afterEach(() => {
    apiConfig.baseUrl = originalBaseUrl;
    vi.unstubAllGlobals();
  });

  it('uses the API origin and reports HTTP errors', async () => {
    apiConfig.baseUrl = 'https://api.example.test';
    const fetchMock = vi.fn(
      async () => new Response(null, { status: 503, statusText: 'Unavailable' }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(customFetch('/api/v1/properties/')).rejects.toMatchObject({
      name: 'ApiHttpError',
      status: 503,
      url: 'https://api.example.test/api/v1/properties/',
    } satisfies Partial<ApiHttpError>);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('returns the response envelope expected by generated operations', async () => {
    apiConfig.baseUrl = 'https://api.example.test';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ status: 'ok' }, { status: 200 })),
    );

    await expect(customFetch('/api/v1/health/')).resolves.toMatchObject({
      data: { status: 'ok' },
      status: 200,
      headers: expect.any(Headers),
    });
  });

  it('rejects requests when the API origin is missing', async () => {
    apiConfig.baseUrl = '';
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(customFetch('/api/v1/properties/')).rejects.toBeInstanceOf(ApiConfigurationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('handles empty successful responses', async () => {
    apiConfig.baseUrl = 'https://api.example.test';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 204 })),
    );

    await expect(customFetch('/api/v1/auth/logout/')).resolves.toMatchObject({
      data: undefined,
      status: 204,
      headers: expect.any(Headers),
    });
  });
});
