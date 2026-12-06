import { askDialog } from '@/components/common/AppDialog';

// P5-3: activating an account. A member whose status is not Active is re-activated without a payment: that is an
// admin waiver and needs a reason (written to the status history). Resolves to the toggle request, or null if cancelled.
// P8-0d: uses the shared glass dialog instead of the native prompt / confirm.
export async function activationRequest(participant) {
  const member = participant?.member || participant?.Member;
  if (member && member.status !== 'Active') {
    const res = await askDialog({
      title: 'Re-activate without a payment',
      message: `Re-activate "${participant.displayName}" without a payment (admin waiver).`,
      reason: 'required',
      reasonLabel: 'Reason',
      reasonError: 'Enter the reason for the waiver.',
      confirmLabel: 'Re-activate',
    });
    return res ? { isActive: true, reason: res.reason } : null;
  }
  const res = await askDialog({ title: 'Activate account', message: `Activate account for "${participant.displayName}"?`, confirmLabel: 'Activate' });
  return res ? { isActive: true } : null;
}
