import { apiClient } from '../../../lib/api/client';
import { apiConfig } from '../../../config/api';
import { describe, expect, it, vi } from 'vitest';
import { createAuthRoleMapper } from './authRoleMapping';
import {
  authApiContract,
  AuthNotConfiguredError,
  createAuthService,
} from './authService';

describe('authentication service boundary', () => {
  it('rejects auth actions explicitly when no backend contract is configured', async () => {
    const service = createAuthService(apiClient);

    expect(service.isConfigured).toBe(false);
    await expect(
      service.login({ identifier: 'buyer@example.com', password: 'password' }),
    ).rejects.toBeInstanceOf(AuthNotConfiguredError);
  });

  it('maps backend role values only through caller-provided configuration', () => {
    const mapRoles = createAuthRoleMapper({
      marketplace_customer: ['buyer'],
      owner_review_pending: ['property-owner', 'agent-applicant'],
    });

    expect(mapRoles(['marketplace_customer', 'owner_review_pending', 'unknown'])).toEqual([
      'buyer',
      'property-owner',
      'agent-applicant',
    ]);
  });

  it('uses the shared backend login and maps the trusted backend role', async () => {
    const previousBaseUrl = apiConfig.baseUrl;
    apiConfig.baseUrl = 'https://api.example.test';
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const requestUrl = input instanceof Request ? input.url : String(input);
      if (requestUrl.includes('/csrf/')) {
        return Response.json({ csrfToken: 'csrf-test-token' });
      }
      expect(init?.credentials).toBe('include');
      expect(new Headers(init?.headers).get('X-CSRFToken')).toBe('csrf-test-token');
      return Response.json({
        user: {
          id: 'uuid-1',
          user_id: 'HML-ADM-000001',
          role: 'ADMIN',
          first_name: 'Ada',
          last_name: 'Admin',
          full_name: 'Ada Admin',
          email: 'ada@example.com',
        },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    try {
      const user = await authApiContract.login(
        apiClient,
        { identifier: 'HML-ADM-000001', password: 'secure-password' },
      );

      expect(user.accountRole).toBe('ADMIN');
      expect(user.roles).toEqual(['admin']);
      const loginCall = fetchMock.mock.calls.find(([input]) =>
        String(input).includes('/auth/login/'),
      );
      expect(loginCall).toBeDefined();
      expect(String(loginCall?.[0])).toContain('/api/v1/auth/login/');
      expect(new Headers(loginCall?.[1]?.headers).get('X-CSRFToken')).toBe('csrf-test-token');
      expect(loginCall?.[1]?.credentials).toBe('include');
    } finally {
      apiConfig.baseUrl = previousBaseUrl;
      vi.unstubAllGlobals();
    }
  });
});
