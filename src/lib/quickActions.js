// Small pure helpers for the row-level quick actions. They only decide WHEN an action is offered; the rules
// themselves (what an action is allowed to do) still live in the backend and in the existing forms.

const OUTSTANDING = ['Due', 'Overdue'];

// Same precondition as recordApproval() on the backend: applicant Eligible and the application still open with an
// approval stage left to record. (BoardApproved has both decisions in, so only the final approval remains.)
export function isApprovalActionable(application) {
  return application?.eligibility === 'Eligible' && ['UnderReview', 'CommitteePending', 'CommitteeApproved', 'BoardPending'].includes(application.status);
}

// The stage a quick "Record Approval" should offer: the committee first, then the board.
export function nextApprovalStage(application) {
  const committeeApproved = (application?.approvalSteps ?? []).some(
    (s) => s.stepType === 'MembershipDevelopmentCommittee' && s.decision === 'Approved',
  );
  return committeeApproved ? 'BoardOfDirectors' : 'MembershipDevelopmentCommittee';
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
