import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadingButton } from '@/components/common/LoadingButton';
import DatePicker from '@/components/common/DatePicker';
import { addFee, getFeeOptions } from '@/api/members.api';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { currentYear } from '@/lib/dates';

const label = 'block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1';
const control = 'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white';
const notice = 'rounded-xl border px-3 py-2 text-xs';
const amber = 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200';

function AddFeeForm({ memberId, onAdded, onShowRecord, onClose }) {
  const query = useQuery({ queryKey: ['member', memberId, 'fee-options'], queryFn: () => getFeeOptions(memberId), staleTime: 0, gcTime: 0 });
  const [type, setType] = useState('');
  const [year, setYear] = useState(null); // null: the suggested year of the chosen fee type
  const [dueDate, setDueDate] = useState(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [refused, setRefused] = useState(null); // { message, paymentId } from the server

  if (query.isLoading) return <p className="text-xs text-slate-500">Loading the fees…</p>;
  if (query.isError) {
    return <p role="alert" className="text-xs text-rose-600">{query.error?.response?.data?.error?.message || 'The fees could not be loaded.'}</p>;
  }
  const data = query.data;
  if (!data.options.length) {
    return <p className="text-xs text-slate-600 dark:text-slate-300" data-testid="add-fee-none">No fee applies to this member. A club affiliate needs a club enrolment first.</p>;
  }
  // First choice: the yearly subscription, else the first fee that is not already in the ledger.
  const usable = data.options.filter((o) => !o.blocked);
  const option = usable.find((o) => o.type === type)
    ?? usable.find((o) => o.yearly)
    ?? usable.find((o) => !o.existing.length)
    ?? usable[0];
  if (!option) return <p className="text-xs text-slate-600 dark:text-slate-300">No fee can be added for this member.</p>;

  const shownYear = year ?? String(option.defaultYear);
  const shownDue = dueDate ?? data.defaultDueDate;
  const existing = option.existing.find((e) => !option.yearly || e.year === Number(shownYear));
  const duplicate = existing
    ? { message: option.yearly ? `${option.label} for ${shownYear} is already in the ledger.` : `${option.label} is already in the ledger (${existing.year}).`, paymentId: existing.id }
    : refused?.paymentId ? refused : null;
  const yearAmount = option.amounts ? option.amounts[shownYear] ?? null : option.amount;
  const yearMissing = Boolean(data.feeYears) && !data.feeYears.includes(Number(shownYear));
  const configured = option.amounts ? yearAmount !== null && !yearMissing : option.configured;
  const notConfigured = yearMissing
    ? `No fee set for ${shownYear} in Settings. Add that fee year first.`
    : option.message || `Fee not configured in Settings for ${shownYear}.`;
  const covered = option.type === 'AnnualFee' && data.validUntil && Number(shownYear) < Number(data.validUntil.slice(0, 4));
  const choose = (value) => {
    setType(value);
    setYear(null);
    setRefused(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setRefused(null);
    try {
      const added = await addFee(memberId, { type: option.type, year: Number(shownYear), dueDate: shownDue, note: note.trim() || null });
      toast.success('Fee added to the ledger');
      onAdded(added);
    } catch (err) {
      const error = err?.response?.data?.error;
      setRefused({ message: error?.message || 'The fee could not be added.', paymentId: error?.paymentId });
      query.refetch();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" data-testid="add-fee-form">
      <div>
        <label className={label} htmlFor="add-fee-type">Fee type *</label>
        <select id="add-fee-type" className={control} value={option.type} onChange={(e) => choose(e.target.value)}>
          {data.options.map((o) => (
            <option key={o.type} value={o.type} disabled={Boolean(o.blocked)}>
              {o.label}{o.blocked ? ` (${o.blocked})` : !o.yearly && o.existing.length ? ' (already in the ledger)' : ''}
            </option>
          ))}
        </select>
        {data.isLifeMember && <p className="mt-1 text-[11px] text-slate-500">Life Members pay no yearly membership or Life Members Wing fee.</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="add-fee-year">Year *</label>
          <Input id="add-fee-year" type="number" required min={1900} max={currentYear() + 5} value={shownYear}
            onChange={(e) => { setYear(e.target.value); setRefused(null); }} className={control} />
        </div>
        <div>
          <label className={label} htmlFor="add-fee-due">Due date *</label>
          <DatePicker id="add-fee-due" required value={shownDue} onChange={(e) => setDueDate(e.target.value)} className={control} />
        </div>
      </div>

      {option.type === 'AnnualFee' && data.validUntil && (
        <p className={`text-[11px] ${covered ? 'text-amber-700 dark:text-amber-300 font-semibold' : 'text-slate-500'}`} data-testid="add-fee-validity">
          Valid until {formatDate(data.validUntil)}.{' '}
          {covered
            ? `The year ${shownYear} is already covered: paying it does not extend the membership.`
            : `Paying the subscription for ${data.validUntil.slice(0, 4)} or later renews the membership.`}
        </p>
      )}

      <div>
        <span className={label}>Amount (from Settings, Fee Matrix)</span>
        <p className={`${control} font-mono font-bold bg-slate-50 dark:bg-slate-800`} data-testid="add-fee-amount">
          {configured ? formatCurrency(yearAmount) : '-'}
        </p>
      </div>

      {!configured && (
        <p role="alert" className={`${notice} ${amber}`} data-testid="add-fee-not-configured">
          {notConfigured} <Link to="/admin/settings?tab=fees" className="underline font-semibold">Open the Fee Matrix</Link>
        </p>
      )}

      {duplicate && (
        <p role="alert" className={`${notice} ${amber}`} data-testid="add-fee-duplicate">
          {duplicate.message}{' '}
          <button type="button" className="underline font-semibold cursor-pointer" onClick={() => onShowRecord(duplicate.paymentId)}>
            Show the existing record
          </button>
        </p>
      )}
      {refused && !refused.paymentId && (
        <p role="alert" className="text-xs font-semibold text-rose-600" data-testid="add-fee-error">{refused.message}</p>
      )}

      <div>
        <label className={label} htmlFor="add-fee-note">Note (optional)</label>
        <Input id="add-fee-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className={control} />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
        <LoadingButton type="submit" size="sm" loading={saving} disabled={!configured || Boolean(existing)} data-testid="add-fee-save"
          className="bg-primary text-white">
          Add fee
        </LoadingButton>
      </div>
    </form>
  );
}

/** "Add fee": the only way a bill is created. The amount is the Fee Matrix amount and cannot be typed. */
export default function AddFeeDialog({ memberId, open, onOpenChange, onAdded, onShowRecord }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" data-testid="add-fee-dialog">
        <DialogHeader>
          <DialogTitle>Add fee</DialogTitle>
          <DialogDescription>The record is added as Due. Fees are never billed automatically.</DialogDescription>
        </DialogHeader>
        {open && (
          <AddFeeForm
            memberId={memberId}
            onClose={() => onOpenChange(false)}
            onAdded={(p) => { onOpenChange(false); onAdded?.(p); }}
            onShowRecord={(id) => { onOpenChange(false); onShowRecord?.(id); }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
