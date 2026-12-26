import { describeField, describeValue } from '@/lib/changeHistory';
import { useState } from 'react';
import { Chip } from '@/components/common/Chip';
import { History, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useChangeHistory, useEditExistingMember } from '@/hooks/useParticipants';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useAddHistoricalPayment } from '@/hooks/useMembers';
import { CATEGORY_LABELS, categoryOptionsFor } from '@/lib/enums';
import { formatDateTime, todayDateOnly } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import DatePicker from '@/components/common/DatePicker';
import MemberProposerFields, { describeProposer, proposerOf } from '@/components/intake/MemberProposerFields';

// P6b: existing (paper-file) members on the participant page and in the Applications list.

export const isHistoricalEntry = (participant) => participant?.entryMode === 'Historical';

/** The "Historical entry" chip (participant header and Applications row). */
export function HistoricalEntryChip({ participant, className }) {
  if (!isHistoricalEntry(participant)) return null;
  return (
    <Chip
      tone="amber"
      icon="historical"
      data-testid="historical-entry-chip"
      title="Existing member entered from a paper file (no Committee or Board in the system)"
      className={className}
    >
      Historical entry
    </Chip>
  );
}

const SENSITIVE = ['memberSince', 'validUntil', 'category', 'oldMembershipNo'];

/** Old number, paper file reference and (Admin) the edit form with a reason for sensitive fields. */
export function ExistingMemberDetails({ participant, member }) {
  const { isAdmin } = useCurrentUser();
  const [editing, setEditing] = useState(false);
  const initial = {
    memberSince: member.joinDate ?? '',
    validUntil: member.validUntil ?? '',
    category: member.category ?? '',
    oldMembershipNo: member.oldMembershipNo ?? '',
    paperFileReference: member.paperFileReference ?? '',
  };
  const [form, setForm] = useState(initial);
  const [proposer, setProposer] = useState(() => proposerOf(member));
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const edit = useEditExistingMember(participant.id, { onSuccess: () => setEditing(false) });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const sensitiveChanged = SENSITIVE.some((k) => (form[k] ?? '') !== (initial[k] ?? ''));

  const save = (e) => {
    e.preventDefault();
    if (form.memberSince > todayDateOnly()) return setError('Member since cannot be in the future.');
    if (form.validUntil && form.validUntil < form.memberSince) return setError('Valid until cannot be before member since.');
    if (sensitiveChanged && !reason.trim()) return setError('A reason is required to change member since, valid until, old number or category.');
    setError('');
    const proposerChanged = JSON.stringify(proposer) !== JSON.stringify(proposerOf(member));
    edit.mutate({ ...form, reason: reason.trim() || null, ...(proposerChanged ? { proposer: proposer ?? {} } : {}) });
  };

  return (
    <div className="glass space-y-3 rounded-2xl p-4 shadow-[inset_4px_0_0_#D9A021]" data-testid="existing-member-details">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HistoricalEntryChip participant={participant} />
          <span className="text-xs text-slate-600 dark:text-slate-400">Entered from a paper file. No Committee or Board in the system.</span>
        </div>
        {isAdmin() && !editing && (
          <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => { setForm(initial); setProposer(proposerOf(member)); setReason(''); setEditing(true); }}>
            <Pencil className="h-3 w-3" /> Edit membership details
          </Button>
        )}
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-slate-500">Old number</dt><dd className="font-semibold" data-testid="old-member-no">{member.oldMembershipNo || '—'}</dd></div>
        <div><dt className="text-xs text-slate-500">Paper file reference</dt><dd className="font-semibold">{member.paperFileReference || '—'}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Proposer</dt><dd className="font-semibold" data-testid="member-proposer">{describeProposer(proposerOf(member))}</dd></div>
      </dl>
      {editing && (
        <form onSubmit={save} className="grid gap-3 rounded-xl border border-[#2563EB]/25 bg-white/60 p-3 sm:grid-cols-2 dark:bg-white/[0.03]" data-testid="existing-member-edit">
          <div className="space-y-1"><Label htmlFor="em-since">Member since</Label>
            <DatePicker id="em-since" max={todayDateOnly()} value={form.memberSince} onChange={set('memberSince')} /></div>
          <div className="space-y-1"><Label htmlFor="em-valid">Valid until</Label>
            <DatePicker id="em-valid" value={form.validUntil} onChange={set('validUntil')} /></div>
          <div className="space-y-1"><Label htmlFor="em-category">Membership category</Label>
            <select id="em-category" value={form.category} onChange={set('category')}
              className="h-10 w-full rounded-xl border border-[color:var(--glass-border)] bg-white px-3 text-sm dark:bg-[#151a28] dark:text-white">
              {categoryOptionsFor(participant.type).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select></div>
          <div className="space-y-1"><Label htmlFor="em-old">Old number</Label>
            <Input id="em-old" autoCase={false} value={form.oldMembershipNo} onChange={set('oldMembershipNo')} /></div>
          <div className="space-y-1"><Label htmlFor="em-paper">Paper file reference</Label>
            <Input id="em-paper" autoCase={false} value={form.paperFileReference} onChange={set('paperFileReference')} /></div>
          <div className="sm:col-span-2"><MemberProposerFields idPrefix="em-proposer" value={proposer} onChange={setProposer} /></div>
          <div className="space-y-1 sm:col-span-2"><Label htmlFor="em-reason">Reason {sensitiveChanged ? '(required)' : '(optional)'}</Label>
            <Textarea id="em-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Corrected from the paper file" /></div>
          {error && <p role="alert" className="text-sm text-rose-600 sm:col-span-2">{error}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
            <LoadingButton type="submit" size="sm" loading={edit.isPending}>Save changes</LoadingButton>
          </div>
        </form>
      )}
    </div>
  );
}

const ACTION_LABELS = { HistoricalEntry: 'Historical entry', Edit: 'Edit', HistoricalPayment: 'Historical payment', ScaleRecalculated: 'Business size recalculated' };

/** P6b-5: who changed what, when, old -> new, and why. */
export function ChangeHistory({ participantId }) {
  const { data, isLoading } = useChangeHistory(participantId);
  const rows = (data ?? []).filter((h) => h.action !== 'Edit' || !describeField(h.field).hidden);
  if (isLoading || !rows.length) return null;
  return (
    <div className="space-y-2" data-testid="change-history">
      <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
        <History className="h-4 w-4" /> Change history
      </h4>
      <ul className="glass divide-y divide-[color:var(--glass-border)] rounded-xl text-xs overflow-hidden">
        {rows.map((h) => (
          <li key={h.id} className="flex flex-wrap items-start justify-between gap-2 p-2.5 pl-4 shadow-[inset_3px_0_0_#1BA3C6]">
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 dark:text-white">
                {h.action === 'Edit' ? `Changed ${describeField(h.field).name}` : `${ACTION_LABELS[h.action] ?? h.action}${h.field ? `: ${h.field}` : ''}`}
              </p>
              {h.action === 'Edit' ? (
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="line-through decoration-slate-400">{describeValue(h.oldValue)}</span> → <span className="font-medium">{describeValue(h.newValue)}</span>
                </p>
              ) : (
                <p className="text-slate-600 dark:text-slate-300">{h.newValue}</p>
              )}
              {h.reason && <p className="text-slate-500">Reason: {h.reason}</p>}
            </div>
            <p className="shrink-0 text-slate-500">{h.changedBy || 'Unknown'} · {formatDateTime(h.at)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const categoryLabel = (c) => CATEGORY_LABELS[c] ?? c;

/** P6b-3: Admin adds a past payment from the paper file. It is marked Historical and raises no bill. */
export function HistoricalPaymentForm({ member, participantId, onDone }) {
  const [form, setForm] = useState({ paidDate: '', amount: '', year: '', purpose: '', receiptNo: '' });
  const [error, setError] = useState('');
  const add = useAddHistoricalPayment(member.id, participantId, {
    onSuccess: () => {
      setForm({ paidDate: '', amount: '', year: '', purpose: '', receiptNo: '' });
      onDone?.();
    },
  });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    if (!form.paidDate) return setError('Enter the payment date.');
    if (form.paidDate > todayDateOnly()) return setError('The payment date cannot be in the future.');
    if (!(Number(form.amount) > 0)) return setError('The amount must be greater than 0.');
    setError('');
    add.mutate({
      paidDate: form.paidDate,
      amount: Number(form.amount),
      year: form.year ? Number(form.year) : Number(form.paidDate.slice(0, 4)),
      purpose: form.purpose.trim() || null,
      receiptNo: form.receiptNo.trim() || null,
    });
  };
  return (
    <form onSubmit={submit} data-testid="historical-payment-form"
      className="glass grid gap-3 rounded-2xl p-4 sm:grid-cols-5 shadow-[inset_4px_0_0_#D9A021]">
      <p className="text-xs text-slate-600 sm:col-span-5 dark:text-slate-400">
        A past payment from the paper file. Marked <strong>Historical</strong>; it adds no bill and does not change Valid until or the status.
      </p>
      <div className="space-y-1"><Label htmlFor="hp-date">Payment date</Label>
        <DatePicker id="hp-date" max={todayDateOnly()} value={form.paidDate} onChange={set('paidDate')} /></div>
      <div className="space-y-1"><Label htmlFor="hp-amount">Amount (LKR)</Label>
        <Input id="hp-amount" type="number" min="0" step="0.01" value={form.amount} onChange={set('amount')} /></div>
      <div className="space-y-1"><Label htmlFor="hp-year">For year</Label>
        <Input id="hp-year" type="number" min="1900" value={form.year} onChange={set('year')} placeholder="Year of the date" /></div>
      <div className="space-y-1"><Label htmlFor="hp-purpose">Purpose</Label>
        <Input id="hp-purpose" autoCase={false} value={form.purpose} onChange={set('purpose')} placeholder="e.g. Annual fee" /></div>
      <div className="space-y-1"><Label htmlFor="hp-receipt">Receipt / reference</Label>
        <Input id="hp-receipt" autoCase={false} value={form.receiptNo} onChange={set('receiptNo')} /></div>
      {error && <p role="alert" className="text-sm text-rose-600 sm:col-span-5">{error}</p>}
      <div className="flex justify-end gap-2 sm:col-span-5">
        <Button type="button" variant="outline" size="sm" onClick={() => onDone?.()}>Cancel</Button>
        <LoadingButton type="submit" size="sm" loading={add.isPending}>Add historical payment</LoadingButton>
      </div>
    </form>
  );
}
