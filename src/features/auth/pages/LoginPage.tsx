import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { AuthFeedback } from '../components/AuthFeedback';
import { GoogleButton } from '../components/GoogleButton';
import { AuthLink } from '../components/AuthLink';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { IconInput } from '../components/IconInput';
import { loginSchema } from '../schemas/authSchemas';
import type { AccountRole, LoginInput } from '../types/auth';

interface LoginLocationState {
  from?: {
    pathname?: string;
  };
}

function getDashboardPath(role: AccountRole) {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'SUPER_ADMIN':
      return '/super-admin/dashboard';
    default:
      return '/dashboard';
  }
}

function canReturnToPath(role: AccountRole, path: string) {
  const isAdminPath = path === '/admin' || path.startsWith('/admin/');
  const isSuperAdminPath = path === '/super-admin' || path.startsWith('/super-admin/');

  if (role === 'ADMIN') {
    return isAdminPath;
  }
  if (role === 'SUPER_ADMIN') {
    return isSuperAdminPath;
  }
  return !isAdminPath && !isSuperAdminPath;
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
  const googleEnabled = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const authenticatedUser = await login(values);
      const requestedPath = (location.state as LoginLocationState | null)?.from?.pathname;
      const destination =
        requestedPath && canReturnToPath(authenticatedUser.accountRole, requestedPath)
          ? requestedPath
          : getDashboardPath(authenticatedUser.accountRole);
      navigate(destination, { replace: true });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'We could not sign you in. Please try again.',
      );
    }
  });

  return (
    <AuthSplitLayout
      heading={
        <>
          Find, Buy and Own Your{' '}
          <span className='italic text-[#d4a24c]'>Next Home.</span>
        </>
      }
      subtitle='Verified properties, trusted owners and a seamless property experience.'
    >
      <h1 className="font-['Playfair_Display',serif] text-3xl font-bold text-text-primary">
        Welcome Back
      </h1>
      <p className='mt-1 text-sm text-text-muted'>Log in to your HomeLander account.</p>

      <form className='mt-6 grid gap-3.5' noValidate onSubmit={onSubmit}>
        {submitError ? <AuthFeedback kind='error'>{submitError}</AuthFeedback> : null}

        <IconInput
          autoComplete='username'
          error={errors.identifier?.message}
          icon={Mail}
          label='Email, phone number or User ID'
          {...register('identifier')}
        />
        <div className='grid gap-2'>
          <IconInput
            autoComplete='current-password'
            error={errors.password?.message}
            icon={Lock}
            label='Password'
            type='password'
            {...register('password')}
          />
          <Link
            className='justify-self-end text-sm font-semibold text-brand-primary hover:underline'
            to='/forgot-password'
          >
            Forgot password?
          </Link>
        </div>

        <Button className='mt-1 w-full' disabled={isSubmitting} type='submit'>
          {isSubmitting ? 'Logging in...' : 'Log In'}
        </Button>
        {googleEnabled ? (
          <>
            <div className='flex items-center gap-3 text-xs text-text-muted'>
              <span className='h-px flex-1 bg-border' />
              or
              <span className='h-px flex-1 bg-border' />
            </div>
            <GoogleButton
              onClick={() => setSubmitError('Google sign-in is not connected yet.')}
            />
          </>
        ) : null}
        <p className='text-center text-sm text-text-muted'>
          Don&apos;t have an account? <AuthLink to='/signup'>Sign Up</AuthLink>
        </p>
      </form>
    </AuthSplitLayout>
  );
}