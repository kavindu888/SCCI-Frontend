import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { History, Pencil, Search, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormDialog } from '@/components/common/FormDialog';
import { BlacklistCheck } from '@/components/ratings/Blacklist';
import DatePicker from '@/components/common/DatePicker';
import { apiErrorMessage } from '@/api/client';
import { useDebounce } from '@/hooks/useDebounce';
import { todayIso } from '@/lib/dates';
import {
  createServiceRecord, entryHistory, findRecipientByNic, getServiceCatalog, removeEntry, saveMemberEntry, searchServiceAccounts,
  updateServiceRecord,
} from '@/api/services.api';
import { CONTRIBUTION_TYPES, PAYMENT_METHODS, lkr } from '@/lib/services';

export const inputClass =
  'w-full h-9 rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white';
const areaClass = `${inputClass} h-auto py-2`;

export function Field({ label, required, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </span>
      {children}
    </label>
  );
}

// DatePicker has its own input, so it takes its label directly instead of being wrapped in one.
function DateField({ label, value, onChange, required = true }) {
  return (
    <div className="space-y-1">
      <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
        {label}{required && <span className="text-rose-600"> *</span>}
      </span>
      <DatePicker aria-label={label} value={value} max={todayIso()} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function useServiceCatalog() {
  return useQuery({ queryKey: ['service-catalog'], queryFn: getServiceCatalog });
}

function useSave(close) {
  const queryClient = useQueryClient();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (action, done) => {
    setBusy(true);
    setError('');
    try {
      await action();
      toast.success(done);
      await queryClient.invalidateQueries();
      close();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return { error, setError, busy, run };
}

function Footer({ error, busy, close, label }) {
  return (
    <>
      {error && <p role="alert" data-testid="service-form-error" className="text-xs font-semibold text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={close}>Cancel</Button>
        <Button type="submit" size="sm" disabled={busy}>{busy ? 'Saving…' : label}</Button>
      </div>
    </>
  );
}

// Service records still need a reason; contributions and other income are record-only, so theirs is optional.
function ReasonField({ value, onChange, required = false }) {
  return (
    <Field label={required ? 'Reason for the change' : 'Reason for the change (optional)'} required={required}>
      <input className={inputClass} maxLength={500} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Kept in the history" />
    </Field>
  );
}

function AccountPicker({ value, onChange }) {
  const [text, setText] = useState('');
  const search = useDebounce(text.trim(), 300);
  const { data = [], isFetching } = useQuery({
    queryKey: ['service-accounts', search],
    queryFn: () => searchServiceAccounts(search),
    enabled: !value && search.length >= 2,
  });
  if (value) {
    return (
      <div data-testid="service-person" className="flex items-center justify-between gap-2 rounded-xl border border-[color:var(--glass-border)] px-3 py-2 text-sm">
        <span className="min-w-0 break-words">
          <span className="font-semibold text-slate-900 dark:text-white">{value.name}</span>
          {value.number && <span className="ml-2 text-xs text-slate-500">{value.number}</span>}
        </span>
        {!value.fixed && (
          <button type="button" aria-label="Choose another person" onClick={() => onChange(null)} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
        <input aria-label="Search member" className={`${inputClass} pl-9`} placeholder="Search by name, number or NIC" value={text}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
      </div>
      {search.length >= 2 && (
        <ul data-testid="service-person-results" className="max-h-44 overflow-y-auto rounded-xl border border-[color:var(--glass-border)]">
          {data.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => onChange(a)} className="block w-full px-3 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800">
                <span className="font-semibold text-slate-900 dark:text-white">{a.name}</span>
                <span className="ml-2 text-slate-500">{[a.number, a.nic].filter(Boolean).join(' · ')}</span>
              </button>
            </li>
          ))}
          {!data.length && !isFetching && <li className="px-3 py-2 text-xs text-slate-500">No account matches.</li>}
        </ul>
      )}
    </div>
  );
}

const emptyRecipient = { fullName: '', nic: '', mobile: '', organisation: '', email: '', address: '', district: '' };

function ServiceRecordForm({ record, account, close }) {
  const { data: catalog = [] } = useServiceCatalog();
  const { error, setError, busy, run } = useSave(close);
  const [kind, setKind] = useState('member');
  const [person, setPerson] = useState(account ? { ...account, fixed: true } : null);
  const [recipient, setRecipient] = useState(emptyRecipient);
  const [reused, setReused] = useState(false);
  const [categoryId, setCategoryId] = useState(record?.categoryId ?? '');
  const [serviceTypeId, setServiceTypeId] = useState(record?.serviceTypeId ?? '');
  const [dateGiven, setDateGiven] = useState(record?.dateGiven ?? todayIso());
  const [description, setDescription] = useState(record?.description ?? '');
  const [isPaid, setIsPaid] = useState(record?.isPaid ?? false);
  const [amount, setAmount] = useState(record?.amount ?? '');
  const [paymentDate, setPaymentDate] = useState(record?.paymentDate ?? todayIso());
  const [paymentMethod, setPaymentMethod] = useState(record?.paymentMethod ?? '');
  const [receiptNo, setReceiptNo] = useState(record?.receiptNo ?? '');
  const [reason, setReason] = useState('');

  // A hidden category or service is not offered, except the one this record already has.
  const categories = catalog.filter((c) => c.isActive || c.id === record?.categoryId);
  const services = (categories.find((c) => c.id === categoryId)?.services ?? []).filter((s) => s.isActive || s.id === record?.serviceTypeId);

  const lookUpNic = async () => {
    if (!recipient.nic.trim()) return;
    try {
      const { recipient: found } = await findRecipientByNic(recipient.nic);
      setReused(Boolean(found));
      if (found) {
        setRecipient((now) => Object.fromEntries(Object.keys(emptyRecipient).map((k) => [k, k === 'nic' ? now.nic : now[k] || found[k] || ''])));
      }
    } catch {
      setReused(false);
    }
  };
  const set = (key) => (e) => setRecipient((now) => ({ ...now, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    if (!record && kind === 'member' && !person) return setError('Choose the member.');
    if (!serviceTypeId) return setError('Choose the category and the service.');
    const body = {
      serviceTypeId, dateGiven: dateGiven || null, description, isPaid,
      amount: isPaid && amount !== '' ? Number(amount) : null,
      paymentDate: isPaid ? paymentDate || null : null,
      paymentMethod: isPaid ? paymentMethod : null,
      receiptNo: isPaid ? receiptNo : null,
    };
    if (record) return run(() => updateServiceRecord(record.id, { ...body, reason }), 'Service record updated.');
    const who = kind === 'member' ? { participantId: person.id } : { recipient };
    return run(() => createServiceRecord({ ...body, ...who }), 'Service record added.');
  };

  return (
    <form onSubmit={submit} className="space-y-3" data-testid="service-record-form" noValidate>
      {record ? (
        <AccountPicker value={{ name: record.person, number: record.number || record.nic, fixed: true }} />
      ) : (
        <>
          {!account && (
            <div role="group" aria-label="Who was the service given to" className="grid grid-cols-2 gap-2">
              {[['member', 'Member'], ['nonmember', 'Non-member']].map(([value, label]) => (
                <Button key={value} type="button" size="sm" variant={kind === value ? 'default' : 'outline'} aria-pressed={kind === value}
                  onClick={() => { setKind(value); setError(''); }}>
                  {label}
                </Button>
              ))}
            </div>
          )}
          {kind === 'member' ? (
            <AccountPicker value={person} onChange={setPerson} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="NIC or passport" required>
                <input className={inputClass} maxLength={50} value={recipient.nic} onChange={set('nic')} onBlur={lookUpNic} />
              </Field>
              <Field label="Full name of the person" required>
                <input className={inputClass} maxLength={200} value={recipient.fullName} onChange={set('fullName')} />
              </Field>
              <Field label="Mobile" required>
                <input className={inputClass} maxLength={50} value={recipient.mobile} onChange={set('mobile')} />
              </Field>
              <Field label="Organisation (optional)">
                <input className={inputClass} maxLength={200} value={recipient.organisation} onChange={set('organisation')} />
              </Field>
              <Field label="Email (optional)">
                <input className={inputClass} maxLength={200} value={recipient.email} onChange={set('email')} />
              </Field>
              <Field label="District (optional)">
                <input className={inputClass} maxLength={100} value={recipient.district} onChange={set('district')} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address (optional)">
                  <input className={inputClass} maxLength={500} value={recipient.address} onChange={set('address')} />
                </Field>
              </div>
              {reused && <p data-testid="service-recipient-reused" className="text-[11px] text-slate-600 dark:text-slate-300 sm:col-span-2">This NIC or passport is already recorded. The service will be added to the same person.</p>}
            </div>
          )}
        </>
      )}

      {!record && (
        <BlacklistCheck participantId={kind === 'member' ? person?.id : ''} nic={kind === 'member' ? '' : recipient.nic} name={kind === 'member' ? '' : recipient.fullName}
          onCancel={() => { setPerson(account ? { ...account, fixed: true } : null); setRecipient(emptyRecipient); }} />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Category" required>
          <select className={inputClass} value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setServiceTypeId(''); }}>
            <option value="">Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Service" required>
          <select className={inputClass} value={serviceTypeId} disabled={!categoryId} onChange={(e) => setServiceTypeId(e.target.value)}>
            <option value="">Choose…</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
      </div>
      <DateField label="Date given" value={dateGiven} onChange={setDateGiven} />
      <Field label="Description">
        <textarea className={areaClass} rows={2} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <div role="group" aria-label="Free or paid" className="grid grid-cols-2 gap-2">
        {[[false, 'Free'], [true, 'Paid']].map(([value, label]) => (
          <Button key={label} type="button" size="sm" variant={isPaid === value ? 'default' : 'outline'} aria-pressed={isPaid === value} onClick={() => setIsPaid(value)}>
            {label}
          </Button>
        ))}
      </div>
      {isPaid && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Amount (LKR)" required>
            <input className={inputClass} type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <DateField label="Payment date" value={paymentDate} onChange={setPaymentDate} />
          <Field label="Payment method" required>
            <select className={inputClass} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="">Choose…</option>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Receipt / reference no.">
            <input className={inputClass} maxLength={100} value={receiptNo} onChange={(e) => setReceiptNo(e.target.value)} />
          </Field>
          <p className="text-[11px] text-slate-500 sm:col-span-2">A paid service is also listed under Other income. It does not change the Billing &amp; Ledger.</p>
        </div>
      )}
      {record && <ReasonField required value={reason} onChange={setReason} />}
      <Footer error={error} busy={busy} close={close} label={record ? 'Save changes' : 'Add service record'} />
    </form>
  );
}

/** `record` = edit that record; `account` = add one for that account; neither = add, choosing the person. */
export function ServiceRecordDialog({ open, onOpenChange, record, account }) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={record ? 'Edit service record' : 'Add service record'} description="Past dates are allowed, so older services can be entered.">
      {(close) => <ServiceRecordForm record={record} account={account} close={close} />}
    </FormDialog>
  );
}

function ContributionForm({ participantId, entry, close }) {
  const { error, busy, run } = useSave(close);
  const [type, setType] = useState(entry?.type ?? '');
  const [date, setDate] = useState(entry?.date ?? todayIso());
  const [description, setDescription] = useState(entry?.description ?? '');
  const [value, setValue] = useState(entry?.value ?? '');
  const [reason, setReason] = useState('');
  const submit = (e) => {
    e.preventDefault();
    run(() => saveMemberEntry(participantId, 'contributions', entry?.id, {
      type, date: date || null, description, value: value === '' ? null : Number(value), reason,
    }), entry ? 'Contribution updated.' : 'Contribution added.');
  };
  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <p className="text-[11px] text-slate-500">Nothing here is mandatory, but enter at least one thing.</p>
      <Field label="Type">
        <select className={inputClass} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Choose…</option>
          {CONTRIBUTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </Field>
      <DateField label="Date" required={false} value={date} onChange={setDate} />
      <Field label="Description">
        <textarea className={areaClass} rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <Field label="Value in LKR (optional)">
        <input className={inputClass} type="number" min="0" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
      {entry && <ReasonField value={reason} onChange={setReason} />}
      <Footer error={error} busy={busy} close={close} label={entry ? 'Save changes' : 'Add contribution'} />
    </form>
  );
}

export function ContributionDialog({ open, onOpenChange, participantId, entry }) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={entry ? 'Edit contribution' : 'Add contribution'} description="What the member did for the chamber.">
      {(close) => <ContributionForm participantId={participantId} entry={entry} close={close} />}
    </FormDialog>
  );
}

function IncomeForm({ participantId, entry, close }) {
  const { error, busy, run } = useSave(close);
  const [form, setForm] = useState({
    source: entry?.source ?? '', date: entry?.date ?? todayIso(), amount: entry?.amount ?? '',
    method: entry?.method ?? '', receiptNo: entry?.receiptNo ?? '', note: entry?.note ?? '', reason: '',
  });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    run(() => saveMemberEntry(participantId, 'other-income', entry?.id, {
      ...form, date: form.date || null, amount: form.amount === '' ? null : Number(form.amount),
    }), entry ? 'Income entry updated.' : 'Income entry added.');
  };
  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <p className="text-[11px] text-slate-500">Nothing here is mandatory, but enter at least one thing.</p>
      <Field label="Source">
        <input className={inputClass} maxLength={200} list="other-income-sources" placeholder="Event, Sponsorship, Other…" value={form.source} onChange={set('source')} />
        <datalist id="other-income-sources">
          <option value="Event" /><option value="Sponsorship" /><option value="Other" />
        </datalist>
      </Field>
      <DateField label="Date" required={false} value={form.date} onChange={(date) => setForm({ ...form, date })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount (LKR)">
          <input className={inputClass} type="number" min="0" step="0.01" value={form.amount} onChange={set('amount')} />
        </Field>
        <Field label="Payment method">
          <select className={inputClass} value={form.method} onChange={set('method')}>
            <option value="">Choose…</option>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Receipt no.">
        <input className={inputClass} maxLength={100} value={form.receiptNo} onChange={set('receiptNo')} />
      </Field>
      <Field label="Note">
        <textarea className={areaClass} rows={2} maxLength={2000} value={form.note} onChange={set('note')} />
      </Field>
      {entry && <ReasonField value={form.reason} onChange={(reason) => setForm({ ...form, reason })} />}
      <Footer error={error} busy={busy} close={close} label={entry ? 'Save changes' : 'Add income'} />
    </form>
  );
}

export function IncomeDialog({ open, onOpenChange, participantId, entry }) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={entry ? 'Edit other income' : 'Add other income'} description="Recorded only. It does not change the Billing & Ledger, Outstanding or the member's status.">
      {(close) => <IncomeForm participantId={participantId} entry={entry} close={close} />}
    </FormDialog>
  );
}

