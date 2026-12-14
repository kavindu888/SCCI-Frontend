import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { History, Pencil, Users } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Chip } from '@/components/common/Chip';
import { LoadingButton } from '@/components/common/LoadingButton';
import { getFeeHistory, updateFee } from '@/api/fees.api';
import { FEE_SETTINGS_KEY, useFeeSettings } from '@/hooks/useAdminSettings';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { FEE_LINE_NAMES } from '@/lib/fees';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import PaymentStatusDialog from './PaymentStatusDialog';

const LIFE = 'LifeMember';
// History values are amounts, or the words Active / Inactive for the switch.
const amount = (v) => (v === null || v === undefined ? '-' : Number.isNaN(Number(v)) ? v : Number(v).toLocaleString('en-LK'));

function EditDialog({ line, onClose, onSaved }) {
  const life = line.code === LIFE;
  const [entrance, setEntrance] = useState(line.entranceFee ?? '');
  const [yearly, setYearly] = useState(line.yearlyFee ?? '');
  const [reason, setReason] = useState('');
  const [entranceActive, setEntranceActive] = useState(line.entranceActive);
  const [yearlyActive, setYearlyActive] = useState(line.yearlyActive ?? true);
  const save = useMutation({
    mutationFn: () => updateFee(line.code, { entranceFee: entrance === '' ? null : Number(entrance), yearlyFee: life || yearly === '' ? null : Number(yearly), reason: reason.trim() || null, entranceActive, yearlyActive: life ? null : yearlyActive }),
    onSuccess: onSaved,
  });
  const submit = (e) => {
    e.preventDefault();
    save.mutate();
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md" data-testid="fee-edit-dialog">
        <DialogHeader>
          <DialogTitle>{line.name}</DialogTitle>
          <DialogDescription>Change the fee.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <p className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
            Bills already issued keep their amount. New bills use these fees.
          </p>
          <div className="space-y-1">
            <Label htmlFor="fee-entrance">{life ? 'Life Membership fee (one time)' : 'Entrance fee (one time)'}</Label>
            <Input id="fee-entrance" type="number" min="0" step="0.01" required value={entrance} onChange={(e) => setEntrance(e.target.value)} />
          </div>
          {!life && (
            <div className="space-y-1">
              <Label htmlFor="fee-yearly">Yearly subscription</Label>
              <Input id="fee-yearly" type="number" min="0" step="0.01" required value={yearly} onChange={(e) => setYearly(e.target.value)} />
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
          <p className="text-[11px] text-slate-500">An active fee can be added with &quot;Add fee&quot;.</p>
          <div className="space-y-1">
            <Label htmlFor="fee-reason">Reason (optional)</Label>
            <Input id="fee-reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          {save.isError && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {save.error?.response?.data?.error?.message || 'The fee could not be saved.'}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <LoadingButton type="submit" loading={save.isPending}>Save</LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function HistoryDialog({ open, onOpenChange }) {
  const [line, setLine] = useState('');
  const query = useQuery({ queryKey: ['fees', 'history', line], queryFn: () => getFeeHistory(line), enabled: open });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto" data-testid="fee-history-dialog">
        <DialogHeader>
          <DialogTitle>Change history</DialogTitle>
          <DialogDescription>Every fee change, newest first.</DialogDescription>
        </DialogHeader>
        <select aria-label="Filter by category or club" className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs" value={line} onChange={(e) => setLine(e.target.value)}>
          <option value="">All categories and clubs</option>
          {Object.entries(FEE_LINE_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {query.isLoading && <p className="text-xs text-slate-500">Loading...</p>}
        {query.isError && <p role="alert" className="text-xs text-rose-600">The history could not be loaded.</p>}
        {query.data?.length === 0 && <p className="text-xs text-slate-500">No changes yet.</p>}
        <ul className="space-y-2">
          {(query.data ?? []).map((h) => (
            <li key={h.id} data-testid="fee-history-row" className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-bold">{h.lineName}</span>
                <span className="text-slate-500">{formatDateTime(h.changedAt)} by {h.changedBy}</span>
              </div>
              {h.changes.map((c) => (
                <p key={`${c.label}-${c.to}`}>{c.label}{['Active', 'Inactive'].includes(c.to) ? ':' : ''} {amount(c.from)} -&gt; {amount(c.to)}</p>
              ))}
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
  const { data, isLoading, isError, refetch } = useFeeSettings();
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
        <h3 className="text-base font-bold text-slate-900 dark:text-white">Fees</h3>
        <div className="flex gap-2">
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
      {editing && <EditDialog line={editing} onClose={() => setEditing(null)} onSaved={onSaved} />}
      <HistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} />
      <PaymentStatusDialog open={statusOpen} onOpenChange={setStatusOpen} />
    </div>
  );
}
