import { z } from 'zod';
import { ASSOCIATION_LEGAL_STATUSES, LEGAL_STATUSES } from '@/lib/enums';
import { contactFields, optionalDate, optionalText } from './common';

// Mirrors registerOrganisationSchema on the backend.
export const organisationParticipantSchema = z
  .object({
    displayName: z.string().trim().min(1, 'Name is required').max(200),
    identifier: z.string().trim().min(1, 'Registration number is required').max(50),
    registeredName: z.string().trim().min(1, 'Registered name is required').max(200),
    tradingName: optionalText(200),
    legalStatus: z.enum(LEGAL_STATUSES, { message: 'Select a legal status' }),
    associationType: optionalText(50),
    tradeClassification: optionalText(100),
    incorporationDate: optionalDate,
    branchDetails: optionalText(1000),
    executiveRepresentatives: optionalText(1000),
    dsDivision: optionalText(100),
    gnDivision: optionalText(100),
    // P4c-2 / P4c-3
    telephone: optionalText(30),
    website: optionalText(255),
    socialMedia: optionalText(500),
    organisationType: optionalText(60),
    corporateForm: optionalText(40),
    ...contactFields,
  })
  // mirrors DomainRuleError (BR-019) in participant.service.js registerOrganisation:
  // associationType may only be set when legalStatus is TradeAssociation or Society
  .refine((v) => !v.associationType || ASSOCIATION_LEGAL_STATUSES.includes(v.legalStatus), {
    path: ['associationType'],
    message: 'Association type only applies to a Trade Association or Society',
  });
