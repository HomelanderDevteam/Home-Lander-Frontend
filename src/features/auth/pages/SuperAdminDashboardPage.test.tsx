import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  authAdminsList,
  authAuditList,
  authSuperAdminsList,
  authUsersList,
  authUsersRolePartialUpdate,
} from '../../../lib/api/generated/orval/endpoints';
import type { User } from '../../../lib/api/generated/orval/models';
import { SuperAdminDashboardPage } from './SuperAdminDashboardPage';

vi.mock('../../../lib/api/generated/orval/endpoints', () => ({
  authAdminsCreate: vi.fn(),
  authAdminsDestroy: vi.fn(),
  authAdminsList: vi.fn(),
  authAuditList: vi.fn(),
  authSuperAdminsList: vi.fn(),
  authUsersList: vi.fn(),
  authUsersRolePartialUpdate: vi.fn(),
}));

const userAccount: User = {
  id: 'user-uuid',
  user_id: 'HML-USR-000001',
  role: 'USER',
  first_name: 'Ada',
  last_name: 'Example',
  full_name: 'Ada Example',
  phone_number: '+2348012345678',
  email: 'ada@example.com',
  email_verified: true,
  is_staff: false,
  is_active: true,
  date_joined: '2026-01-01T00:00:00Z',
};

function apiResponse<T>(data: T) {
  return { data, status: 200 as const, headers: new Headers() };
}

describe('SuperAdminDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authAdminsList).mockResolvedValue(apiResponse([]));
    vi.mocked(authAuditList).mockResolvedValue(apiResponse([]));
    vi.mocked(authSuperAdminsList).mockResolvedValue(apiResponse([]));
    vi.mocked(authUsersList).mockResolvedValue(apiResponse([userAccount]));
    vi.mocked(authUsersRolePartialUpdate).mockResolvedValue(
      apiResponse({ ...userAccount, role: 'ADMIN', is_staff: true }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads user details and promotes a selected user to Admin through the generated API', async () => {
    const user = userEvent.setup();
    render(<SuperAdminDashboardPage />);

    expect(await screen.findByText('Ada Example')).toBeVisible();
    expect(screen.getByText('HML-USR-000001 · ada@example.com')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Make Admin' }));

    expect(authUsersRolePartialUpdate).toHaveBeenCalledWith('user-uuid', { role: 'ADMIN' });
    expect(await screen.findByText('HML-USR-000001 promoted to Admin.')).toBeVisible();
    expect(screen.getByText('Administrators')).toBeVisible();
  });

  it('requires confirmation before promoting a user to Super Admin', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('confirm', vi.fn(() => true));
    render(<SuperAdminDashboardPage />);

    await user.click(await screen.findByRole('button', { name: 'Make Super Admin' }));

    expect(window.confirm).toHaveBeenCalled();
    expect(authUsersRolePartialUpdate).toHaveBeenCalledWith('user-uuid', {
      role: 'SUPER_ADMIN',
    });
  });
});
