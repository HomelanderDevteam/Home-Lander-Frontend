import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../../components/ui/Button';
import { Container } from '../../../components/ui/Container';
import { Input } from '../../../components/ui/Input';
import { StatusFeedback } from '../../../components/feedback/StatusFeedback';
import { apiClient } from '../../../lib/api/client';
import { waitlistSchema } from '../schemas/waitlistSchemas';
import {
  createWaitlistService,
  type WaitlistService,
  WaitlistApiNotConfiguredError,
} from '../services/waitlistService';
import type { WaitlistInput } from '../types/waitlist';

const defaultWaitlistService = createWaitlistService(apiClient);

interface WaitlistPageProps {
  service?: WaitlistService;
}

export function WaitlistPage({ service = defaultWaitlistService }: WaitlistPageProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<WaitlistInput>({
    resolver: zodResolver(waitlistSchema),
    defaultValues: {
      fullName: '',
      email: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      await service.join(values);
      setSubmitSuccess("You're on the list. We'll be in touch.");
      reset();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'We could not add you to the waitlist. Please try again.',
      );
    }
  });

  return (
    <section className='bg-background py-14 sm:py-20'>
      <Container className='grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-16'>
        <div className='max-w-xl'>
          <p className='inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-semibold tracking-wide text-brand-primary'>
            <span aria-hidden='true' className='size-1.5 rounded-full bg-brand-primary' />
            Early access
          </p>
          <h1 className='mt-6 text-4xl font-semibold leading-[1.06] tracking-[-0.045em] text-text-primary sm:text-5xl'>
            Your next real estate move{' '}
            <span className='font-serif font-medium italic text-brand-primary'>starts here.</span>
          </h1>
          <p className='mt-6 max-w-xl text-base leading-7 text-text-muted'>
            Get early access to houses, land and agents, plus investment opportunities, verified
            news and market insights.
          </p>
        </div>

        <form
          className='grid max-w-md gap-4 justify-self-stretch rounded-card border border-border bg-white p-6 shadow-card sm:p-8 lg:justify-self-end lg:w-full'
          noValidate
          onSubmit={onSubmit}
        >
          {submitError ? <StatusFeedback kind='error'>{submitError}</StatusFeedback> : null}
          {submitSuccess ? <StatusFeedback kind='success'>{submitSuccess}</StatusFeedback> : null}
          {!service.isConfigured && !submitError ? (
            <StatusFeedback kind='error'>
              {new WaitlistApiNotConfiguredError().message}
            </StatusFeedback>
          ) : null}

          <Input
            autoComplete='name'
            error={errors.fullName?.message}
            label='Full name'
            placeholder='Your full name'
            {...register('fullName')}
          />
          <Input
            autoComplete='email'
            error={errors.email?.message}
            label='Email address'
            placeholder='you@example.com'
            type='email'
            {...register('email')}
          />
          <Button className='mt-1 w-full' disabled={isSubmitting} type='submit'>
            {isSubmitting ? 'Joining…' : 'Join the waitlist'}
          </Button>
        </form>
      </Container>
    </section>
  );
}
