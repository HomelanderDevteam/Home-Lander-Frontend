import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../features/auth/context/AuthContext';
import type { AuthService } from '../../features/auth/services/authService';
import type { AuthUser } from '../../features/auth/types/auth';
import { DashboardLayout } from './DashboardLayout';

function renderDashboard(user: AuthUser) {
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

  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <AuthProvider service={service}>
        <Routes>
          <Route element={<DashboardLayout />} path='/dashboard'>
            <Route element={<h1>Account overview</h1>} index />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('DashboardLayout navigation', () => {
  it('does not show the admin workspace for an operational role without an active permission', async () => {
    renderDashboard({
      id: 'ops-admin',
      userId: 'HML-ADM-000001',
      email: 'ops@example.com',
      accountRole: 'ADMIN',
      roles: ['admin', 'property-manager'],
      permissions: [],
    });

    expect(await screen.findByRole('heading', { name: 'Account overview' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Admin workspace' })).not.toBeInTheDocument();
  });

  it('shows the admin workspace when a supported permission is present', async () => {
    renderDashboard({
      id: 'support-admin',
      userId: 'HML-ADM-000002',
      email: 'support@example.com',
      accountRole: 'ADMIN',
      roles: ['admin', 'customer-support'],
      permissions: ['users.view'],
    });

    expect(await screen.findByRole('link', { name: 'Admin workspace' })).toBeVisible();
  });
});
