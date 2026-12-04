import { z } from 'zod';
import { WING_TYPES } from '@/lib/enums';
import { optionalDate, optionalText } from './common';

// Mirrors enrollWingSchema on the backend. No "already enrolled" check: BR-023 allows several wings.
export const wingEnrollmentSchema = z
  .object({
    wingType: z.enum(WING_TYPES, { message: 'Select a wing' }),
    enrolledDate: optionalDate,
    disabilityType: optionalText(200),
    isAlumni: z.boolean().optional(),
    exitDate: optionalDate,
    exitReason: optionalText(100),
    wingData: z.record(z.any()).optional(),
  })
  // mirrors DomainRuleError (BR-022) in wingEnrollment.service.js:
  // DifferentlyAbledNetwork requires disabilityType
  .refine((v) => v.wingType !== 'DifferentlyAbledNetwork' || Boolean(v.disabilityType?.trim()), {
    path: ['disabilityType'],
    message: 'Disability details are required for this wing',
  });
