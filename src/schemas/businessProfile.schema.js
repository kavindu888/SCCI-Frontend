import { z } from 'zod';

import { optionalDate, optionalNumber, optionalText } from './common';

// Mirrors registerBusinessProfileSchema on the backend.
// sizeCategory is computed on the backend from the Enterprise Scale settings; it is only sent with a manual override.
export const businessProfileSchema = z.object({
  businessName: z.string().trim().min(1, 'Business name is required').max(200),
  tradingName: optionalText(200),
  businessRegistrationNo: z.string().trim().max(50).optional().or(z.literal('')),
  registrationDate: optionalDate,
  registeredAddress: optionalText(300),
  websiteUrl: optionalText(250),
  sector: optionalText(100),
  sectorGroup: z.string().max(100).optional().or(z.literal('')),
  applicantEquityPercent: optionalNumber(z.number().min(0, 'Must be 0-100').max(100, 'Must be 0-100')),
  annualTurnoverMillions: optionalNumber(z.number().min(0, 'Cannot be negative')),
  employeeCount: optionalNumber(z.number().int('Whole number').min(0, 'Cannot be negative')),
  sizeCategory: optionalText(50),
  isManualScaleOverride: z.boolean().optional(),
  scaleOverrideReason: optionalText(500),
  isPrimary: z.boolean().optional(),
  isFuture: z.boolean().optional(),
  isFamilyBusiness: z.boolean().optional(),
  dsDivision: optionalText(100),
  gnDivision: optionalText(100),
  serviceRegional: optionalText(100),
  establishmentDate: optionalDate,
  // P4c-3
  registrationType: optionalText(30),
  mainProducts: optionalText(500),
  employeesPermanentMale: optionalNumber(z.number().int('Whole number').min(0, 'Cannot be negative')),
  employeesPermanentFemale: optionalNumber(z.number().int('Whole number').min(0, 'Cannot be negative')),
  employeesTemporaryMale: optionalNumber(z.number().int('Whole number').min(0, 'Cannot be negative')),
  employeesTemporaryFemale: optionalNumber(z.number().int('Whole number').min(0, 'Cannot be negative')),
  annualTurnover: optionalNumber(z.number().min(0, 'Cannot be negative')),
}).superRefine((data, ctx) => {
  if (!data.isFuture && !data.businessRegistrationNo?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['businessRegistrationNo'],
      message: 'Business Registration (BR) number is required from certificate',
    });
  }
});
