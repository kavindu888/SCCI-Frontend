// Small pure helpers for the row-level quick actions. They only decide WHEN an action is offered; the rules
// themselves (what an action is allowed to do) still live in the backend and in the existing forms.

import { currentStage } from './approvalStages.js';

const OUTSTANDING = ['Due', 'Overdue'];

// A decision is waiting at one of the three stages (also while further information is awaited).
export function isApprovalActionable(application) {
  return currentStage(application) !== null;
}

// The stage a quick "Record decision" offers: the current one.
export function nextApprovalStage(application) {
  return currentStage(application);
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