function RemoveForm({ base, close, required = false }) {
  const { error, busy, run } = useSave(close);
  const [reason, setReason] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => removeEntry(base, reason), 'Removed.'); }} className="space-y-3" noValidate>
      <Field label={required ? 'Reason for removing' : 'Reason for removing (optional)'} required={required}>
        <input className={inputClass} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <Footer error={error} busy={busy} close={close} label="Remove" />
    </form>
  );
}

const when = (iso) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });

function HistoryList({ base }) {
  const { data = [], isLoading, isError, error } = useQuery({ queryKey: ['service-history', base], queryFn: () => entryHistory(base) });
  if (isLoading) return <p className="text-xs text-slate-500">Loading history…</p>;
  if (isError) return <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>;
  if (!data.length) return <p className="text-xs text-slate-500">No history.</p>;
  return (
    <ol data-testid="service-history" className="space-y-2">
      {data.map((h) => (
        <li key={h.id} className="rounded-xl border border-[color:var(--glass-border)] p-2.5 text-xs">
          <p className="font-semibold text-slate-900 dark:text-white">{h.action} · {when(h.changedAt)} · {h.changedBy}</p>
          {h.reason && <p className="mt-1 text-slate-600 dark:text-slate-300">Reason: {h.reason}</p>}
          {h.changes.map((c) => (
            <p key={c.field} className="mt-1 break-words text-slate-600 dark:text-slate-300">
              {c.field}: {c.old || '(empty)'} → {c.new || '(empty)'}
            </p>
          ))}
        </li>
      ))}
    </ol>
  );
}

