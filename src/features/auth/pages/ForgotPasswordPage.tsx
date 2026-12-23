import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { AuthCenterCard } from '../components/AuthCenterCard';
import { AuthFeedback } from '../components/AuthFeedback';
import { IconInput } from '../components/IconInput';
import { passwordResetRequestSchema } from '../schemas/authSchemas';
import type { PasswordResetRequestInput } from '../types/auth';

export function ForgotPasswordPage() {
  const { service } = useAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PasswordResetRequestInput>({
    resolver: zodResolver(passwordResetRequestSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      await service.requestPasswordReset(values);
      setSubmitSuccess(
        'If an account matches that email, reset instructions will be sent. Check your inbox.',
      );
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'We could not request a reset. Please try again.',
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
        <div className='relative mx-auto size-14'>
          <Lock className='size-14 text-brand-primary' strokeWidth={1.5} />
          <span className='absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full bg-[#d4a24c] text-xs font-bold text-white'>
            ?
          </span>
        </div>
        <h1 className="mt-4 font-['Playfair_Display',serif] text-3xl font-bold text-text-primary">
          Forgot Password?
        </h1>
        <p className='mx-auto mt-2 max-w-xs text-sm leading-6 text-text-muted'>
          No worries. Enter your email address and we&apos;ll send you a link to reset your
          password.
        </p>
      </div>

      <form
        className='mt-6 grid grid-cols-[minmax(0,1fr)] gap-4'
        noValidate
        onSubmit={onSubmit}
      >
        {submitError ? <AuthFeedback kind='error'>{submitError}</AuthFeedback> : null}
        {submitSuccess ? <AuthFeedback kind='success'>{submitSuccess}</AuthFeedback> : null}
        <IconInput
          autoComplete='email'
          error={errors.email?.message}
          icon={Mail}
          label='Email address'
          type='email'
          {...register('email')}
        />
        <Button className='w-full' disabled={isSubmitting} type='submit'>
          {isSubmitting ? 'Sending...' : 'Send Reset Link'}
        </Button>
      </form>
    </AuthCenterCard>
  );
}