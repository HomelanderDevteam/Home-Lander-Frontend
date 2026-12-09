import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { apiClient } from '../../../lib/api/client';
import { AuthNotConfiguredError, type AuthService } from '../services/authService';
import { createAuthService } from '../services/authService';
import type { AuthUser } from '../types/auth';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { ResetPasswordPage } from './ResetPasswordPage';
import { EmailVerificationPage } from './EmailVerificationPage';

function renderAuthPage(page: ReactNode) {
  return render(
    <MemoryRouter>
      <AuthProvider service={createAuthService(apiClient)}>{page}</AuthProvider>
    </MemoryRouter>,
  );
}

describe('authentication pages', () => {
  it('shows accessible login validation and explains auth is not configured on submit', async () => {
    const user = userEvent.setup();
    renderAuthPage(<LoginPage />);

    expect(screen.getByLabelText('Email, phone number, or User ID')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(
      await screen.findByText('Enter your email address, phone number, or User ID.'),
    ).toBeVisible();

    await user.type(screen.getByLabelText('Email, phone number, or User ID'), 'buyer@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      new AuthNotConfiguredError().message,
    );
  });

  it.each([
    {
      accountRole: 'ADMIN' as const,
      role: 'admin' as const,
      heading: 'Admin dashboard',
    },
    {
      accountRole: 'SUPER_ADMIN' as const,
      role: 'super-admin' as const,
      heading: 'Super Admin dashboard',
    },
  ])(
    'routes shared sign-in to the $heading based on backend role',
    async ({ accountRole, role, heading }) => {
      const user = userEvent.setup();
      const authenticatedUser: AuthUser = {
        id: 'test-id',
        userId: 'HML-ADM-000001',
        email: 'staff@example.com',
        accountRole,
        roles: [role],
        permissions:
          accountRole === 'ADMIN'
            ? ['users.view', 'users.manage_status']
            : ['users.view', 'users.manage_status', 'admins.manage', 'roles.manage', 'audit.view'],
      };
      const service: AuthService = {
        isConfigured: true,
        getSession: async () => null,
        login: async () => authenticatedUser,
        register: async () => {},
        requestPasswordReset: async () => {},
        resetPassword: async () => {},
        verifyEmail: async () => {},
        logout: async () => {},
      };

      render(
        <MemoryRouter initialEntries={['/login']}>
          <AuthProvider service={service}>
            <Routes>
              <Route path='/login' element={<LoginPage />} />
              <Route path='/admin/dashboard' element={<h1>Admin dashboard</h1>} />
              <Route path='/super-admin/dashboard' element={<h1>Super Admin dashboard</h1>} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>,
      );

      await user.type(
        screen.getByLabelText('Email, phone number, or User ID'),
        'staff@example.com',
      );
      await user.type(screen.getByLabelText('Password'), 'secure-password');
      await user.click(screen.getByRole('button', { name: 'Sign in' }));

      expect(await screen.findByRole('heading', { name: heading })).toBeVisible();
    },
  );

  it('does not redirect an operational admin role to the user-management dashboard without permission', async () => {
    const user = userEvent.setup();
    const authenticatedUser: AuthUser = {
      id: 'ops-id',
      userId: 'HML-ADM-000002',
      email: 'ops@example.com',
      accountRole: 'ADMIN',
      roles: ['admin', 'property-manager'],
      permissions: [],
    };
    const service: AuthService = {
      isConfigured: true,
      getSession: async () => null,
      login: async () => authenticatedUser,
      register: async () => {},
      requestPasswordReset: async () => {},
      resetPassword: async () => {},
      verifyEmail: async () => {},
      logout: async () => {},
    };

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider service={service}>
          <Routes>
            <Route path='/login' element={<LoginPage />} />
            <Route path='/dashboard' element={<h1>Account dashboard</h1>} />
            <Route path='/admin/dashboard' element={<h1>Admin dashboard</h1>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Email, phone number, or User ID'), 'ops@example.com');
    await user.type(screen.getByLabelText('Password'), 'secure-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Account dashboard' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Admin dashboard' })).not.toBeInTheDocument();
  });

  it('shows registration requirements and password mismatch validation', async () => {
    const user = userEvent.setup();
    renderAuthPage(<RegisterPage />);

    expect(screen.getByLabelText('First name')).toBeVisible();
    expect(screen.getByLabelText('Phone number')).toBeVisible();
    expect(screen.getByRole('checkbox')).toBeVisible();

    await user.type(screen.getByLabelText('First name'), 'Ada');
    await user.type(screen.getByLabelText('Last name'), 'Okafor');
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com');
    await user.type(screen.getByLabelText('Phone number'), '+234 801 234 5678');
    await user.type(screen.getByLabelText('Password'), 'Securepass8');
    await user.type(screen.getByLabelText('Confirm password'), 'Differentpass8');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Passwords do not match.')).toBeVisible();
  }, 15000);

  it('provides reset, new-password, and email-verification forms', async () => {
    const user = userEvent.setup();

    const resetView = renderAuthPage(<ForgotPasswordPage />);
    expect(screen.getByLabelText('Email address')).toBeVisible();
    resetView.unmount();

    const passwordView = renderAuthPage(<ResetPasswordPage />);
    expect(screen.getByLabelText('New password')).toBeVisible();
    passwordView.unmount();

    renderAuthPage(<EmailVerificationPage />);
    await user.click(screen.getByRole('button', { name: 'Verify email' }));
    expect(await screen.findByText('The verification link is incomplete.')).toBeVisible();
  });
});
