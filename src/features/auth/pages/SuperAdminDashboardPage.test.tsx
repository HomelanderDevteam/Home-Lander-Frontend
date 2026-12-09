import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  authAdminsList,
  authAuditList,
  authRoleAssignmentsHistoryList,
  authRolesCreate,
  authRolesDestroy,
  authRolesPartialUpdate,
  authRolesList,
  authSuperAdminsList,
  authUsersAccessRolesPartialUpdate,
  authUsersList,
  authUsersRolePartialUpdate,
} from '../../../lib/api/generated/orval/endpoints';
import type {
  CustomAccountRole,
  RoleCatalogResponse,
  User,
} from '../../../lib/api/generated/orval/models';
import { SuperAdminDashboardPage } from './SuperAdminDashboardPage';

vi.mock('../../../lib/api/generated/orval/endpoints', () => ({
  authAdminsCreate: vi.fn(),
  authAdminsDestroy: vi.fn(),
  authAdminsList: vi.fn(),
  authAuditList: vi.fn(),
  authRoleAssignmentsHistoryList: vi.fn(),
  authRolesCreate: vi.fn(),
  authRolesDestroy: vi.fn(),
  authRolesPartialUpdate: vi.fn(),
  authRolesList: vi.fn(),
  authSuperAdminsList: vi.fn(),
  authUsersAccessRolesPartialUpdate: vi.fn(),
  authUsersList: vi.fn(),
  authUsersRolePartialUpdate: vi.fn(),
}));

const customRole: CustomAccountRole = {
  id: 'custom-role-uuid',
  key: 'support-viewer',
  name: 'Support Viewer',
  description: 'May view registered user accounts.',
  category: 'CUSTOM',
  permissions: ['users.view'],
  is_system: false,
  is_active: true,
  assigned_user_count: 0,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  created_by_user_id: null,
  updated_by_user_id: null,
};

const roleCatalog: RoleCatalogResponse = {
  roles: [
    {
      id: null,
      key: 'USER',
      name: 'Normal user',
      description: 'Manage own account.',
      category: 'ACCOUNT',
      permissions: [],
      is_system: true,
      is_active: true,
      assigned_user_count: 1,
    },
    {
      id: null,
      key: 'ADMIN',
      name: 'Admin',
      description: 'Manage normal user accounts.',
      category: 'ACCOUNT',
      permissions: ['users.view', 'users.manage_status'],
      is_system: true,
      is_active: true,
      assigned_user_count: 0,
    },
    {
      id: null,
      key: 'SUPER_ADMIN',
      name: 'Super Admin',
      description: 'Manage the platform.',
      category: 'ACCOUNT',
      permissions: ['users.view', 'users.manage_status', 'roles.manage'],
      is_system: true,
      is_active: true,
      assigned_user_count: 1,
    },
    {
      id: 'buyer-role-uuid',
      key: 'buyer',
      name: 'Buyer',
      description: 'Search properties and submit enquiries.',
      category: 'MARKETPLACE',
      permissions: [],
      is_system: true,
      is_active: true,
      assigned_user_count: 0,
    },
    {
      id: 'property-manager-role-uuid',
      key: 'property-manager',
      name: 'Property Manager',
      description: 'Manage property operations.',
      category: 'OPERATIONAL',
      permissions: [],
      is_system: true,
      is_active: true,
      assigned_user_count: 0,
    },
    {
      ...customRole,
      permissions: [...customRole.permissions],
    },
  ],
  available_permissions: [
    {
      code: 'users.view',
      name: 'View user accounts',
      description: 'View registered user account details.',
      group: 'User management',
      assignable: true,
      is_active: true,
    },
    {
      code: 'users.manage_status',
      name: 'Manage user status',
      description: 'Activate or deactivate normal user accounts.',
      group: 'User management',
      assignable: true,
      is_active: true,
    },
    {
      code: 'roles.manage',
      name: 'Manage roles',
      description: 'Manage role definitions.',
      group: 'Role management',
      assignable: false,
      is_active: false,
    },
  ],
};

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
  custom_roles: [],
};

