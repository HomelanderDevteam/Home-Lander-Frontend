import { z } from 'zod';

export const waitlistSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Enter your full name.')
    .max(120, 'Full name must be 120 characters or fewer.'),
  email: z.email('Enter a valid email address.'),
});
