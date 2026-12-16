import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, Trash2 } from 'lucide-react';
import { askDialog } from '@/components/common/AppDialog';
import { Chip } from '@/components/common/Chip';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ParticipantPicker from '@/components/participants/ParticipantPicker';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useAddHandover, useRemoveHandover } from '@/hooks/useFamily';
import { formatDate } from '@/lib/formatters';
import DatePicker from '@/components/common/DatePicker';

// P8-4: business handover records. A record only: fees, approvals, numbers and ownership do not change.

/** Under the business on the giving participant's profile: "Handed over to B on <date>". */
export function HandoverNotes({ participantId, rows }) {
  const { isAdmin } = useCurrentUser();
  const remove = useRemoveHandover(participantId);
  if (!rows?.length) return null;
  const onRemove = async (h) => {
    const res = await askDialog({
      title: 'Remove handover record',
      message: `Remove the record "handed over to ${h.otherName} on ${formatDate(h.effectiveDate)}"? Nothing else changes.`,
      reason: 'optional',
      confirmLabel: 'Remove record',
      destructive: true,
    });
    if (res) remove.mutate({ handoverId: h.id, reason: res.reason });
  };
  return (
    <ul className="mt-1 space-y-1" data-testid="handover-notes">
      {rows.map((h) => (
        <li key={h.id} data-testid="handed-over" className="flex flex-wrap items-center gap-2 text-[11px]">
          <Chip tone="amber" icon="historical">
            Handed over to {h.otherName} on {formatDate(h.effectiveDate)}
          </Chip>
          <Link to={`/participants/${h.otherParticipantId}`} className="font-semibold text-[#2563EB] hover:underline">Open</Link>
          {h.note && <span className="text-slate-500">{h.note}</span>}
          {isAdmin() && (
            <button type="button" aria-label="Remove handover record" onClick={() => onRemove(h)} className="text-rose-500 cursor-pointer">
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** On the receiving participant's profile: "Taken over from A on <date>: <business>". */
export function TakenOverList({ rows }) {
  if (!rows?.length) return null;
  return (
    <section data-testid="taken-over" className="glass rounded-2xl p-4 mb-4 space-y-2">
      <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
        <ArrowRightLeft className="h-4 w-4 text-[#1BA3C6]" /> Businesses taken over
      </h4>
      <ul className="space-y-1.5">
        {rows.map((h) => (
          <li key={h.id} data-testid="taken-over-row" className="flex flex-wrap items-center gap-2 text-xs">
            <Chip tone="cyan" icon="historical">
              Taken over from {h.otherName} on {formatDate(h.effectiveDate)}: {h.businessName}
            </Chip>
            <Link to={`/participants/${h.otherParticipantId}`} className="font-semibold text-[#2563EB] hover:underline">Open</Link>
            {h.note && <span className="text-slate-500">{h.note}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Admin: record that this business was handed over to another participant. */
export function RecordHandover({ participantId, businessId }) {
  const { isAdmin } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState(null);
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const reset = () => {
    setOpen(false);
    setTo(null);
    setDate('');
    setNote('');
  };
  const add = useAddHandover(participantId, { onSuccess: reset });
  if (!isAdmin()) return null;
  if (!open) {
    return (
      <Button type="button" size="sm" variant="outline" data-testid="record-handover" onClick={() => setOpen(true)}>
        Record handover
      </Button>
    );
  }
  return (
    <div className="space-y-3 rounded-xl border border-[color:var(--glass-border)] p-3 max-w-md" data-testid="handover-form">
      <ParticipantPicker value={to} onChange={setTo} excludeId={participantId} label="Handed over to" testId="handover-picker" />
      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
        Effective date
        <DatePicker aria-label="Effective date" className="mt-1" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
        Note (optional)
        <Input aria-label="Handover note" maxLength={500} className="mt-1" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <p className="text-[11px] text-slate-500">A record only. Fees, approvals, numbers and ownership do not change.</p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={reset}>Cancel</Button>
        <Button
          type="button"
          size="sm"
          disabled={!to || !date || add.isPending}
          onClick={() => add.mutate({ businessId, toParticipantId: to.id, effectiveDate: date, note: note.trim() || undefined })}
        >
          Save handover
        </Button>
      </div>
    </div>
  );
}
