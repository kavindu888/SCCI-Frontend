import { z } from 'zod';
import { APPROVAL_DECISIONS } from '@/lib/enums';
import { dateOnly, optionalText } from './common';

// Mirrors recordApprovalSchema on the backend.
// meetingNo is mandatory for Approved decisions, but optional for Pending / Need More Information.
export const recordApprovalSchema = z
  .object({
    meetingNo: z.string().trim().max(100).optional(),
    meetingDate: dateOnly,
    decision: z.enum(APPROVAL_DECISIONS, { message: 'Select a decision' }),
    comments: optionalText(2000),
  })
  .refine(
    (v) => v.decision !== 'Approved' || Boolean(v.meetingNo?.trim()),
    {
      path: ['meetingNo'],
      message: 'Meeting Reference is required for Approved decisions',
    }
  );
