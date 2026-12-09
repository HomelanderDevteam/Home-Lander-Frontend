import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { AuthFeedback } from '../components/AuthFeedback';
import { PasswordField } from '../components/PasswordField';
import {
  authAdminsCreate,
  authAdminsDestroy,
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
  PermissionsEnum,
  RoleCatalogResponse,
  RoleAssignmentHistory,
  RoleDefinition,
  SecurityAuditEvent,
  User as AdminAccount,
} from '../../../lib/api/generated/orval/models';

export function SuperAdminDashboardPage() {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [superAdmins, setSuperAdmins] = useState<AdminAccount[]>([]);
  const [users, setUsers] = useState<AdminAccount[]>([]);
  const [events, setEvents] = useState<SecurityAuditEvent[]>([]);
  const [roleCatalog, setRoleCatalog] = useState<RoleCatalogResponse | null>(null);
  const [roleAssignments, setRoleAssignments] = useState<Record<string, string[]>>({});
  const [roleSearch, setRoleSearch] = useState('');
  const [roleCategoryFilter, setRoleCategoryFilter] = useState('ALL');
  const [roleStatusFilter, setRoleStatusFilter] = useState('ALL');
  const [editingRole, setEditingRole] = useState<RoleDefinition | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [assignmentHistory, setAssignmentHistory] = useState<RoleAssignmentHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [promotingUserId, setPromotingUserId] = useState<string | null>(null);
  const [isCreatingRole, setIsCreatingRole] = useState(false);
  const [savingRoleUserId, setSavingRoleUserId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [
        adminResponse,
        auditResponse,
        roleResponse,
        superAdminResponse,
        userResponse,
        historyResponse,
      ] = await Promise.all([
        authAdminsList(),
        authAuditList(),
        authRolesList(),
        authSuperAdminsList(),
        authUsersList(),
        authRoleAssignmentsHistoryList(),
      ]);
      setAdmins(adminResponse.data);
      setEvents(auditResponse.data);
      setRoleCatalog(roleResponse.data);
      setSuperAdmins(superAdminResponse.data);
      setUsers(userResponse.data);
      setAssignmentHistory(historyResponse.data);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not load administration data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const createAdmin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const password = String(form.get('password') ?? '');
    const passwordConfirm = String(form.get('passwordConfirm') ?? '');
    if (password !== passwordConfirm) {
      setError('Passwords do not match.');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await authAdminsCreate({
        first_name: String(form.get('firstName') ?? ''),
        last_name: String(form.get('lastName') ?? ''),
        email: String(form.get('email') ?? ''),
        phone_number: String(form.get('phoneNumber') ?? ''),
        password,
      });
      setAdmins((current) => [...current, response.data]);
      setSuccess(`Admin account ${response.data.user_id} created.`);
      formElement.reset();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not create the admin account.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const deactivateAdmin = async (admin: AdminAccount) => {
    setError(null);
    try {
      await authAdminsDestroy(admin.id);
      setAdmins((current) =>
        current.map((item) => (item.id === admin.id ? { ...item, is_active: false } : item)),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not deactivate this admin.',
      );
    }
  };

  const promoteUser = async (user: AdminAccount, role: 'ADMIN' | 'SUPER_ADMIN') => {
    if (
      role === 'SUPER_ADMIN' &&
      !window.confirm(
        `Promote ${user.full_name} to Super Admin? This grants full administrative access.`,
      )
    ) {
      return;
    }

    setError(null);
    setSuccess(null);
    setPromotingUserId(user.id);
    try {
      const response = await authUsersRolePartialUpdate(user.id, { role });
      setUsers((current) => current.filter((item) => item.id !== user.id));
      if (role === 'ADMIN') {
        setAdmins((current) => [...current, response.data]);
      } else {
        setSuperAdmins((current) => [...current, response.data]);
      }
      setSuccess(`${user.user_id} promoted to ${role === 'ADMIN' ? 'Admin' : 'Super Admin'}.`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not change this account role.',
      );
    } finally {
      setPromotingUserId(null);
    }
  };

  const createCustomRole = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!roleCatalog) {
      return;
    }

    setError(null);
    setSuccess(null);
    setIsCreatingRole(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const assignablePermissions = new Set(
      roleCatalog.available_permissions
        .filter((permission) => permission.assignable)
        .map((permission) => permission.code),
    );
    const permissions = form
      .getAll('permissions')
      .filter(
        (value): value is PermissionsEnum =>
          typeof value === 'string' && assignablePermissions.has(value),
      );
    const categoryValue = form.get('category');
    const category =
      categoryValue === 'MARKETPLACE' || categoryValue === 'OPERATIONAL' ? categoryValue : 'CUSTOM';

    try {
      const response = await authRolesCreate({
        name: String(form.get('roleName') ?? ''),
        description: String(form.get('roleDescription') ?? ''),
        category,
        permissions,
      });
      const createdRole: RoleDefinition = {
        id: response.data.id,
        key: response.data.key,
        name: response.data.name,
        description: response.data.description,
        category: response.data.category,
        permissions: [...response.data.permissions],
        is_system: false,
        is_active: response.data.is_active,
        assigned_user_count: response.data.assigned_user_count,
      };
      setRoleCatalog((current) =>
        current
          ? {
              ...current,
              roles: [...current.roles, createdRole].sort((left, right) =>
                left.name.localeCompare(right.name),
              ),
            }
          : current,
      );
      setSuccess(`Role "${response.data.name}" created.`);
      formElement.reset();
      setSelectedPermissions([]);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not create this role.',
      );
    } finally {
      setIsCreatingRole(false);
    }
  };

  const updateCustomRole = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingRole?.id || !roleCatalog) {
      return;
    }

    setError(null);
    setSuccess(null);
    setIsCreatingRole(true);
    const form = new FormData(event.currentTarget);
    const assignablePermissions = new Set(
      roleCatalog.available_permissions
        .filter((permission) => permission.assignable)
        .map((permission) => permission.code),
    );
    const permissions = form
      .getAll('permissions')
      .filter(
        (value): value is PermissionsEnum =>
          typeof value === 'string' && assignablePermissions.has(value),
      );

    try {
      const response = await authRolesPartialUpdate(editingRole.id, {
        name: String(form.get('roleName') ?? ''),
        description: String(form.get('roleDescription') ?? ''),
        permissions,
        is_active: form.get('isActive') === 'on',
      });
      setRoleCatalog((current) =>
        current
          ? {
              ...current,
              roles: current.roles.map((role) => {
                if (role.id !== response.data.id) {
                  return role;
                }
                return {
                  ...role,
                  name: response.data.name,
                  description: response.data.description,
                  permissions: [...response.data.permissions],
                  is_active: response.data.is_active,
                };
              }),
            }
          : current,
      );
      setSuccess(`Role "${response.data.name}" updated.`);
      setEditingRole(null);
      setSelectedPermissions([]);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not update this role.',
      );
    } finally {
      setIsCreatingRole(false);
    }
  };

  const toggleRoleActive = async (role: RoleDefinition) => {
    if (!role.id) {
      return;
    }
    if (
      role.is_active &&
      role.assigned_user_count > 0 &&
      !window.confirm(
        `Deactivate "${role.name}"? This will remove its permissions from assigned accounts.`,
      )
    ) {
      return;
    }
    setError(null);
    setSuccess(null);
    try {
      const response = await authRolesPartialUpdate(role.id, { is_active: !role.is_active });
      setRoleCatalog((current) =>
        current
          ? {
              ...current,
              roles: current.roles.map((item) =>
                item.id === role.id ? { ...item, is_active: response.data.is_active } : item,
              ),
            }
          : current,
      );
      setSuccess(`Role "${role.name}" ${response.data.is_active ? 'activated' : 'deactivated'}.`);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not update this role.',
      );
    }
  };

  const deleteCustomRole = async (roleId: string, roleName: string) => {
    if (!window.confirm(`Remove the "${roleName}" role? This cannot be undone.`)) {
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      await authRolesDestroy(roleId);
      setRoleCatalog((current) =>
        current
          ? { ...current, roles: current.roles.filter((role) => role.id !== roleId) }
          : current,
      );
      setSuccess(`Role "${roleName}" removed.`);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not remove this role.',
      );
    }
  };

  const saveCustomRoles = async (account: AdminAccount) => {
    const currentRoleIds = account.custom_roles.map((role) => role.id);
    const activeRoleIds = new Set(
      roleCatalog?.roles
        .filter(
          (role): role is RoleDefinition & { id: string } =>
            role.is_active && typeof role.id === 'string',
        )
        .map((role) => role.id) ?? [],
    );
    const roleIds = (roleAssignments[account.id] ?? currentRoleIds).filter((roleId) =>
      activeRoleIds.has(roleId),
    );
    const revokedRoles = account.custom_roles.filter((role) => !roleIds.includes(role.id));
    if (
      revokedRoles.length > 0 &&
      !window.confirm(
        `Revoke ${revokedRoles.map((role) => role.name).join(', ')} from ${account.user_id}?`,
      )
    ) {
      return;
    }
    setError(null);
    setSuccess(null);
    setSavingRoleUserId(account.id);
    try {
      await authUsersAccessRolesPartialUpdate(account.id, { role_ids: roleIds });
      setRoleAssignments((current) => {
        const next = { ...current };
        delete next[account.id];
        return next;
      });
      setSuccess(`Additional roles updated for ${account.user_id}.`);
      await loadData();
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not update account roles.',
      );
    } finally {
      setSavingRoleUserId(null);
    }
  };

  const renderCustomRoleAssignment = (account: AdminAccount) => {
    const category = account.role === 'USER' ? 'MARKETPLACE' : 'OPERATIONAL';
    const assignedIds = new Set(account.custom_roles.map((role) => role.id));
    const assignableRoles =
      roleCatalog?.roles.filter(
        (role) =>
          typeof role.id === 'string' &&
          (role.category === 'CUSTOM' || role.category === category) &&
          (role.is_active || assignedIds.has(role.id)),
      ) ?? [];
    if (!assignableRoles.length) {
      return (
        <p className='mt-3 text-xs text-text-muted'>
          No compatible roles are available for this account.
        </p>
      );
    }

    const selectedRoleIds =
      roleAssignments[account.id] ?? account.custom_roles.map((role) => role.id);
    return (
      <div className='mt-3 flex flex-wrap items-end gap-3'>
        <div className='grid gap-1'>
          <label
            className='text-xs font-medium text-text-muted'
            htmlFor={`custom-role-${account.id}`}
          >
            Additional roles
          </label>
          <span className='text-xs text-text-muted'>Select multiple with Ctrl or Command.</span>
          <select
            className='min-w-52 rounded-control border border-border bg-surface px-3 py-2 text-sm text-text-primary'
            id={`custom-role-${account.id}`}
            multiple
            onChange={(event) => {
              const selectedIds = Array.from(
                event.currentTarget.selectedOptions,
                (option) => option.value,
              );
              setRoleAssignments((current) => ({
                ...current,
                [account.id]: selectedIds,
              }));
            }}
            value={selectedRoleIds}
          >
            {assignableRoles.map((role) => (
              <option key={role.id} value={role.id ?? ''}>
                {role.name}
                {role.is_active ? '' : ' (Inactive)'}
              </option>
            ))}
          </select>
        </div>
        <Button
          disabled={savingRoleUserId === account.id}
          onClick={() => void saveCustomRoles(account)}
          type='button'
        >
          {savingRoleUserId === account.id ? 'Saving…' : 'Save roles'}
        </Button>
      </div>
    );
  };

  const filteredRoles =
    roleCatalog?.roles.filter((role) => {
      const query = roleSearch.trim().toLowerCase();
      return (
        (!query ||
          role.name.toLowerCase().includes(query) ||
          role.key.toLowerCase().includes(query) ||
          role.category.toLowerCase().includes(query)) &&
        (roleCategoryFilter === 'ALL' || role.category === roleCategoryFilter) &&
        (roleStatusFilter === 'ALL' ||
          (roleStatusFilter === 'ACTIVE' ? role.is_active : !role.is_active))
      );
    }) ?? [];
  const permissionGroups = roleCatalog
    ? [...new Set(roleCatalog.available_permissions.map((permission) => permission.group))].map(
        (group) => ({
          group,
          permissions: roleCatalog.available_permissions.filter(
            (permission) => permission.group === group,
          ),
        }),
      )
    : [];
  const setPermissionGroupSelection = (codes: string[], selected: boolean) => {
    setSelectedPermissions((current) =>
      selected
        ? [...new Set([...current, ...codes])]
        : current.filter((code) => !codes.includes(code)),
    );
  };
  const assignedAccountsCount = new Set(
    [...users, ...admins]
      .filter((account) => account.custom_roles.length > 0)
      .map((account) => account.id),
  ).size;

  return (
    <section className='grid gap-6'>
      <div>
        <p className='text-sm font-semibold text-brand-primary'>Highest-level administration</p>
        <h1 className='mt-2 text-3xl font-semibold tracking-tight text-text-primary'>
          Super Admin dashboard
        </h1>
        <p className='mt-2 text-sm leading-6 text-text-muted'>
          Create and deactivate administrator accounts, and review security-sensitive account
          events.
        </p>
      </div>
      {error ? <AuthFeedback kind='error'>{error}</AuthFeedback> : null}
      {success ? <AuthFeedback kind='success'>{success}</AuthFeedback> : null}
      <Card className='p-5 sm:p-7'>
        <h2 className='text-lg font-semibold text-text-primary'>Roles and permissions</h2>
        <p className='mt-1 text-sm text-text-muted'>
          System roles are protected. Custom roles can only receive permissions that are enforced by
          the currently available backend APIs.
        </p>
        {roleCatalog ? (
          <>
            <div className='mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5'>
              {[
                ['Total roles', roleCatalog.roles.length],
                ['System roles', roleCatalog.roles.filter((role) => role.is_system).length],
                ['Custom roles', roleCatalog.roles.filter((role) => !role.is_system).length],
                ['Active roles', roleCatalog.roles.filter((role) => role.is_active).length],
                ['Accounts with extra roles', assignedAccountsCount],
              ].map(([label, count]) => (
                <div className='rounded-control border border-border p-3' key={label}>
                  <p className='text-xs text-text-muted'>{label}</p>
                  <p className='mt-1 text-xl font-semibold text-text-primary'>{count}</p>
                </div>
              ))}
            </div>
            <div className='mt-5 grid gap-4 lg:grid-cols-2'>
              <div>
                <h3 className='font-semibold text-text-primary'>Role catalog</h3>
                <label className='mt-3 block'>
                  <span className='sr-only'>Search roles</span>
                  <input
                    className='w-full rounded-control border border-border bg-surface px-3 py-2 text-sm text-text-primary'
                    onChange={(event) => setRoleSearch(event.currentTarget.value)}
                    placeholder='Search by name, code, or category'
                    value={roleSearch}
                  />
                </label>
                <div className='mt-2 flex flex-wrap gap-2'>
                  <label className='grid gap-1 text-xs text-text-muted'>
                    Category
                    <select
                      aria-label='Filter roles by category'
                      className='rounded-control border border-border bg-surface px-2 py-1 text-sm text-text-primary'
                      onChange={(event) => setRoleCategoryFilter(event.currentTarget.value)}
                      value={roleCategoryFilter}
                    >
                      <option value='ALL'>All categories</option>
                      <option value='ACCOUNT'>Account</option>
                      <option value='MARKETPLACE'>Marketplace</option>
                      <option value='OPERATIONAL'>Operational</option>
                      <option value='CUSTOM'>Custom</option>
                    </select>
                  </label>
                  <label className='grid gap-1 text-xs text-text-muted'>
                    Status
                    <select
                      aria-label='Filter roles by status'
                      className='rounded-control border border-border bg-surface px-2 py-1 text-sm text-text-primary'
                      onChange={(event) => setRoleStatusFilter(event.currentTarget.value)}
                      value={roleStatusFilter}
                    >
                      <option value='ALL'>All statuses</option>
                      <option value='ACTIVE'>Active</option>
                      <option value='INACTIVE'>Inactive</option>
                    </select>
                  </label>
                </div>
                <ul className='mt-3 divide-y divide-border'>
                  {filteredRoles.map((role) => (
                    <li className='py-3' key={role.key}>
                      <div className='flex flex-wrap items-start justify-between gap-3'>
                        <div>
                          <p className='font-semibold text-text-primary'>
                            {role.name}{' '}
                            <span className='text-xs font-normal text-text-muted'>
                              {role.is_system ? 'System' : 'Custom'} · {role.category} · {role.key}
                            </span>
                          </p>
                          <p className='mt-1 text-sm text-text-muted'>{role.description}</p>
                          <p className='mt-1 text-xs text-text-muted'>
                            {role.is_active ? 'Active' : 'Inactive'} · {role.permissions.length}{' '}
                            permission(s) ·{' '}
                            {role.permissions.length
                              ? role.permissions
                                  .map(
                                    (code) =>
                                      roleCatalog.available_permissions.find(
                                        (permission) => permission.code === code,
                                      )?.name ?? code,
                                  )
                                  .join(', ')
                              : 'None'}
                          </p>
                          <p className='mt-1 text-xs text-text-muted'>
                            Assigned to {role.assigned_user_count} account(s)
                          </p>
                          {role.created_at ? (
                            <p className='mt-1 text-xs text-text-muted'>
                              Created {new Date(role.created_at).toLocaleDateString()}
                              {role.created_by_user_id ? ` by ${role.created_by_user_id}` : ''}
                              {role.updated_by_user_id
                                ? ` · Last updated by ${role.updated_by_user_id}`
                                : ''}
                            </p>
                          ) : null}
                        </div>
                        {!role.is_system && role.id ? (
                          <div className='flex flex-wrap gap-2'>
                            <Button
                              onClick={() => {
                                setEditingRole(role);
                                setSelectedPermissions(role.permissions);
                              }}
                              type='button'
                            >
                              Edit role
                            </Button>
                            <Button onClick={() => void toggleRoleActive(role)} type='button'>
                              {role.is_active ? 'Deactivate' : 'Activate'}
                            </Button>
                            <Button
                              disabled={role.assigned_user_count > 0}
                              onClick={() => {
                                if (role.id) {
                                  void deleteCustomRole(role.id, role.name);
                                }
                              }}
                              type='button'
                            >
                              Remove role
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </li>
                  ))}
                  {!filteredRoles.length ? (
                    <li className='py-4 text-sm text-text-muted'>No roles match this search.</li>
                  ) : null}
                </ul>
              </div>
              {editingRole ? (
                <form
                  className='grid content-start gap-3'
                  key={editingRole.id}
                  onSubmit={updateCustomRole}
                >
                  <h3 className='font-semibold text-text-primary'>Edit {editingRole.name}</h3>
                  <Input
                    defaultValue={editingRole.name}
                    label='Role name'
                    name='roleName'
                    required
                  />
                  <Input
                    defaultValue={editingRole.description}
                    label='Description'
                    name='roleDescription'
                  />
                  <label className='flex items-center gap-2 text-sm text-text-primary'>
                    <input defaultChecked={editingRole.is_active} name='isActive' type='checkbox' />
                    Active role
                  </label>
                  {permissionGroups.map(({ group, permissions }) => (
                    <fieldset className='grid gap-2' key={group}>
                      <legend className='text-sm font-medium text-text-primary'>{group}</legend>
                      <div className='flex gap-2'>
                        <Button
                          onClick={() =>
                            setPermissionGroupSelection(
                              permissions
                                .filter(
                                  (permission) => permission.assignable && permission.is_active,
                                )
                                .map((permission) => permission.code),
                              true,
                            )
                          }
                          type='button'
                        >
                          Select all
                        </Button>
                        <Button
                          onClick={() =>
                            setPermissionGroupSelection(
                              permissions
                                .filter(
                                  (permission) => permission.assignable && permission.is_active,
                                )
                                .map((permission) => permission.code),
                              false,
                            )
                          }
                          type='button'
                        >
                          Clear
                        </Button>
                      </div>
                      {permissions.map((permission) => (
                        <label
                          className='flex items-start gap-2 text-sm text-text-muted'
                          key={permission.code}
                        >
                          <input
                            className='mt-1'
                            checked={selectedPermissions.includes(permission.code)}
                            disabled={!permission.assignable || !permission.is_active}
                            name='permissions'
                            onChange={(event) => {
                              const checked = event.currentTarget.checked;
                              setSelectedPermissions((current) =>
                                checked
                                  ? [...new Set([...current, permission.code])]
                                  : current.filter((code) => code !== permission.code),
                              );
                            }}
                            type='checkbox'
                            value={permission.code}
                          />
                          <span>
                            <span className='font-medium text-text-primary'>{permission.name}</span>
                            <span className='block text-xs'>
                              {permission.description}
                              {!permission.assignable || !permission.is_active
                                ? ' Not available until a matching backend API is implemented.'
                                : ''}
                            </span>
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  ))}
                  <div className='flex gap-2'>
                    <Button disabled={isCreatingRole} type='submit'>
                      {isCreatingRole ? 'Saving…' : 'Save role'}
                    </Button>
                    <Button
                      onClick={() => {
                        setEditingRole(null);
                        setSelectedPermissions([]);
                      }}
                      type='button'
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <form className='grid content-start gap-3' onSubmit={createCustomRole}>
                  <h3 className='font-semibold text-text-primary'>Add a custom role</h3>
                  <Input label='Role name' name='roleName' required />
                  <Input label='Description' name='roleDescription' />
                  <label className='grid gap-1 text-sm text-text-primary'>
                    Role category
                    <select
                      className='rounded-control border border-border bg-surface px-3 py-2'
                      defaultValue='CUSTOM'
                      name='category'
                    >
                      <option value='CUSTOM'>Custom account access</option>
                      <option value='MARKETPLACE'>Marketplace</option>
                      <option value='OPERATIONAL'>Operational</option>
                    </select>
                  </label>
                  {permissionGroups.map(({ group, permissions }) => (
                    <fieldset className='grid gap-2' key={group}>
                      <legend className='text-sm font-medium text-text-primary'>{group}</legend>
                      <div className='flex gap-2'>
                        <Button
                          onClick={() =>
                            setPermissionGroupSelection(
                              permissions
                                .filter(
                                  (permission) => permission.assignable && permission.is_active,
                                )
                                .map((permission) => permission.code),
                              true,
                            )
                          }
                          type='button'
                        >
                          Select all
                        </Button>
                        <Button
                          onClick={() =>
                            setPermissionGroupSelection(
                              permissions
                                .filter(
                                  (permission) => permission.assignable && permission.is_active,
                                )
                                .map((permission) => permission.code),
                              false,
                            )
                          }
                          type='button'
                        >
                          Clear
                        </Button>
                      </div>
                      {permissions.map((permission) => (
                        <label
                          className='flex items-start gap-2 text-sm text-text-muted'
                          key={permission.code}
                        >
                          <input
                            className='mt-1'
                            checked={selectedPermissions.includes(permission.code)}
                            disabled={!permission.assignable || !permission.is_active}
                            name='permissions'
                            onChange={(event) => {
                              const checked = event.currentTarget.checked;
                              setSelectedPermissions((current) =>
                                checked
                                  ? [...new Set([...current, permission.code])]
                                  : current.filter((code) => code !== permission.code),
                              );
                            }}
                            type='checkbox'
                            value={permission.code}
                          />
                          <span>
                            <span className='font-medium text-text-primary'>{permission.name}</span>
                            <span className='block text-xs'>
                              {permission.description}
                              {!permission.assignable || !permission.is_active
                                ? ' Not available until a matching backend API is implemented.'
                                : ''}
                            </span>
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  ))}
                  <Button disabled={isCreatingRole} type='submit'>
                    {isCreatingRole ? 'Creating…' : 'Add role'}
                  </Button>
                </form>
              )}
            </div>
            <p className='mt-4 text-sm text-text-muted'>
              Marketplace roles can be assigned only to normal user accounts; operational roles can
              be assigned only to Admin accounts. Permissions for future marketplace APIs are listed
              but disabled until those APIs enforce them.
            </p>
          </>
        ) : (
          <p className='mt-4 text-sm text-text-muted'>Loading role catalog…</p>
        )}
      </Card>
      <Card className='p-5 sm:p-7'>
        <h2 className='text-lg font-semibold text-text-primary'>Role assignment history</h2>
        {assignmentHistory.length ? (
          <ul className='mt-3 divide-y divide-border'>
            {assignmentHistory.map((entry) => (
              <li className='py-3 text-sm text-text-muted' key={entry.id}>
                <span className='font-medium text-text-primary'>{entry.role_name}</span>{' '}
                {entry.action.toLowerCase()} for {entry.user_id}
                {entry.actor_user_id ? ` by ${entry.actor_user_id}` : ''}
                {' · '}
                {new Date(entry.created_at).toLocaleString()}
              </li>
            ))}
          </ul>
        ) : (
          <p className='mt-3 text-sm text-text-muted'>No role assignments have been recorded.</p>
        )}
      </Card>
      <Card className='p-5 sm:p-7'>
        <div className='flex items-center justify-between gap-4'>
          <div>
            <h2 className='text-lg font-semibold text-text-primary'>Registered users</h2>
            <p className='mt-1 text-sm text-text-muted'>
              Review account details and promote users to an administrative role.
            </p>
          </div>
          <button
            className='text-sm font-semibold text-brand-primary hover:underline'
            onClick={() => void loadData()}
            type='button'
          >
            Refresh
          </button>
        </div>
        {loading ? (
          <p className='mt-4 text-sm text-text-muted'>Loading users…</p>
        ) : users.length ? (
          <ul className='mt-4 divide-y divide-border'>
            {users.map((user) => {
              const isPromoting = promotingUserId === user.id;
              return (
                <li
                  className='flex flex-wrap items-center justify-between gap-4 py-4'
                  key={user.id}
                >
                  <div>
                    <p className='font-semibold text-text-primary'>{user.full_name}</p>
                    <p className='mt-1 text-sm text-text-muted'>
                      {user.user_id} · {user.email}
                    </p>
                    <p className='mt-1 text-xs text-text-muted'>
                      {user.phone_number || 'No phone number'} ·{' '}
                      {user.email_verified ? 'Email verified' : 'Email not verified'} ·{' '}
                      {user.is_active ? 'Active' : 'Inactive'} · Joined{' '}
                      {new Date(user.date_joined).toLocaleDateString()}
                    </p>
                    {renderCustomRoleAssignment(user)}
                  </div>
                  <div className='flex flex-wrap gap-2'>
                    <button
                      className='rounded-control border border-border px-3 py-2 text-sm font-semibold text-text-primary hover:bg-background disabled:opacity-50'
                      disabled={isPromoting}
                      onClick={() => void promoteUser(user, 'ADMIN')}
                      type='button'
                    >
                      {isPromoting ? 'Updating…' : 'Make Admin'}
                    </button>
                    <button
                      className='rounded-control border border-brand-primary px-3 py-2 text-sm font-semibold text-brand-primary hover:bg-background disabled:opacity-50'
                      disabled={isPromoting}
                      onClick={() => void promoteUser(user, 'SUPER_ADMIN')}
                      type='button'
                    >
                      {isPromoting ? 'Updating…' : 'Make Super Admin'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className='mt-4 text-sm text-text-muted'>No normal user accounts to display.</p>
        )}
      </Card>
      <Card className='p-5 sm:p-7'>
        <h2 className='text-lg font-semibold text-text-primary'>Create an admin</h2>
        <form className='mt-4 grid gap-4 sm:grid-cols-2' onSubmit={createAdmin}>
          <Input autoComplete='given-name' label='First name' name='firstName' required />
          <Input autoComplete='family-name' label='Last name' name='lastName' required />
          <Input autoComplete='email' label='Email address' name='email' required type='email' />
          <Input autoComplete='tel' label='Phone number (optional)' name='phoneNumber' type='tel' />
          <PasswordField
            autoComplete='new-password'
            label='Temporary password'
            minLength={8}
            name='password'
            required
          />
          <PasswordField
            autoComplete='new-password'
            label='Confirm password'
            minLength={8}
            name='passwordConfirm'
            required
          />
          <Button className='sm:col-span-2' disabled={isSubmitting} type='submit'>
            {isSubmitting ? 'Creating…' : 'Create admin account'}
          </Button>
        </form>
      </Card>
      <Card className='p-5 sm:p-7'>
        <h2 className='text-lg font-semibold text-text-primary'>Administrators</h2>
        {loading ? (
          <p className='mt-4 text-sm text-text-muted'>Loading…</p>
        ) : (
          <ul className='mt-4 divide-y divide-border'>
            {admins.map((admin) => (
              <li className='flex flex-wrap items-center justify-between gap-4 py-4' key={admin.id}>
                <div>
                  <p className='font-semibold text-text-primary'>{admin.full_name}</p>
                  <p className='mt-1 text-sm text-text-muted'>
                    {admin.user_id} · {admin.email} · {admin.is_active ? 'Active' : 'Suspended'}
                  </p>
                  {renderCustomRoleAssignment(admin)}
                </div>
                {admin.is_active ? (
                  <button
                    className='rounded-control border border-border px-3 py-2 text-sm font-semibold text-text-primary hover:bg-background'
                    onClick={() => void deactivateAdmin(admin)}
                    type='button'
                  >
                    Deactivate
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className='p-5 sm:p-7'>
        <h2 className='text-lg font-semibold text-text-primary'>Super Admins</h2>
        {loading ? (
          <p className='mt-4 text-sm text-text-muted'>Loading…</p>
        ) : superAdmins.length ? (
          <ul className='mt-4 divide-y divide-border'>
            {superAdmins.map((admin) => (
              <li className='py-4' key={admin.id}>
                <p className='font-semibold text-text-primary'>{admin.full_name}</p>
                <p className='mt-1 text-sm text-text-muted'>
                  {admin.user_id} · {admin.email} · {admin.is_active ? 'Active' : 'Inactive'}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className='mt-4 text-sm text-text-muted'>No Super Admin accounts to display.</p>
        )}
      </Card>
      <Card className='p-5 sm:p-7'>
        <h2 className='text-lg font-semibold text-text-primary'>Recent security events</h2>
        <ul className='mt-4 divide-y divide-border'>
          {events.map((item) => (
            <li className='py-3 text-sm text-text-muted' key={item.id}>
              {item.action} · {item.target_user_id || 'system'} ·{' '}
              {new Date(item.created_at).toLocaleString()}
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
