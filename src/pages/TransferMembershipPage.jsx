import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { transferMembership } from '@/api/participants.api';
import { askDialog } from '@/components/common/AppDialog';
import DatePicker from '@/components/common/DatePicker';
import { LoadingButton } from '@/components/common/LoadingButton';
import IndividualParticipantForm from '@/components/participants/IndividualParticipantForm';
import ParticipantPicker from '@/components/participants/ParticipantPicker';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useApiMutation } from '@/hooks/useApiMutation';
import { useParticipant } from '@/hooks/useParticipants';
import { todayIso } from '@/lib/dates';

const label = 'block text-xs font-semibold text-slate-600 dark:text-slate-300';

// Step 1: the new holder (registered like a new member, or a person already in the system). Step 2: the transfer.
export default function TransferMembershipPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const toId = params.get('to') || '';
  const choose = (next) => setParams(next ? { to: next } : {}, { replace: true });
  const { data: from } = useParticipant(id);
  const { data: to } = useParticipant(toId);
  const [form, setForm] = useState({ transferDate: todayIso(), reason: '', meetingNo: '', meetingDate: '', approvedBy: 'Board of Directors' });
  const [chosen, setChosen] = useState([]);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const transfer = useApiMutation({
    mutationFn: (payload) => transferMembership(id, payload),
    success: 'Membership transferred.',
    onSuccess: () => {
      queryClient.invalidateQueries();
      navigate(`/participants/${toId}`);
    },
  });

  if (!from) return <p className="p-6 text-sm text-slate-500">Loading…</p>;
  const businesses = from.businessProfiles ?? [];
  const complete = toId && form.transferDate && form.reason.trim() && form.meetingNo.trim() && form.meetingDate;
  const submit = async (e) => {
    e.preventDefault();
    const yes = await askDialog({
      title: 'Transfer membership',
      message: `Transfer membership ${from.member?.membershipNo} from ${from.displayName} to ${to?.displayName}? ${from.displayName} will no longer be a member.`,
      confirmLabel: 'Transfer',
    });
    if (yes) transfer.mutate({ toParticipantId: toId, ...form, businessProfileIds: chosen });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4" data-testid="transfer-page">
      <div>
        <Link to={`/participants/${id}`} className="text-xs text-blue-600 underline dark:text-sky-400">Back to {from.displayName}</Link>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Transfer Membership {from.member?.membershipNo}</h1>
        <p className="text-xs text-slate-500">
          The member number, validity and payment history move to the new holder. {from.displayName} keeps their details and is no longer a member.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-5">
          <h2 className="text-sm font-semibold">1. New holder</h2>
          {toId ? (
            <div className="flex items-center justify-between gap-2 text-sm">
              <span data-testid="transfer-to"><strong>{to?.displayName ?? '…'}</strong> {to?.scciCode}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => choose('')}>Change</Button>
            </div>
          ) : (
            <>
              <ParticipantPicker value={null} onChange={(p) => choose(p?.id)} excludeId={id} label="Already registered in the system" testId="transfer-picker" />
              <p className="text-xs font-semibold text-slate-500">Or register the new person:</p>
              <IndividualParticipantForm hideRoles onSuccess={(p) => choose(p.id)} />
            </>
          )}
        </CardContent>
      </Card>

      {toId && (
        <Card>
          <CardContent className="pt-5">
            <form onSubmit={submit} className="space-y-3">
              <h2 className="text-sm font-semibold">2. Transfer and Board approval</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={label}>
                  Transfer date *
                  <DatePicker aria-label="Transfer date" className="mt-1" value={form.transferDate} onChange={set('transferDate')} />
                </label>
                <label className={label}>
                  Board meeting date *
                  <DatePicker aria-label="Board meeting date" className="mt-1" value={form.meetingDate} onChange={set('meetingDate')} />
                </label>
                <label className={label}>
                  Board meeting number *
                  <Input aria-label="Board meeting number" autoCase={false} maxLength={100} className="mt-1" value={form.meetingNo} onChange={set('meetingNo')} />
                </label>
                <label className={label}>
                  Approved by
                  <Input aria-label="Approved by" maxLength={200} className="mt-1" value={form.approvedBy} onChange={set('approvedBy')} />
                </label>
              </div>
              <label className={label}>
                Reason *
                <textarea aria-label="Reason" maxLength={1000} rows={3} value={form.reason} onChange={set('reason')}
                  className="mt-1 w-full rounded-lg border border-[color:var(--glass-border)] bg-transparent px-3 py-2 text-xs" />
              </label>
              {businesses.length > 0 && (
                <fieldset className="space-y-1" data-testid="transfer-businesses">
                  <legend className={label}>Also give these businesses of {from.displayName} to the new holder?</legend>
                  {businesses.map((b) => (
                    <label key={b.id} className="flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={chosen.includes(b.id)}
                        onChange={(e) => setChosen((now) => (e.target.checked ? [...now, b.id] : now.filter((x) => x !== b.id)))} />
                      {b.businessName || b.tradingName || b.businessRegistrationNo}
                    </label>
                  ))}
                  <p className="text-[11px] text-slate-500">Unticked businesses stay with {from.displayName}.</p>
                </fieldset>
              )}
              <div className="flex justify-end">
                <LoadingButton type="submit" loading={transfer.isPending} disabled={!complete}>Transfer membership</LoadingButton>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
