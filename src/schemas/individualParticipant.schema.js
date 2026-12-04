import { z } from 'zod';
import { contactFields, dateOnly, optionalSriLankanPhone, optionalText, sriLankanNic } from './common';

// Mirrors registerIndividualSchema on the backend.
export const individualParticipantSchema = z.object({
  displayName: z.string().trim().min(1, 'Name is required').max(200),
  nic: sriLankanNic,
  title: optionalText(30),
  gender: optionalText(20),
  maritalStatus: optionalText(20),
  dateOfBirth: dateOnly,
  spouseName: optionalText(200),
  spouseContact: optionalSriLankanPhone,
  chamberRoles: z.array(z.string()).optional(),
  dsDivision: optionalText(100),
  gnDivision: optionalText(100),
  nicDocumentUrl: optionalText(2000000),
  passportDocumentUrl: optionalText(2000000),
  memberPictureUrl: optionalText(2000000),
  parentParticipantId: z.string().uuid().nullable().optional(),
  parentRelationship: optionalText(100),
  parentRole: optionalText(50),
  childRole: optionalText(50),
  // P4c-3
  nameWithInitials: optionalText(150),
  telephone: optionalText(30),
  website: optionalText(255),
  socialMedia: optionalText(500),
  ...contactFields,
});
