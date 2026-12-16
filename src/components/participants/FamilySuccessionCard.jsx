import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Users } from 'lucide-react';
import { askDialog } from '@/components/common/AppDialog';
import { Chip } from '@/components/common/Chip';
import { Button } from '@/components/ui/button';
import ParticipantPicker from '@/components/participants/ParticipantPicker';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useAddLink, useLinks, useRemoveLink } from '@/hooks/useFamily';

// P8-3: "Family & succession". A record only: it never changes fees, approvals, member numbers or business ownership.
const RELATIONS = ['Father', 'Mother', 'Son', 'Daughter', 'Spouse', 'Sibling', 'Other'];

export default function FamilySuccessionCard({ participant }) {
  const { isAdmin } = useCurrentUser();
  const admin = isAdmin();
  const { data: links = [] } = useLinks(participant.id);
  const [adding, setAdding] = useState(false);
  const [other, setOther] = useState(null);
  const [relation, setRelation] = useState('Son');
  const [successor, setSuccessor] = useState(false);
  const reset = () => {
    setAdding(false);
    setOther(null);
    setRelation('Son');
    setSuccessor(false);
  };
  const add = useAddLink(participant.id, { onSuccess: reset });
  const remove = useRemoveLink(participant.id);

  const onRemove = async (l) => {
    const res = await askDialog({
      title: 'Remove family link',
      message: `Remove the link "${l.label}: ${l.otherName}"? It disappears from both profiles.`,
      reason: 'optional',
      confirmLabel: 'Remove link',
      destructive: true,
    });
    if (res) remove.mutate({ linkId: l.id, reason: res.reason });
  };

  return (
    <section data-testid="family-card" className="glass rounded-2xl p-5 space-y-3 mb-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Users className="h-4 w-4 text-[#2563EB]" /> Family &amp; succession
        </h3>
        {admin && !adding && (
          <Button type="button" size="sm" variant="outline" onClick={() => setAdding(true)}>
            Add link
          </Button>
        )}
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">A record only. It does not change fees, approvals, member numbers or business ownership.</p>

      {links.length === 0 && !adding && <p className="text-xs text-slate-500" data-testid="family-empty">No family links recorded.</p>}
      <ul className="divide-y divide-[color:var(--glass-border)]">
        {links.map((l) => (
          <li key={l.id} data-testid="family-link" className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span className="flex flex-wrap items-center gap-2">
              <Chip tone="blue" data-testid="family-label">{l.label}</Chip>
              <span className="font-semibold text-slate-900 dark:text-white">{l.otherName}</span>
              <span className="font-mono text-xs text-slate-500">{l.otherCode}</span>
              {l.isNextSuccessor && <Chip tone="amber">Next successor</Chip>}
            </span>
            <span className="flex items-center gap-2">
              <Link to={`/participants/${l.otherParticipantId}`} className="text-xs font-semibold text-[#2563EB] hover:underline">
                Open
              </Link>
              {admin && (
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-rose-500" aria-label={`Remove link ${l.otherName}`} onClick={() => onRemove(l)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>

      {admin && adding && (
        <div className="space-y-3 rounded-xl border border-[color:var(--glass-border)] p-3" data-testid="family-add-form">
          <ParticipantPicker value={other} onChange={setOther} excludeId={participant.id} label="Linked participant" testId="family-picker" />
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            The linked participant is this participant&apos;s
            <select
              aria-label="Relation"
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            >
              {RELATIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={successor} onChange={(e) => setSuccessor(e.target.checked)} /> Next successor
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={reset}>Cancel</Button>
            <Button
              type="button"
              size="sm"
              disabled={!other || add.isPending}
              onClick={() => add.mutate({ relatedParticipantId: other.id, relation, isNextSuccessor: successor })}
            >
              Save link
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
