import { describe, expect, it } from 'vitest';
import { apiClient } from '../../../lib/api/client';
import { createWaitlistService, WaitlistApiNotConfiguredError } from './waitlistService';

describe('waitlist service', () => {
  it('reports an explicit configuration error before a backend contract exists', async () => {
    const service = createWaitlistService(apiClient, null);

    expect(service.isConfigured).toBe(false);
    await expect(
      service.join({ fullName: 'Ada Okafor', email: 'ada@example.com' }),
    ).rejects.toBeInstanceOf(WaitlistApiNotConfiguredError);
  });

  it('delegates joins to a configured API contract', async () => {
    let joinedInput: { fullName: string; email: string } | undefined;
    const service = createWaitlistService(apiClient, {
      join: async (_client, input) => {
        joinedInput = input;
      },
    });

    await service.join({ fullName: 'Ada Okafor', email: 'ada@example.com' });

    expect(service.isConfigured).toBe(true);
    expect(joinedInput).toEqual({ fullName: 'Ada Okafor', email: 'ada@example.com' });
  });
});
