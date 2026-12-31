import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Lock } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { AuthCenterCard } from '../components/AuthCenterCard';
import { AuthFeedback } from '../components/AuthFeedback';
import { IconInput } from '../components/IconInput';
import { resetPasswordSchema } from '../schemas/authSchemas';
import type { PasswordResetInput } from '../types/auth';

export function ResetPasswordPage() {
  const { service } = useAuth();
  const [searchParams] = useSearchParams();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PasswordResetInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      uid: searchParams.get('uid') ?? '',
      token: searchParams.get('token') ?? '',
      password: '',
      confirmPassword: '',
    },
  });
  const tokenError = errors.uid?.message ?? errors.token?.message;

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      await service.resetPassword(values);
      setSubmitSuccess('Your password has been updated. You can now log in.');
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'We could not reset your password. Please try again.',
      );
    }
  });

  return (
    <AuthCenterCard>
      <Link
        className='inline-flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:underline'
        to='/login'
      >
        <ArrowLeft className='size-3.5' />
        Back to Log In
      </Link>

      <div className='mt-4 text-center'>
        <Lock className='mx-auto size-14 text-brand-primary' strokeWidth={1.5} />
        <h1 className="mt-4 font-['Playfair_Display',serif] text-3xl font-bold text-text-primary">
          Reset Your Password
        </h1>
        <p className='mt-2 text-sm leading-6 text-text-muted'>
          Create a new password for your account.
        </p>
      </div>

      <form
        className='mt-6 grid grid-cols-[minmax(0,1fr)] gap-4'
        noValidate
        onSubmit={onSubmit}
      >
        {submitError ? <AuthFeedback kind='error'>{submitError}</AuthFeedback> : null}
        {submitSuccess ? <AuthFeedback kind='success'>{submitSuccess}</AuthFeedback> : null}
        <input type='hidden' {...register('uid')} />
        <input type='hidden' {...register('token')} />
        {tokenError ? <AuthFeedback kind='error'>{tokenError}</AuthFeedback> : null}
        <IconInput
          autoComplete='new-password'
          error={errors.password?.message}
          icon={Lock}
          label='New password'
          type='password'
          {...register('password')}
        />
        <IconInput
          autoComplete='new-password'
          error={errors.confirmPassword?.message}
          icon={Lock}
          label='Confirm new password'
          type='password'
          {...register('confirmPassword')}
        />
        <Button className='w-full' disabled={isSubmitting} type='submit'>
          {isSubmitting ? 'Updating...' : 'Reset Password'}
        </Button>
        {submitSuccess ? (
          <Link
            className='text-center text-sm font-semibold text-brand-primary hover:underline'
            to='/login'
          >
            Continue to Log In
          </Link>
        ) : null}
      </form>
    </AuthCenterCard>
  );
}