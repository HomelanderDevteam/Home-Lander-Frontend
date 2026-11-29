import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { createWaitlistService, WaitlistApiNotConfiguredError } from '../services/waitlistService';
import { apiClient } from '../../../lib/api/client';
import { WaitlistPage } from './waitlistpage';

describe('WaitlistPage', () => {
  it('renders accessible fields and shows validation errors', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <WaitlistPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/real estate move/i);
    expect(screen.getByLabelText('Full name')).toBeVisible();
    expect(screen.getByLabelText('Email address')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Join the waitlist' }));
    expect(await screen.findByText('Enter your full name.')).toBeVisible();
  });

  it('reports that the waitlist backend is not configured after valid submit', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <WaitlistPage service={createWaitlistService(apiClient, null)} />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Full name'), 'Ada Okafor');
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com');
    await user.click(screen.getByRole('button', { name: 'Join the waitlist' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      new WaitlistApiNotConfiguredError().message,
    );
  });
});
