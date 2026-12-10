import { useSettings } from '@/hooks/useSettings';
import { askDialog } from '@/components/common/AppDialog';
import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { RefreshCw, Calendar } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useCloseMember, useReopenMember, useRenewMember } from '@/hooks/useMembers';
import { PERMISSIONS } from '@/lib/permissions';

function Confirm({ trigger, title, description, confirmLabel, onConfirm, pending }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={pending} onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RenewDialog({ member }) {
  const [open, setOpen] = useState(false);
  // The default is the validity in Admin Settings > Membership; the administrator can choose another for this renewal.
  const { value: membership } = useSettings('Membership');
  const [chosenYears, setYears] = useState(null);
  const years = chosenYears ?? membership?.defaultValidityYears ?? member.validityPeriodYears ?? 1;
  const [reason, setReason] = useState('');
  const renew = useRenewMember(member.id, {
    onSuccess: () => setOpen(false),
  });

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="gap-1.5 text-xs text-blue-600 dark:text-sky-400 border-blue-200 dark:border-blue-900/60 hover:bg-blue-50 dark:hover:bg-blue-950/40">
          <RefreshCw className="h-3.5 w-3.5" />
          Renew Subscription
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600 dark:text-sky-400" />
            Renew Membership Subscription
          </AlertDialogTitle>
          <AlertDialogDescription>
            Extend the active validity tenure for <strong>{member.membershipNo}</strong>.
            This resets the membership to <strong>Active</strong> standing and extends the validity expiration date.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="py-3 space-y-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            Select Renewal Validity Period
          </label>
          <select
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
          >
            <option value={1}>1 Year (Standard Annual Cycle)</option>
            <option value={2}>2 Years (Biennial Cycle)</option>
            <option value={3}>3 Years (Triennial Enterprise Cycle)</option>
            <option value={5}>5 Years (Long-Term Corporate Cycle)</option>
          </select>
          <p className="text-[11px] text-slate-500">
            Current validity: {member.validUntil ? member.validUntil : 'Expired / Continuous'}
          </p>
          {/* P5-3: renewing without a payment is an admin waiver; the reason goes into the status history. */}
          <label htmlFor="renew-reason" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block pt-2">
            Reason (admin waiver, renewing without a payment)
          </label>
          <textarea
            id="renew-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={renew.isPending || !reason.trim()}
            onClick={(e) => {
              e.preventDefault();
              renew.mutate({ validityYears: years, reason: reason.trim() });
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
          >
            {renew.isPending ? 'Renewing...' : 'Confirm Renewal'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function CloseReopenControls({ member }) {
  const { can } = useCurrentUser();
  const close = useCloseMember(member.id);
  const reopen = useReopenMember(member.id);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Renew Subscription Action (available for all members) */}
      <RenewDialog member={member} />

      {member.status === 'Closed' && can(PERMISSIONS.Member.Reopen) && (
        <Confirm
          trigger={<Button variant="outline">Reopen</Button>}
          title="Reopen this membership?"
          description="The member will become Active again and the closed date will be cleared."
          confirmLabel="Reopen membership"
          pending={reopen.isPending}
          onConfirm={async () => {
            // P5-3: reopening without a payment is an admin waiver and needs a reason.
            const res = await askDialog({
              title: 'Reopen without a payment',
              message: 'Reopening without a payment is an admin waiver.',
              reason: 'required',
              reasonError: 'Enter the reason for the waiver.',
              confirmLabel: 'Reopen',
            });
            if (res) reopen.mutate(res.reason);
          }}
        />
      )}

      {member.status !== 'Closed' && can(PERMISSIONS.Member.Close) && (
        <Confirm
          trigger={<Button variant="destructive">Close Membership</Button>}
          title="Close this membership?"
          description="This ends the membership as of today. It can be reopened later."
          confirmLabel="Close membership"
          pending={close.isPending}
          onConfirm={() => close.mutate(undefined)}
        />
      )}
    </div>
  );
}
