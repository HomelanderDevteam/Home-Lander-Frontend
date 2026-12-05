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
  authSuperAdminsList,
  authUsersList,
  authUsersRolePartialUpdate,
} from '../../../lib/api/generated/orval/endpoints';
import type {
  SecurityAuditEvent,
  User as AdminAccount,
} from '../../../lib/api/generated/orval/models';

export function SuperAdminDashboardPage() {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [superAdmins, setSuperAdmins] = useState<AdminAccount[]>([]);
  const [users, setUsers] = useState<AdminAccount[]>([]);
  const [events, setEvents] = useState<SecurityAuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [promotingUserId, setPromotingUserId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [adminResponse, auditResponse, superAdminResponse, userResponse] = await Promise.all([
        authAdminsList(),
        authAuditList(),
        authSuperAdminsList(),
        authUsersList(),
      ]);
      setAdmins(adminResponse.data);
      setEvents(auditResponse.data);
      setSuperAdmins(superAdminResponse.data);
      setUsers(userResponse.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not load administration data.');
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
      setError(requestError instanceof Error ? requestError.message : 'Could not create the admin account.');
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
      setError(requestError instanceof Error ? requestError.message : 'Could not deactivate this admin.');
    }
  };

  const promoteUser = async (user: AdminAccount, role: 'ADMIN' | 'SUPER_ADMIN') => {
    if (
      role === 'SUPER_ADMIN' &&
      !window.confirm(`Promote ${user.full_name} to Super Admin? This grants full administrative access.`)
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
      setError(requestError instanceof Error ? requestError.message : 'Could not change this account role.');
    } finally {
      setPromotingUserId(null);
    }
  };

  return (
    <section className='grid gap-6'>
      <div>
        <p className='text-sm font-semibold text-brand-primary'>Highest-level administration</p>
        <h1 className='mt-2 text-3xl font-semibold tracking-tight text-text-primary'>
          Super Admin dashboard
        </h1>
        <p className='mt-2 text-sm leading-6 text-text-muted'>
          Create and deactivate administrator accounts, and review security-sensitive account events.
        </p>
      </div>
      {error ? <AuthFeedback kind='error'>{error}</AuthFeedback> : null}
      {success ? <AuthFeedback kind='success'>{success}</AuthFeedback> : null}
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
