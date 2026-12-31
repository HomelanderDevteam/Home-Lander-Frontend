import { GoogleButton } from '../components/GoogleButton';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, Phone, User } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { AuthFeedback } from '../components/AuthFeedback';
import { AuthLink } from '../components/AuthLink';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { IconInput } from '../components/IconInput';
import { registrationSchema } from '../schemas/authSchemas';
import type { RegistrationInput } from '../types/auth';

export function RegisterPage() {
  const { service } = useAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationInput>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
      termsAccepted: false,
    },
  });
  const googleEnabled = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      await service.register(values);
      setSubmitSuccess('Account created. Check your email for the verification link before signing in.');
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'We could not complete registration. Try again.',
      );
    }
  });

  return (
    <AuthSplitLayout
      heading={
  <>
    Join
    <br />
    <span className='italic text-[#d4a24c]'>HomeLander</span>
  </>
}
      subtitle='Create your account and start your property journey today.'
    >
      <h1 className="font-['Playfair_Display',serif] text-3xl font-bold text-text-primary">
        Create an Account
      </h1>
      <p className='mt-1 text-sm text-text-muted'>It only takes a few steps.</p>

      <form className='mt-6 grid grid-cols-[minmax(0,1fr)] gap-3.5' noValidate onSubmit={onSubmit}>
        {submitError ? <AuthFeedback kind='error'>{submitError}</AuthFeedback> : null}
        {submitSuccess ? <AuthFeedback kind='success'>{submitSuccess}</AuthFeedback> : null}

        <div className='grid gap-3.5 sm:grid-cols-2'>
          <IconInput
            autoComplete='given-name'
            error={errors.firstName?.message}
            icon={User}
            label='First name'
            {...register('firstName')}
          />
          <IconInput
            autoComplete='family-name'
            error={errors.lastName?.message}
            icon={User}
            label='Last name'
            {...register('lastName')}
          />
        </div>
        <IconInput
          autoComplete='email'
          error={errors.email?.message}
          icon={Mail}
          label='Email address'
          type='email'
          {...register('email')}
        />
        <IconInput
          autoComplete='tel'
          error={errors.phoneNumber?.message}
          icon={Phone}
         label='Phone number (optional)'
          type='tel'
          {...register('phoneNumber')}
        />
        <IconInput
          autoComplete='new-password'
          error={errors.password?.message}
          icon={Lock}
          label='Password'
          type='password'
          {...register('password')}
        />
        <IconInput
          autoComplete='new-password'
          error={errors.confirmPassword?.message}
          icon={Lock}
          label='Confirm password'
          type='password'
          {...register('confirmPassword')}
        />

        <div>
          <label className='flex items-start gap-2.5 text-xs leading-5 text-text-muted'>
            <input
              className='mt-0.5 size-4 shrink-0 accent-brand-primary'
              type='checkbox'
              {...register('termsAccepted')}
            />
            <span>
              I agree to the{' '}
              <span className='font-semibold text-text-primary'>Terms and Conditions</span> and{' '}
              <span className='font-semibold text-text-primary'>Privacy Policy</span>.
            </span>
          </label>
          {errors.termsAccepted?.message ? (
            <p className='mt-1.5 text-xs text-red-700' role='alert'>
              {errors.termsAccepted.message}
            </p>
          ) : null}
        </div>

        <Button className='mt-1 w-full' disabled={isSubmitting} type='submit'>
          {isSubmitting ? 'Creating account...' : 'Sign Up'}
        </Button>
        {googleEnabled ? (
          <>
            <div className='flex items-center gap-3 text-xs text-text-muted'>
              <span className='h-px flex-1 bg-border' />
              or
              <span className='h-px flex-1 bg-border' />
            </div>
            <GoogleButton
              label='Sign up with Google'
              onClick={() => setSubmitError('Google sign-up is not connected yet.')}
            />
          </>
        ) : null}
        <p className='text-center text-sm text-text-muted'>
          Already have an account? <AuthLink to='/login'>Log in</AuthLink>
        </p>
      </form>
    </AuthSplitLayout>
  );
}