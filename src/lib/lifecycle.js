// P5-3: activating an account. A member whose status is not Active is re-activated without a payment: that is an
// admin waiver and needs a reason (written to the status history). Returns the toggle request, or null if cancelled.
export function activationRequest(participant) {
  const member = participant?.member || participant?.Member;
  if (member && member.status !== 'Active') {
    const reason = window.prompt(
      `Re-activate "${participant.displayName}" without a payment (admin waiver). Reason:`
    );
    return reason?.trim() ? { isActive: true, reason: reason.trim() } : null;
  }
  return window.confirm(`Activate account for "${participant.displayName}"?`) ? { isActive: true } : null;
}
