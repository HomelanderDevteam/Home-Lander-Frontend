import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useAuth } from '../context/useAuth';
import { AuthFeedback } from '../components/AuthFeedback';
import { AuthLink } from '../components/AuthLink';
import { AuthPageCard } from '../components/AuthPageCard';
import { PasswordField } from '../components/PasswordField';
import { loginSchema } from '../schemas/authSchemas';
import type { AuthUser, LoginInput } from '../types/auth';

interface LoginLocationState {
  from?: {
    pathname?: string;
  };
}

function hasUserManagementPermission(user: AuthUser) {
  return user.permissions.some((permission) =>
    ['users.view', 'users.manage_status'].includes(permission),
  );
}

function getDashboardPath(user: AuthUser) {
  switch (user.accountRole) {
    case 'ADMIN':
      return hasUserManagementPermission(user) ? '/admin/dashboard' : '/dashboard';
    case 'SUPER_ADMIN':
      return '/super-admin/dashboard';
    default:
      return '/dashboard';
  }
}

function canReturnToPath(user: AuthUser, path: string) {
  const isAdminPath = path === '/admin' || path.startsWith('/admin/');
  const isSuperAdminPath = path === '/super-admin' || path.startsWith('/super-admin/');

  if (user.accountRole === 'SUPER_ADMIN') {
    return isSuperAdminPath;
  }
  if (isSuperAdminPath) {
    return false;
  }
  if (isAdminPath) {
    return user.accountRole === 'ADMIN' && hasUserManagementPermission(user);
  }
  return true;
}

export function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const authenticatedUser = await login(values);
      const requestedPath = (location.state as LoginLocationState | null)?.from?.pathname;
      const destination =
        requestedPath && canReturnToPath(authenticatedUser, requestedPath)
          ? requestedPath
          : getDashboardPath(authenticatedUser);
      navigate(destination, { replace: true });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'We could not sign you in. Please try again.',
      );
    }
  });

  const accountLabel = 'HomeLander account';

  return (
    <AuthPageCard
      eyebrow={accountLabel}
      description={`Sign in to continue to your ${accountLabel.toLowerCase()}.`}
      title='Welcome back'
      footer={
        <p className='text-sm text-text-muted'>
          New to HomeLander? <AuthLink to='/signup'>Create an account</AuthLink>
          <span className='mt-3 block'>Admin and Super Admin accounts sign in here too.</span>
        </p>
      }
    >
      <form className='grid gap-4' noValidate onSubmit={onSubmit}>
        {submitError ? <AuthFeedback kind='error'>{submitError}</AuthFeedback> : null}
        <Input
          autoComplete='username'
          error={errors.identifier?.message}
          label='Email, phone number, or User ID'
          placeholder='you@example.com or HML account ID'
          {...register('identifier')}
        />
        <div className='grid gap-2'>
          <PasswordField
            autoComplete='current-password'
            error={errors.password?.message}
            label='Password'
            {...register('password')}
          />
          <Link
            className='justify-self-end text-sm font-medium text-brand-primary hover:underline'
            to='/forgot-password'
          >
            Forgot password?
          </Link>
        </div>
        <Button className='mt-1 w-full' disabled={isSubmitting} type='submit'>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthPageCard>
  );
}
