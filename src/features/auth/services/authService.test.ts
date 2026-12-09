import { apiClient } from '../../../lib/api/client';
import { apiConfig } from '../../../config/api';
import { describe, expect, it, vi } from 'vitest';
import { createAuthRoleMapper } from './authRoleMapping';
import { authApiContract, AuthNotConfiguredError, createAuthService } from './authService';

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

  it.each([
    {
      backendRole: 'ADMIN' as const,
      expectedRoles: ['admin'],
      expectedPermissions: ['users.view', 'users.manage_status'],
      userId: 'HML-ADM-000001',
      firstName: 'Ada',
      lastName: 'Admin',
    },
    {
      backendRole: 'ADMIN' as const,
      expectedRoles: ['admin', 'property-manager'],
      expectedPermissions: [],
      userId: 'HML-ADM-000002',
      firstName: 'Pat',
      lastName: 'Manager',
      expectedCustomRole: {
        id: 'property-manager-id',
        key: 'property-manager',
        name: 'Property Manager',
        description: 'Manage property operations.',
        category: 'OPERATIONAL',
        permissions: [],
        is_system: true,
        is_active: true,
      },
    },
    {
      backendRole: 'USER' as const,
      expectedRoles: ['user', 'buyer'],
      expectedPermissions: ['users.view'],
      userId: 'HML-USR-000001',
      firstName: 'Sam',
      lastName: 'User',
    },
    {
      backendRole: 'SUPER_ADMIN' as const,
      expectedRoles: ['super-admin'],
      expectedPermissions: [
        'users.view',
        'users.manage_status',
        'admins.manage',
        'roles.manage',
        'audit.view',
      ],
      userId: 'HML-SAD-000001',
      firstName: 'Sally',
      lastName: 'Root',
    },
  ])(
    'uses the shared backend login and maps the $backendRole account role',
    async ({
      backendRole,
      expectedRoles,
      expectedPermissions,
      userId,
      firstName,
      lastName,
      expectedCustomRole,
    }) => {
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
            user_id: userId,
            role: backendRole,
            first_name: firstName,
            last_name: lastName,
            full_name: `${firstName} ${lastName}`,
            email: 'ada@example.com',
            custom_roles:
              backendRole === 'USER'
                ? [
                    {
                      id: 'custom-role-id',
                      key: 'support-viewer',
                      name: 'Support Viewer',
                      description: 'View users.',
                      category: 'CUSTOM',
                      permissions: ['users.view'],
                      is_system: false,
                      is_active: true,
                      assigned_user_count: 1,
                    },
                    {
                      id: 'buyer-role-id',
                      key: 'buyer',
                      name: 'Buyer',
                      description: 'Search properties.',
                      category: 'MARKETPLACE',
                      permissions: [],
                      is_system: true,
                      is_active: true,
                    },
                  ]
                : expectedCustomRole
                  ? [expectedCustomRole]
                  : [],
          },
        });
      });
      vi.stubGlobal('fetch', fetchMock);

      try {
        const user = await authApiContract.login(apiClient, {
          identifier: userId,
          password: 'secure-password',
        });

        expect(user.accountRole).toBe(backendRole);
        expect(user.roles).toEqual(expectedRoles);
        expect(user.permissions).toEqual(expectedPermissions);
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
    },
  );
});