const adminAccount: User = {
  ...userAccount,
  id: 'admin-uuid',
  user_id: 'HML-ADM-000001',
  role: 'ADMIN',
  first_name: 'Sam',
  last_name: 'Admin',
  full_name: 'Sam Admin',
  email: 'admin@example.com',
  is_staff: true,
};

function apiResponse<T>(data: T) {
  return { data, status: 200 as const, headers: new Headers() };
}

function apiCreated<T>(data: T) {
  return { data, status: 201 as const, headers: new Headers() };
}

describe('SuperAdminDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authAdminsList).mockResolvedValue(apiResponse([]));
    vi.mocked(authAuditList).mockResolvedValue(apiResponse([]));
    vi.mocked(authRoleAssignmentsHistoryList).mockResolvedValue(apiResponse([]));
    vi.mocked(authRolesList).mockResolvedValue(apiResponse(roleCatalog));
    vi.mocked(authSuperAdminsList).mockResolvedValue(apiResponse([]));
    vi.mocked(authUsersList).mockResolvedValue(apiResponse([userAccount]));
    vi.mocked(authUsersRolePartialUpdate).mockResolvedValue(
      apiResponse({ ...userAccount, role: 'ADMIN', is_staff: true }),
    );
    vi.mocked(authRolesPartialUpdate).mockImplementation(async (id, body) => {
      if (id !== customRole.id) {
        throw new Error('Role not found');
      }
      return apiResponse({
        ...customRole,
        ...body,
        id,
        category: 'CUSTOM',
        permissions: body.permissions ?? [...customRole.permissions],
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-01T00:00:00Z',
      });
    });
    vi.mocked(authUsersAccessRolesPartialUpdate).mockResolvedValue(
      apiResponse({ ...userAccount, custom_roles: [customRole] }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads user details and promotes a selected user to Admin through the generated API', async () => {
    const user = userEvent.setup();
    render(<SuperAdminDashboardPage />);

    expect(await screen.findByText('Roles and permissions')).toBeVisible();
    expect(screen.getByText('Normal user')).toBeVisible();
    expect(screen.getByText('Admin')).toBeVisible();
    expect(screen.getByText('Super Admin')).toBeVisible();
    expect(await screen.findByText('Ada Example')).toBeVisible();
    expect(screen.getByText('HML-USR-000001 · ada@example.com')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Make Admin' }));

    expect(authUsersRolePartialUpdate).toHaveBeenCalledWith('user-uuid', { role: 'ADMIN' });
    expect(await screen.findByText('HML-USR-000001 promoted to Admin.')).toBeVisible();
    expect(screen.getByText('Administrators')).toBeVisible();
  });

  it('requires confirmation before promoting a user to Super Admin', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
    render(<SuperAdminDashboardPage />);

    await user.click(await screen.findByRole('button', { name: 'Make Super Admin' }));

    expect(window.confirm).toHaveBeenCalled();
    expect(authUsersRolePartialUpdate).toHaveBeenCalledWith('user-uuid', {
      role: 'SUPER_ADMIN',
    });
  });

  it('creates a custom role using selected assignable permissions', async () => {
    const user = userEvent.setup();
    vi.mocked(authRolesCreate).mockResolvedValue(apiCreated(customRole));
    render(<SuperAdminDashboardPage />);

    await user.type(await screen.findByLabelText('Role name'), 'Support Viewer');
    await user.type(screen.getByLabelText('Description'), 'May view users.');
    await user.click(screen.getByRole('checkbox', { name: /View user accounts/ }));
    await user.click(screen.getByRole('button', { name: 'Add role' }));

    expect(authRolesCreate).toHaveBeenCalledWith({
      name: 'Support Viewer',
      description: 'May view users.',
      category: 'CUSTOM',
      permissions: ['users.view'],
    });
    expect(await screen.findByText('Role "Support Viewer" created.')).toBeVisible();
  });

  it('selects and clears all currently assignable permissions within a group', async () => {
    const user = userEvent.setup();
    render(<SuperAdminDashboardPage />);

    await screen.findByRole('heading', { name: 'Role catalog' });
    const userManagementGroup = screen.getByRole('group', { name: 'User management' });
    const group = within(userManagementGroup);
    await user.click(group.getByRole('button', { name: 'Select all' }));
    expect(group.getByRole('checkbox', { name: /View user accounts/ })).toBeChecked();
    expect(group.getByRole('checkbox', { name: /Manage user status/ })).toBeChecked();

    await user.click(group.getByRole('button', { name: 'Clear' }));
    expect(group.getByRole('checkbox', { name: /View user accounts/ })).not.toBeChecked();
    expect(group.getByRole('checkbox', { name: /Manage user status/ })).not.toBeChecked();
  });

  it('assigns a custom role to a registered user', async () => {
    const user = userEvent.setup();
    render(<SuperAdminDashboardPage />);

    const selector = await screen.findByLabelText('Additional roles');
    await user.selectOptions(selector, 'custom-role-uuid');
    await user.click(screen.getByRole('button', { name: 'Save roles' }));

    expect(authUsersAccessRolesPartialUpdate).toHaveBeenCalledWith('user-uuid', {
      role_ids: ['custom-role-uuid'],
    });
    expect(await screen.findByText('Additional roles updated for HML-USR-000001.')).toBeVisible();
  });

  it('filters role assignment options by account category', async () => {
    vi.mocked(authAdminsList).mockResolvedValue(apiResponse([adminAccount]));
    render(<SuperAdminDashboardPage />);

    const [userSelector, adminSelector] = await screen.findAllByLabelText('Additional roles');
    const userOptionLabels = Array.from((userSelector as HTMLSelectElement).options).map(
      (option) => option.textContent,
    );
    const adminOptionLabels = Array.from((adminSelector as HTMLSelectElement).options).map(
      (option) => option.textContent,
    );
    expect(userOptionLabels).toContain('Buyer');
    expect(userOptionLabels).not.toContain('Property Manager');
    expect(adminOptionLabels).toContain('Property Manager');
    expect(adminOptionLabels).not.toContain('Buyer');
  });

  it('renders audited role assignment history', async () => {
    vi.mocked(authRoleAssignmentsHistoryList).mockResolvedValue(
      apiResponse([
        {
          id: 1,
          user_id: 'HML-ADM-000001',
          role_key: 'property-manager',
          role_name: 'Property Manager',
          action: 'ASSIGNED',
          actor_user_id: 'HML-SAD-000001',
          created_at: '2026-12-01T12:00:00Z',
        },
      ]),
    );
    render(<SuperAdminDashboardPage />);

    const historyEntry = await screen.findByText(/HML-ADM-000001/);
    expect(historyEntry.closest('li')).toHaveTextContent(
      'Property Manager assigned for HML-ADM-000001 by HML-SAD-000001',
    );
  });

  it('edits a custom role and saves activation and permission changes', async () => {
    const user = userEvent.setup();
    render(<SuperAdminDashboardPage />);

    await user.click(await screen.findByRole('button', { name: 'Edit role' }));
    await user.clear(screen.getByLabelText('Description'));
    await user.type(screen.getByLabelText('Description'), 'Read-only account support.');
    await user.click(screen.getByRole('checkbox', { name: 'Active role' }));
    await user.click(screen.getByRole('button', { name: 'Save role' }));

    expect(authRolesPartialUpdate).toHaveBeenCalledWith('custom-role-uuid', {
      name: 'Support Viewer',
      description: 'Read-only account support.',
      permissions: ['users.view'],
      is_active: false,
    });
    expect(await screen.findByText('Role "Support Viewer" updated.')).toBeVisible();
  });

  it('removes an unassigned custom role after confirmation', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
    vi.mocked(authRolesDestroy).mockResolvedValue({
      data: undefined,
      status: 204,
      headers: new Headers(),
    });
    render(<SuperAdminDashboardPage />);

    await user.click(await screen.findByRole('button', { name: 'Remove role' }));

    expect(window.confirm).toHaveBeenCalledWith(
      'Remove the "Support Viewer" role? This cannot be undone.',
    );
    expect(authRolesDestroy).toHaveBeenCalledWith('custom-role-uuid');
    expect(await screen.findByText('Role "Support Viewer" removed.')).toBeVisible();
  });
});
