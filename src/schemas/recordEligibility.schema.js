import { z } from 'zod';

// Allows recording or updating eligibility at any time during application lifecycle.
export const recordEligibilitySchema = z
  .object({
    eligibility: z.enum(['Eligible', 'Pending', 'NeedsMoreInformation', 'NotEligible'], { message: 'Select an eligibility status' }),
    notes: z.string().max(2000).optional(),
  })
  .refine((v) => v.eligibility !== 'NotEligible' || Boolean(v.notes?.trim()), {
    path: ['notes'],
    message: 'Notes are required when the applicant is not eligible',
  });
