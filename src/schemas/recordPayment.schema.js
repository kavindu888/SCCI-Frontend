import { z } from 'zod';
import { dateOnly } from './common';

// Mirrors recordPaymentSchema on the backend (paidDate is optional there, required here).
// The "only Due/Overdue payments can be recorded" rule (DomainRuleError in member.service.js recordPayment)
// is enforced by only showing the Record button on Due/Overdue rows.
export const recordPaymentSchema = z.object({
  receiptNo: z.string().trim().min(1, 'Receipt no. is required').max(50),
  paidDate: dateOnly,
});
