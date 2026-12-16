import { cn } from '@/lib/utils';
import { NOT_CLASSIFIED } from '@/lib/scale';

const DOT = {
  Micro: 'bg-amber-500',
  Small: 'bg-emerald-500',
  Medium: 'bg-cyan-500',
  Large: 'bg-blue-500',
  'Extra Large': 'bg-purple-500',
};

const HINT = 'Enter the annual turnover and the number of employees.';

/** Read-only "Enterprise scale: Small (calculated)" with a one-line explanation below (and on hover). */
export default function ScaleBadge({ tier, explanation, manual = false, className }) {
  const note = manual ? 'Set by hand: recalculations do not change it.' : explanation || HINT;
  return (
    <div className={cn('space-y-1', className)} data-testid="scale-badge">
      <p
        title={note}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60 px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
      >
        <span className={cn('h-2.5 w-2.5 rounded-full', DOT[tier] ?? 'bg-slate-400')} aria-hidden />
        Enterprise scale: {tier || NOT_CLASSIFIED}{tier || manual ? ` (${manual ? 'set manually' : 'calculated'})` : ''}
      </p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400" data-testid="scale-explanation">{note}</p>
    </div>
  );
}