const iconButton = 'rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800';

/** Edit / history / remove buttons of one row, with the history and remove dialogs. `base` is the entry's API path. */
export function RowTools({ base, label, canManage, onEdit }) {
  const [dialog, setDialog] = useState(null); // 'history' | 'remove'
  return (
    <span className="inline-flex items-center gap-0.5">
      {canManage && <button type="button" className={iconButton} aria-label={`Edit ${label}`} title="Edit" onClick={onEdit}><Pencil className="h-3.5 w-3.5" /></button>}
      <button type="button" className={iconButton} aria-label={`History of ${label}`} title="History" onClick={() => setDialog('history')}><History className="h-3.5 w-3.5" /></button>
      {canManage && <button type="button" className={`${iconButton} hover:text-rose-600`} aria-label={`Remove ${label}`} title="Remove" onClick={() => setDialog('remove')}><Trash2 className="h-3.5 w-3.5" /></button>}
      {dialog === 'history' && (
        <FormDialog open onOpenChange={() => setDialog(null)} title="History" description={label}>
          {() => <HistoryList base={base} />}
        </FormDialog>
      )}
      {dialog === 'remove' && (
        <FormDialog open onOpenChange={() => setDialog(null)} title="Remove" description={`${label} will no longer be listed. The reason is kept in the history.`}>
          {(close) => <RemoveForm base={base} close={close} required={base.startsWith('/service-records')} />}
        </FormDialog>
      )}
    </span>
  );
}

export { lkr };
