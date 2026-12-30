import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, History, Pencil, Users } from 'lucide-react';
import DatePicker from '@/components/common/DatePicker';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Chip } from '@/components/common/Chip';
import { LoadingButton } from '@/components/common/LoadingButton';
import { addFeeYear, getFeeHistory, getFees, updateFee } from '@/api/fees.api';
import { FEE_SETTINGS_KEY } from '@/hooks/useAdminSettings';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { FEE_LINE_NAMES } from '@/lib/fees';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/formatters';
import PaymentStatusDialog from './PaymentStatusDialog';

const LIFE = 'LifeMember';
const select = 'h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs';
const APPROVERS = ['Board of Directors', 'Executive Committee', 'General Meeting (AGM)', 'Other'];
const emptyApproval = { approvedBy: '', approvedByOther: '', approverName: '', approverPosition: '', approvalDate: '', meetingNo: '', reason: '' };
const approvalComplete = (a) =>
  Boolean(a.approvedBy && (a.approvedBy !== 'Other' || a.approvedByOther.trim()) && a.approverName.trim() && a.approverPosition.trim() && a.approvalDate && a.reason.trim());
const approvalBody = (a) => ({
  approvedBy: a.approvedBy,
  approvedByOther: a.approvedBy === 'Other' ? a.approvedByOther.trim() : null,
  approverName: a.approverName.trim(),
  approverPosition: a.approverPosition.trim(),
  approvalDate: a.approvalDate,
  meetingNo: a.meetingNo.trim() || null,
});

