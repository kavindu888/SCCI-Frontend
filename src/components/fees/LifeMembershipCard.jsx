import LifeMemberNo from '@/components/common/LifeMemberNo';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { declineLifeMembership, getLifeMembership, grantLifeMembership, requestLifeMembership } from '@/api/fees.api';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatCurrency, formatDate } from '@/lib/formatters';
import DatePicker from '@/components/common/DatePicker';
import { todayIso } from '@/lib/dates';

const errorText = (e) => e?.response?.data?.error?.message || 'Something went wrong. Please try again.';

/** Life Membership on the member's profile: the member's request, then Grant (Admin) or Decline. */
export default function LifeMembershipCard({ participantId }) {
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const admin = user?.role === 'Admin';
  const staff = admin || user?.role === 'MembershipOfficer';
  const key = ['life-membership', participantId];
  const { data } = useQuery({ queryKey: key, queryFn: () => getLifeMembership(participantId) });
  const [date, setDate] = useState(() => todayIso());
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');

  const act = useMutation({
    mutationFn: (fn) => fn(),
    onSuccess: () => {
      setNote('');
      setReason('');
      for (const k of [key, ['participants'], ['members'], ['dashboard'], ['fees']]) queryClient.invalidateQueries({ queryKey: k });
      toast.success('Saved.');
    },
  });

  if (!data?.isMember) return null;
  const pending = data.requests.find((r) => r.status === 'Pending');
  const decided = data.requests.filter((r) => r.status !== 'Pending');
  const enough = data.yearsCompleted >= data.minYears;

  return (
    <section className="rounded-2xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 p-4 space-y-3 text-xs" data-testid="life-membership-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Life Membership</h3>
        <span data-testid="life-years">Years completed: {data.yearsCompleted} (needed: {data.minYears})</span>
      </div>

      {data.isLifeMember ? (
        <div className="space-y-1">
          <p className="font-semibold text-emerald-700 dark:text-emerald-300">Life Member. No yearly chamber fee.</p>
          <p><LifeMemberNo number={data.lifeMemberNo} memberNo={data.membershipNo} /></p>
        </div>
      ) : pending ? (
        <div className="space-y-2">
          <p>
            Life Membership request of {formatDate(pending.requestDate)} is pending.{pending.note ? ` Note: ${pending.note}` : ''}
          </p>
          {admin ? (
            <>
              {!enough && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 px-3 py-2 text-amber-800 dark:text-amber-200">
                  Only {data.yearsCompleted} of {data.minYears} years completed. Enter a reason to grant anyway.
                </p>
              )}
              <p>Life Membership fee (one time): {data.feeActive === false ? 'Not charged (switched off in Settings)' : data.fee === null ? 'Not set in Settings' : formatCurrency(data.fee)}. It is not billed automatically: after granting, use Add fee in Billing &amp; Ledger. No yearly chamber or Life Members Wing fee; other clubs&apos; subscriptions still apply.</p>
              <div className="space-y-1">
                <Label htmlFor="life-reason">Reason{enough ? ' (needed to decline)' : ''}</Label>
                <Input id="life-reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <Button type="button" size="sm" disabled={act.isPending || (!enough && !reason.trim())} onClick={() => act.mutate(() => grantLifeMembership(pending.id, reason.trim() || null))}>
                  Grant Life Membership
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={act.isPending || !reason.trim()} onClick={() => act.mutate(() => declineLifeMembership(pending.id, reason.trim()))}>
                  Decline
                </Button>
              </div>
            </>
          ) : (
            <p className="text-slate-500">An administrator grants or declines the request.</p>
          )}
        </div>
      ) : staff ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="life-date">Request date</Label>
            <DatePicker id="life-date" className="w-40" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1 flex-1 min-w-52">
            <Label htmlFor="life-note">Note (optional)</Label>
            <Input id="life-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <Button type="button" size="sm" disabled={act.isPending} onClick={() => act.mutate(() => requestLifeMembership(participantId, { requestDate: date || null, note: note.trim() || null }))}>
            Life Membership request
          </Button>
        </div>
      ) : (
        <p className="text-slate-500">No request.</p>
      )}

      {act.isError && <p role="alert" className="font-semibold text-rose-600">{errorText(act.error)}</p>}

      {decided.length > 0 && (
        <ul className="border-t border-slate-100 dark:border-slate-800 pt-2 space-y-1 text-slate-500" data-testid="life-history">
          {decided.map((r) => (
            <li key={r.id}>
              {r.status} on {formatDate(r.decidedAt)} by {r.decidedBy} (asked {formatDate(r.requestDate)})
              {r.decisionReason ? `. Reason: ${r.decisionReason}` : ''}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
