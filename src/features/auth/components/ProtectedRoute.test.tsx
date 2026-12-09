import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { apiClient } from '../../../lib/api/client';
import { createAuthService } from '../services/authService';
import type { AuthService } from '../services/authService';
import type { AuthUser } from '../types/auth';
import { ProtectedRoute, RoleBasedRoute } from './ProtectedRoute';

describe('ProtectedRoute', () => {
  it('does not render protected content when authentication is unconfigured', () => {
    render(
      <MemoryRouter>
        <AuthProvider service={createAuthService(apiClient)}>
          <ProtectedRoute>
            <h1>Private dashboard</h1>
          </ProtectedRoute>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByRole('heading', { name: 'Private dashboard' })).not.toBeInTheDocument();
    expect(screen.getByText(/sign-in is not connected/i)).toBeVisible();
  });

  it('denies a normalized user role that is not included in the route policy', async () => {
    const user: AuthUser = {
      id: 'test-user',
      userId: 'HML-USR-000001',
      email: 'user@example.com',
      accountRole: 'USER',
      roles: ['user'],
      permissions: [],
    };
    const service: AuthService = {
      isConfigured: true,
      getSession: async () => user,
      login: async () => user,
      register: async () => {},
      requestPasswordReset: async () => {},
      resetPassword: async () => {},
      verifyEmail: async () => {},
      logout: async () => {},
    };

    render(
      <MemoryRouter>
        <AuthProvider service={service}>
          <RoleBasedRoute roles={['admin']}>
            <h1>Admin only</h1>
          </RoleBasedRoute>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/does not have permission/i)).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Admin only' })).not.toBeInTheDocument();
  });

  it.each(['users.view', 'users.manage_status'])(
    'grants the user-management route when a custom role provides %s',
    async (permission) => {
      const user: AuthUser = {
        id: 'support-user',
        userId: 'HML-USR-000002',
        email: 'support@example.com',
        accountRole: 'USER',
        roles: ['user'],
        permissions: [permission],
      };
      const service: AuthService = {
        isConfigured: true,
        getSession: async () => user,
        login: async () => user,
        register: async () => {},
        requestPasswordReset: async () => {},
        resetPassword: async () => {},
        verifyEmail: async () => {},
        logout: async () => {},
      };

      render(
        <MemoryRouter>
          <AuthProvider service={service}>
            <RoleBasedRoute
              roles={['super-admin']}
              permissions={['users.view', 'users.manage_status']}
            >
              <h1>User management workspace</h1>
            </RoleBasedRoute>
          </AuthProvider>
        </MemoryRouter>,
      );

      expect(
        await screen.findByRole('heading', { name: 'User management workspace' }),
      ).toBeVisible();
    },
  );
});
