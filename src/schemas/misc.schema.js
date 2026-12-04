import { z } from 'zod';
import { DOCUMENT_TYPES, MEMBER_CATEGORIES, PAYMENT_TYPES, RESPONSIBILITY_TYPES } from '@/lib/enums';
import { dateOnly, optionalNumber, optionalText } from './common';

// Mirrors draftApplicationSchema.
export const draftApplicationSchema = z.object({
  categoryApplied: z.enum(MEMBER_CATEGORIES, { message: 'Select a category' }),
});

// Mirrors attachDocumentSchema. The backend only stores a fileReference string (there is no upload
// endpoint), so the "file" is a reference typed in by the user.
export const attachDocumentSchema = z.object({
  type: z.enum(DOCUMENT_TYPES, { message: 'Select a document type' }),
  isMandatory: z.boolean(),
  fileReference: optionalText(255),
});

// Mirrors approveApplicationSchema (BR-027 finalisation).
export const approveApplicationSchema = z.object({
  membershipNo: z.string().trim().min(1, 'Membership no. is required').max(30),
});

// Mirrors addBankAccountSchema.
export const bankAccountSchema = z.object({
  bankName: z.string().trim().min(1, 'Bank name is required').max(100),
  branch: optionalText(100),
  accountType: optionalText(50),
  accountName: optionalText(200),
  accountNumber: optionalText(100),
  sixMonthStatementAttachmentUrl: optionalText(500),
});

// Mirrors recordStatutoryComplianceSchema (BR-014: latest figure per responsibility type wins).
export const statutoryComplianceSchema = z.object({
  responsibilityType: z.enum(RESPONSIBILITY_TYPES, { message: 'Select a type' }),
  paidUpToMonth: optionalNumber(z.number().int().min(1, '1-12').max(12, '1-12')),
  paidUpToYear: optionalNumber(z.number().int().min(1990).max(2100)),
  details: optionalText(2000),
});

// Mirrors schedulePaymentSchema.
export const scheduleFeeSchema = z.object({
  feeScheduleYear: z.preprocess((v) => Number(v), z.number().int().min(2000).max(2100)),
  paymentType: z.enum(PAYMENT_TYPES),
  dueDate: z.union([z.literal(''), dateOnly]).optional(),
});
