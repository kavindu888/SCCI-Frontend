// Small pure helpers for the row-level quick actions. They only decide WHEN an action is offered; the rules
// themselves (what an action is allowed to do) still live in the backend and in the existing forms.

import { normalizeStatus } from './applicationStatus';

const OUTSTANDING = ['Due', 'Overdue'];

// A Committee or Board decision is waiting (the server checks the same thing, BR-027).
export function isApprovalActionable(application) {
  return ['UnderReview', 'CommitteeApproved'].includes(normalizeStatus(application?.status));
}

// The stage a quick "Record decision" offers: the Committee first, then the Board.
export function nextApprovalStage(application) {
  return normalizeStatus(application?.status) === 'CommitteeApproved' ? 'Board' : 'Committee';
}

export const outstandingPayments = (payments = []) =>
  payments
    .filter((p) => OUTSTANDING.includes(p.status))
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));

// The payment to pre-select: the oldest OVERDUE one, else the oldest Due one.
export function defaultPayment(payments = []) {
  const outstanding = outstandingPayments(payments);
  return outstanding.find((p) => p.status === 'Overdue') ?? outstanding[0] ?? null;
}
