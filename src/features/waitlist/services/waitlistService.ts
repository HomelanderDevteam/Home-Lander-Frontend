import type { ApiClient } from '../../../lib/api/client';
import type { WaitlistInput } from '../types/waitlist';

export interface WaitlistService {
  readonly isConfigured: boolean;
  join(input: WaitlistInput): Promise<void>;
}

export interface WaitlistApiContract {
  join(client: ApiClient, input: WaitlistInput): Promise<void>;
}

export class WaitlistApiNotConfiguredError extends Error {
  constructor() {
    super('Waitlist registration is not connected to the backend yet.');
    this.name = 'WaitlistApiNotConfiguredError';
  }
}

export function createWaitlistService(
  client: ApiClient,
  contract?: WaitlistApiContract,
): WaitlistService {
  if (!contract) {
    return {
      isConfigured: false,
      join: async () => {
        throw new WaitlistApiNotConfiguredError();
      },
    };
  }

  return {
    isConfigured: true,
    join: (input) => contract.join(client, input),
  };
}