/** The approval record that every amount change and every new fee year needs. */
function ApprovalFields({ value, onChange }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3" data-testid="fee-approval">
      <legend className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">Approval record</legend>
      <div className="space-y-1">
        <Label htmlFor="fee-approved-by">Approved by *</Label>
        <select id="fee-approved-by" className={select} required value={value.approvedBy} onChange={set('approvedBy')}>
          <option value="">Choose...</option>
          {APPROVERS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>
      {value.approvedBy === 'Other' && (
        <div className="space-y-1">
          <Label htmlFor="fee-approved-other">Who approved it *</Label>
          <Input id="fee-approved-other" autoCase={false} maxLength={200} required value={value.approvedByOther} onChange={set('approvedByOther')} />
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="fee-approver-name">Approver&apos;s name *</Label>
          <Input id="fee-approver-name" autoCase={false} maxLength={200} required value={value.approverName} onChange={set('approverName')} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="fee-approver-position">Approver&apos;s position *</Label>
          <Input id="fee-approver-position" autoCase={false} maxLength={200} required value={value.approverPosition} onChange={set('approverPosition')} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="fee-approval-date">Approval date *</Label>
          <DatePicker id="fee-approval-date" required value={value.approvalDate} onChange={set('approvalDate')} className={select} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="fee-meeting-no">Meeting number (optional)</Label>
          <Input id="fee-meeting-no" autoCase={false} maxLength={100} value={value.meetingNo} onChange={set('meetingNo')} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="fee-reason">Reason *</Label>
        <Input id="fee-reason" autoCase={false} maxLength={500} required value={value.reason} onChange={set('reason')} />
      </div>
    </fieldset>
  );
}

function AddYearDialog({ years, currentYear, onClose, onSaved }) {
  const [year, setYear] = useState(String(years.length ? Math.max(...years) + 1 : currentYear));
  const [approval, setApproval] = useState(emptyApproval);
  const save = useMutation({
    mutationFn: () => addFeeYear({ year: Number(year), reason: approval.reason.trim(), approval: approvalBody(approval) }),
    onSuccess: () => onSaved(Number(year)),
  });
  const exists = years.includes(Number(year));
  const previous = years.filter((y) => y < Number(year)).at(-1);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" data-testid="fee-year-dialog">
        <DialogHeader>
          <DialogTitle>Add fee year</DialogTitle>
          <DialogDescription>
            {previous ? `The new year starts with the amounts of ${previous}. Change them afterwards with Edit.` : 'The new year starts with no amounts. Set them afterwards with Edit.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="fee-new-year">Fee year *</Label>
            <Input id="fee-new-year" type="number" min="2000" max="2100" required value={year} onChange={(e) => setYear(e.target.value)} />
            {exists && <p className="text-[11px] font-semibold text-rose-600">The fee year {year} already exists.</p>}
          </div>
          <ApprovalFields value={approval} onChange={setApproval} />
          {save.isError && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {save.error?.response?.data?.error?.message || 'The fee year could not be added.'}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <LoadingButton type="submit" loading={save.isPending} disabled={exists || !year || !approvalComplete(approval)} data-testid="fee-year-save">Add fee year</LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
// History values are amounts, or the words Active / Inactive for the switch.
const amount = (v) => (v === null || v === undefined ? '-' : Number.isNaN(Number(v)) ? v : Number(v).toLocaleString('en-LK'));

function EditDialog({ line, year, onClose, onSaved }) {
  const life = line.code === LIFE;
  const [approval, setApproval] = useState(emptyApproval);
  const [entrance, setEntrance] = useState(line.entranceFee ?? '');
  const [yearly, setYearly] = useState(line.yearlyFee ?? '');
  const [entranceActive, setEntranceActive] = useState(line.entranceActive);
  const [yearlyActive, setYearlyActive] = useState(line.yearlyActive ?? true);
  const same = (value, stored) => (value === '' ? stored === null || stored === undefined : stored !== null && stored !== undefined && Number(value) === Number(stored));
  const amountsChanged = Boolean(year) && (!line.isSet ? entrance !== '' || yearly !== '' : !same(entrance, line.entranceFee) || (!life && !same(yearly, line.yearlyFee)));
  const save = useMutation({
    mutationFn: () => updateFee(line.code, {
      ...(amountsChanged
        ? { entranceFee: Number(entrance), yearlyFee: life ? null : Number(yearly), year, approval: approvalBody(approval) }
        : {}),
      reason: approval.reason.trim() || null,
      entranceActive,
      yearlyActive: life ? null : yearlyActive,
    }),
    onSuccess: onSaved,
  });
  const submit = (e) => {
    e.preventDefault();
    save.mutate();
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" data-testid="fee-edit-dialog">
        <DialogHeader>
          <DialogTitle>{line.name}{year ? ` - ${year}` : ''}</DialogTitle>
          <DialogDescription>{year ? `Change the fee for ${year}. A new amount needs its approval record.` : 'Add a fee year first to set amounts.'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <p className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
            Bills already issued keep their amount. New bills use these fees.
          </p>
          <div className="space-y-1">
            <Label htmlFor="fee-entrance">{life ? 'Life Membership fee (one time)' : 'Entrance fee (one time)'}</Label>
            <Input id="fee-entrance" type="number" min="0" step="0.01" required={amountsChanged} disabled={!year} value={entrance} onChange={(e) => setEntrance(e.target.value)} />
          </div>
          {!life && (
            <div className="space-y-1">
              <Label htmlFor="fee-yearly">Yearly subscription</Label>
              <Input id="fee-yearly" type="number" min="0" step="0.01" required={amountsChanged} disabled={!year} value={yearly} onChange={(e) => setYearly(e.target.value)} />
            </div>
          )}
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={entranceActive} onChange={(e) => setEntranceActive(e.target.checked)} />
            {life ? 'Life Membership fee active' : 'Entrance fee active'}
          </label>
          {!life && (
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={yearlyActive} onChange={(e) => setYearlyActive(e.target.checked)} />
              Yearly subscription active
            </label>
          )}
          <p className="text-[11px] text-slate-500">An active fee can be added with &quot;Add fee&quot;. Active / Inactive is the same for every year.</p>
          {amountsChanged ? (
            <ApprovalFields value={approval} onChange={setApproval} />
          ) : (
            <div className="space-y-1">
              <Label htmlFor="fee-switch-reason">Reason (optional)</Label>
              <Input id="fee-switch-reason" maxLength={500} value={approval.reason} onChange={(e) => setApproval({ ...approval, reason: e.target.value })} />
            </div>
          )}
          {save.isError && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {save.error?.response?.data?.error?.message || 'The fee could not be saved.'}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <LoadingButton type="submit" loading={save.isPending} disabled={amountsChanged && !approvalComplete(approval)}>Save</LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function HistoryDialog({ open, onOpenChange, years, initialYear }) {
  const [line, setLine] = useState('');
  const [chosen, setChosen] = useState(null);
  const year = chosen ?? initialYear ?? '';
  const query = useQuery({ queryKey: ['fees', 'history', line, year], queryFn: () => getFeeHistory(line, year), enabled: open });
  const matrix = useQuery({ queryKey: ['fees', 'matrix', year], queryFn: () => getFees(year), enabled: open && Boolean(year) });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto" data-testid="fee-history-dialog">
        <DialogHeader>
          <DialogTitle>Change history</DialogTitle>
          <DialogDescription>The amounts of the chosen year and every change to them, newest first.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select aria-label="Fee year" className={select} value={year} onChange={(e) => setChosen(e.target.value)}>
            {!years.length && <option value="">No fee year yet</option>}
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select aria-label="Filter by category or club" className={select} value={line} onChange={(e) => setLine(e.target.value)}>
            <option value="">All categories and clubs</option>
            {Object.entries(FEE_LINE_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        {matrix.data && (
          <table className="w-full text-xs" data-testid="fee-history-matrix">
            <caption className="pb-1 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">Fee matrix {year}</caption>
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-700">
                <th className="py-1.5 pr-2">Name</th><th className="py-1.5 pr-2">Entrance fee</th><th className="py-1.5">Yearly</th>
              </tr>
            </thead>
            <tbody>
              {matrix.data.lines.filter((l) => !line || l.code === line).map((l) => (
                <tr key={l.code} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-1.5 pr-2 font-semibold">{l.name}</td>
                  <td className="py-1.5 pr-2 tabular-nums">{l.isSet ? formatCurrency(l.entranceFee) : 'Not set'}</td>
                  <td className="py-1.5 tabular-nums">{!l.hasYearlyFee ? 'No yearly fee' : l.isSet ? formatCurrency(l.yearlyFee) : 'Not set'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {query.isLoading && <p className="text-xs text-slate-500">Loading...</p>}
        {query.isError && <p role="alert" className="text-xs text-rose-600">The history could not be loaded.</p>}
        {query.data?.length === 0 && <p className="text-xs text-slate-500">No changes yet.</p>}
        <ul className="space-y-2">
          {(query.data ?? []).map((h) => (
            <li key={h.id} data-testid="fee-history-row" className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-bold">{h.lineName}{h.year ? ` (${h.year})` : ''}</span>
                <span className="text-slate-500">{formatDateTime(h.changedAt)} by {h.changedBy}</span>
              </div>
              {h.changes.map((c) => (
                <p key={`${c.label}-${c.to}`}>{c.label}{['Active', 'Inactive'].includes(c.to) ? ':' : ''} {amount(c.from)} -&gt; {amount(c.to)}</p>
              ))}
              {h.approval && (
                <div className="mt-1 text-slate-600 dark:text-slate-300" data-testid="fee-history-approval">
                  <p>Approved by: {h.approval.approvedBy}</p>
                  <p>Approver: {h.approval.approverName}, {h.approval.approverPosition}</p>
                  <p>Approval date: {formatDate(h.approval.approvalDate)}{h.approval.meetingNo ? ` · Meeting ${h.approval.meetingNo}` : ''}</p>
                </div>
              )}
              {h.reason && <p className="text-slate-500">Reason: {h.reason}</p>}
              {h.effect && <p className="text-slate-500">{h.effect}</p>}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/** Admin Settings, Fees: 3 main categories and 4 clubs. */
export default function FeesPanel() {
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const [chosenYear, setChosenYear] = useState(null); // null: the server's default (the current year)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [...FEE_SETTINGS_KEY, chosenYear ?? 'current'],
    queryFn: () => getFees(chosenYear),
  });
  const years = data?.years ?? [];
  const year = years.includes(data?.year) ? data.year : null;
  const [addingYear, setAddingYear] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saved, setSaved] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const canEdit = user?.role === 'Admin';
  // A switch in the table saves at once; a reason can be given from Edit instead.
  const toggle = useMutation({
    mutationFn: ({ line, key }) => updateFee(line.code, { [key]: !line[key] }),
    onSuccess: (line) => onSaved(line),
  });

  const onSaved = (line) => {
    setEditing(null);
    setSaved(`${line.name} saved.`);
    queryClient.invalidateQueries({ queryKey: FEE_SETTINGS_KEY });
    queryClient.invalidateQueries({ queryKey: ['fees'] });
  };

  const feeSwitch = (l, key, what) => (
    <span className="mt-1.5 flex flex-col items-start gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={l[key]}
        aria-label={`${what} active: ${l.name}`}
        disabled={!canEdit || toggle.isPending}
        onClick={() => { setSaved(''); toggle.mutate({ line: l, key }); }}
        className="inline-flex items-center gap-2 cursor-pointer disabled:cursor-default"
      >
        <span className={`relative inline-block h-5 w-9 rounded-full transition-colors ${l[key] ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}>
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${l[key] ? 'left-[18px]' : 'left-0.5'}`} />
        </span>
        <span>{l[key] ? 'Active' : 'Inactive'}</span>
      </button>
      {!l[key] && <Chip tone="grey">Inactive - not charged</Chip>}
    </span>
  );

  const group = (id, title) => (
    <>
      <tr>
        <th colSpan={4} className="pt-4 pb-1 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</th>
      </tr>
      {(data?.lines ?? []).filter((l) => l.group === id).map((l) => (
        <tr key={l.code} data-testid={`fee-row-${l.code}`} className="border-b border-slate-100 dark:border-slate-800">
          <td className="py-2.5 px-3 font-semibold">
            {l.name}
          </td>
          <td className="py-2.5 px-3 tabular-nums">
            {l.code === LIFE && <span className="block text-[10px] text-slate-500">Life Membership fee (one time)</span>}
            <span className="block">{l.isSet ? formatCurrency(l.entranceFee) : 'Not set'}</span>
            {feeSwitch(l, 'entranceActive', l.code === LIFE ? 'Life Membership fee' : 'Entrance fee')}
          </td>
          <td className="py-2.5 px-3 tabular-nums">
            <span className="block">{!l.hasYearlyFee ? 'No yearly fee' : l.isSet ? formatCurrency(l.yearlyFee) : 'Not set'}</span>
            {l.hasYearlyFee && feeSwitch(l, 'yearlyActive', 'Yearly subscription')}
          </td>
          <td className="py-2.5 px-3 text-right">
            {canEdit && (
              <Button type="button" variant="outline" size="sm" className="gap-1 text-xs" aria-label={`Edit ${l.name}`} onClick={() => { setSaved(''); setEditing(l); }}>
                <Pencil className="h-3 w-3" /> Edit
              </Button>
            )}
          </td>
        </tr>
      ))}
    </>
  );

  return (
    <div className="rounded-2xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 p-5 space-y-3" data-testid="fees-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Fees</h3>
          {years.length > 0 && (
            <label className="flex items-center gap-2 text-xs font-semibold">
              Fee year
              <select data-testid="fee-year-select" className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs" value={data.year} onChange={(e) => { setSaved(''); setChosenYear(Number(e.target.value)); }}>
                {!years.includes(data.year) && <option value={data.year}>{data.year} (not added)</option>}
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && data && (
            <Button type="button" variant="outline" size="sm" className="gap-1.5" data-testid="fee-add-year" onClick={() => { setSaved(''); setAddingYear(true); }}>
              <CalendarPlus className="h-3.5 w-3.5" /> Add fee year
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setHistoryOpen(true)}>
            <History className="h-3.5 w-3.5" /> Change history
          </Button>
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setStatusOpen(true)}>
            <Users className="h-3.5 w-3.5" /> Payment status
          </Button>
        </div>
      </div>
      {saved && <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">{saved}</p>}
      {toggle.isError && (
        <p role="alert" className="text-xs font-semibold text-rose-600">
          {toggle.error?.response?.data?.error?.message || 'The switch could not be saved.'}
        </p>
      )}
      {data && !year && (
        <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-200" data-testid="fee-year-missing">
          No fee set for {data.year} in Settings. Add that fee year first.
        </p>
      )}
      {isError && (
        <p role="alert" className="text-xs text-rose-600">
          The fees could not be loaded. <button type="button" className="underline" onClick={() => refetch()}>Try again</button>
        </p>
      )}
      {isLoading ? (
        <p className="text-xs text-slate-500">Loading...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-slate-800 dark:text-slate-200">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-700">
                <th className="py-2 px-3">Name</th>
                <th className="py-2 px-3">Entrance fee (one time)</th>
                <th className="py-2 px-3">Yearly subscription</th>
                <th className="py-2 px-3 text-right">Edit</th>
              </tr>
            </thead>
            <tbody>
              {group('Main', 'Main categories')}
              {group('Club', 'Clubs')}
            </tbody>
          </table>
        </div>
      )}
      {editing && <EditDialog line={editing} year={year} onClose={() => setEditing(null)} onSaved={onSaved} />}
      {addingYear && (
        <AddYearDialog years={years} currentYear={data.currentYear} onClose={() => setAddingYear(false)}
          onSaved={(y) => {
            setAddingYear(false);
            setChosenYear(y);
            setSaved(`Fee year ${y} added.`);
            queryClient.invalidateQueries({ queryKey: FEE_SETTINGS_KEY });
            queryClient.invalidateQueries({ queryKey: ['fees'] });
          }} />
      )}
      {historyOpen && <HistoryDialog open onOpenChange={setHistoryOpen} years={years} initialYear={year ?? years.at(-1)} />}
      <PaymentStatusDialog open={statusOpen} onOpenChange={setStatusOpen} />
    </div>
  );
}
