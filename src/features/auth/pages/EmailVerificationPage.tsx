import { EnvelopeIcon } from '../components/EnvelopeIcon';
import { zodResolver } from '@hookform/resolvers/zod';
import { BadgeCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { AuthCenterCard } from '../components/AuthCenterCard';
import { AuthFeedback } from '../components/AuthFeedback';
import { emailVerificationSchema } from '../schemas/authSchemas';
import type { EmailVerificationInput } from '../types/auth';

export function EmailVerificationPage() {
  const { service, refreshSession } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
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
    try {
      await service.verifyEmail(values);
      await refreshSession();
      setVerified(true);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'We could not verify your email. Please try again.',
      );
    }
  });

  if (verified) {
    return (
      <AuthCenterCard>
        <div className='py-4 text-center'>
          <BadgeCheck className='mx-auto size-20 fill-brand-primary text-white' strokeWidth={1.5} />
          <h1 className="mt-5 font-['Playfair_Display',serif] text-3xl font-bold text-text-primary">
            Email Verified!
          </h1>
          <p className='mt-2 text-sm leading-6 text-text-muted'>
            Your email has been successfully verified. You can now log in to your account.
          </p>
          <Button className='mt-6 w-full' onClick={() => navigate('/login')} type='button'>
            Continue to Log In
          </Button>
        </div>
      </AuthCenterCard>
    );
  }

  return (
    <AuthCenterCard>
      <div className='text-center'>
                <EnvelopeIcon className='mx-auto h-24 w-28' />
        <h1 className="mt-5 font-['Playfair_Display',serif] text-3xl font-bold text-text-primary">
          Verify Your Email
        </h1>
        <p className='mt-2 text-sm leading-6 text-text-muted'>
          Click the button below to activate your account.
        </p>
      </div>

      <form
        className='mt-6 grid grid-cols-[minmax(0,1fr)] gap-4'
        noValidate
        onSubmit={onSubmit}
      >
        {submitError ? <AuthFeedback kind='error'>{submitError}</AuthFeedback> : null}
        <input type='hidden' {...register('uid')} />
        <input type='hidden' {...register('token')} />
        {tokenError ? <AuthFeedback kind='error'>{tokenError}</AuthFeedback> : null}
        <Button className='w-full' disabled={isSubmitting} type='submit'>
          {isSubmitting ? 'Verifying...' : 'Verify Email'}
        </Button>
        <Link
          className='text-center text-sm font-semibold text-brand-primary hover:underline'
          to='/login'
        >
          Back to Log In
        </Link>
      </form>
    </AuthCenterCard>
  );
}