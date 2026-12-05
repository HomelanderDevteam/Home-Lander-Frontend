import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { AuthFeedback } from '../components/AuthFeedback';
import { AuthPageCard } from '../components/AuthPageCard';
import { AuthLink } from '../components/AuthLink';
import { emailVerificationSchema } from '../schemas/authSchemas';
import type { EmailVerificationInput } from '../types/auth';

export function EmailVerificationPage() {
  const { service, refreshSession } = useAuth();
  const [searchParams] = useSearchParams();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EmailVerificationInput>({
    resolver: zodResolver(emailVerificationSchema),
    defaultValues: {
      uid: searchParams.get('uid') ?? '',
      token: searchParams.get('token') ?? '',
    },
  });
  const tokenError = errors.uid?.message ?? errors.token?.message;

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      await service.verifyEmail(values);
      await refreshSession();
      setSubmitSuccess('Your email address has been verified.');
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'We could not verify your email. Please try again.',
      );
    }
  });

  return (
    <AuthPageCard
      description='Verify the secure link sent to your email address.'
      title='Verify your email'
      footer={
        <p className='text-sm text-text-muted'>
          Need to sign in? <AuthLink to='/login'>Back to sign in</AuthLink>
        </p>
      }
    >
      <form className='grid gap-4' noValidate onSubmit={onSubmit}>
        {submitError ? <AuthFeedback kind='error'>{submitError}</AuthFeedback> : null}
        {submitSuccess ? <AuthFeedback kind='success'>{submitSuccess}</AuthFeedback> : null}
        <input type='hidden' {...register('uid')} />
        <input type='hidden' {...register('token')} />
        {tokenError ? <AuthFeedback kind='error'>{tokenError}</AuthFeedback> : null}
        <Button className='w-full' disabled={isSubmitting} type='submit'>
          {isSubmitting ? 'Verifying…' : 'Verify email'}
        </Button>
      </form>
    </AuthPageCard>
  );
}
