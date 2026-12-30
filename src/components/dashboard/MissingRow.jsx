import { Link } from 'react-router-dom';
import { Chip } from '@/components/common/Chip';
import { checklistTarget } from '@/lib/checklist';

/** One person of the Missing details list: name + number, stage, a chip per missing item (each links to where it is entered). */
export default function MissingRow({ row: r }) {
  return (
    <li data-testid="missing-details-row" data-stage={r.stage} className="flex flex-wrap items-start justify-between gap-2 py-2.5 text-xs">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div>
          <Link to={`/participants/${r.participantId}`} className="font-bold text-slate-900 hover:text-[#2563EB] dark:text-white">{r.name}</Link>
          <span className="ml-2 font-mono text-[10px] text-slate-500">{r.number}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip tone="blue">{r.stage}</Chip>
          {r.blocked && <span data-testid="missing-blocked"><Chip tone="red">Blocked: missing documents</Chip></span>}
          {r.items.map((i) => (
            <Link key={i.key + (i.businessProfileId ?? '')} data-testid="missing-chip" data-chip={i.chip} to={checklistTarget(i.key, r.participantId, r.applicationId)} title={i.label}>
              <Chip tone="amber">{i.chip}</Chip>
            </Link>
          ))}
        </div>
      </div>
    </li>
  );
}

/** Count per missing item; clicking one filters the list. `counts` is [{ chip, count }]. */
export function MissingCounts({ counts, selected = [], onToggle }) {
  return (
    <div className="flex flex-wrap gap-1.5" data-testid="missing-counts">
      {counts.map((c) => {
        const on = selected.includes(c.chip);
        return (
          <button key={c.chip} type="button" data-testid="missing-count" data-chip={c.chip} aria-pressed={on} onClick={() => onToggle?.(c.chip)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${on ? 'border-[#2563EB] bg-[#2563EB]/15 text-[#1B3E9C] dark:text-sky-300' : 'border-[color:var(--glass-border)] text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'}`}>
            {c.chip}: {c.count}
          </button>
        );
      })}
    </div>
  );
}
