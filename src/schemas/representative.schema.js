import { z } from 'zod';
import { REPRESENTATIVE_ROLES } from '@/lib/enums';
import { optionalNumber, optionalSriLankanNic, optionalSriLankanPhone, optionalText } from './common';

// Mirrors addRepresentativeSchema on the backend.
export const representativeSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(150),
    designation: optionalText(100),
    contactNo: optionalSriLankanPhone,
    role: z.enum(REPRESENTATIVE_ROLES, { message: 'Select a role' }),
    membershipNo: optionalText(30),
    nic: optionalSriLankanNic,
    ownershipPercentage: optionalNumber(
      z.number().min(0, 'Percentage cannot be negative').max(100, 'Percentage cannot exceed 100')
    ),
    address: optionalText(300),
    email: z.union([z.literal(''), z.string().trim().email('Enter a valid email').max(150)]).optional(),
    isParticipant: z.boolean().optional(),
  })
  // mirrors DomainRuleError (BR-025) in representative.service.js: Proposer requires membershipNo
  .refine((v) => v.role !== 'Proposer' || Boolean(v.membershipNo?.trim()), {
    path: ['membershipNo'],
    message: 'A proposer must have a membership no.',
  });
// BR-017 (Partner only for a Partnership) needs the participant's legal status, which is not part of
// the form values, so RepresentativeForm enforces it by only offering "Partner" for Partnerships.
