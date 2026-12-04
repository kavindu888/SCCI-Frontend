// Statuses written by older versions, mapped onto the Release 1 flow (same as ApplicationStatus.Normalize on the API).
export function normalizeStatus(status) {
  switch (status) {
    case 'Submitted':
    case 'CommitteePending':
      return 'UnderReview';
    case 'BoardPending':
      return 'CommitteeApproved';
    case 'BoardApproved':
      return 'Approved';
    default:
      return status || 'Draft';
  }
}

// The failing rules of a 422 EligibilityError, or null for any other error.
export function eligibilityFailures(error) {
  const body = error?.response?.data?.error;
  return error?.response?.status === 422 && Array.isArray(body?.failedChecks) ? body.failedChecks : null;
}
