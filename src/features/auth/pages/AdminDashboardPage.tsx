import { useCallback, useEffect, useState } from 'react';
import { AuthFeedback } from '../components/AuthFeedback';
import { Card } from '../../../components/ui/Card';
import { authUsersList, authUsersPartialUpdate } from '../../../lib/api/generated/orval/endpoints';
import type { User as ManagedUser } from '../../../lib/api/generated/orval/models';
import { useAuth } from '../context/useAuth';

export function AdminDashboardPage() {
  const { user: account } = useAuth();
  const canManageUsers = account?.permissions.includes('users.manage_status') ?? false;
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setError(null);
    try {
      const response = await authUsersList();
      setUsers(response.data);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not load user accounts.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const setUserActive = async (user: ManagedUser, isActive: boolean) => {
    setError(null);
    try {
      const response = await authUsersPartialUpdate(user.id, { is_active: isActive });
      setUsers((current) => current.map((item) => (item.id === user.id ? response.data : item)));
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Could not update this account.',
      );
    }
  };

  return (
    <section className='grid gap-6'>
      <div>
        <p className='text-sm font-semibold text-brand-primary'>HomeLander administration</p>
        <h1 className='mt-2 text-3xl font-semibold tracking-tight text-text-primary'>
          Admin dashboard
        </h1>
        <p className='mt-2 text-sm leading-6 text-text-muted'>
          Review normal user accounts and their active status. Property and verification management
          will be available when those backend modules are implemented.
        </p>
      </div>
      {error ? <AuthFeedback kind='error'>{error}</AuthFeedback> : null}
      <Card className='p-5 sm:p-7'>
        <div className='flex items-center justify-between gap-4'>
          <h2 className='text-lg font-semibold text-text-primary'>User accounts</h2>
          <button
            className='text-sm font-semibold text-brand-primary hover:underline'
            onClick={() => void loadUsers()}
            type='button'
          >
            Refresh
          </button>
        </div>
        {loading ? (
          <p className='mt-4 text-sm text-text-muted'>Loading accounts…</p>
        ) : users.length ? (
          <ul className='mt-4 divide-y divide-border'>
            {users.map((user) => (
              <li className='flex flex-wrap items-center justify-between gap-4 py-4' key={user.id}>
                <div>
                  <p className='font-semibold text-text-primary'>{user.full_name}</p>
                  <p className='mt-1 text-sm text-text-muted'>
                    {user.user_id} · {user.email}
                  </p>
                  <p className='mt-1 text-xs text-text-muted'>
                    {user.is_active ? 'Active' : 'Suspended'}
                  </p>
                </div>
                {canManageUsers ? (
                  <button
                    className='rounded-control border border-border px-3 py-2 text-sm font-semibold text-text-primary hover:bg-background'
                    onClick={() => void setUserActive(user, !user.is_active)}
                    type='button'
                  >
                    {user.is_active ? 'Suspend' : 'Reactivate'}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className='mt-4 text-sm text-text-muted'>No user accounts to display.</p>
        )}
      </Card>
    </section>
  );
}
