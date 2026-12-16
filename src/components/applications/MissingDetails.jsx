// Release 1.1: the checklist of an applicant or member, a tick or a cross per item. A missing item links to where it is entered.
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { getMissingDetails } from '@/api/participants.api';
import { cn } from '@/lib/utils';
import { checklistTarget } from '@/lib/checklist';

const LEVELS = { Mandatory: 'Mandatory', Required: 'Required', Warning: 'Warning' };

export function ChecklistItems({ items, participantId, applicationId, testId = 'missing-details-items' }) {
  return (
    <ul className="grid gap-2 md:grid-cols-2" data-testid={testId}>
      {items.map((item) => {
        const inner = (
          <>
            {item.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Done" />
            ) : (
              <XCircle className={cn('mt-0.5 h-4 w-4 shrink-0', item.level === 'Warning' ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400')} aria-label="Missing" />
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                {item.label}
                {!item.ok && <span className="ml-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{LEVELS[item.level] ?? item.level}</span>}
              </span>
              <span className="block text-xs text-slate-600 dark:text-slate-300">{item.detail}</span>
            </span>
            {!item.ok && <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />}
          </>
        );
        const box = cn(
          'flex h-full items-start gap-2 rounded-lg border p-2.5',
          item.ok
            ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/25 dark:bg-emerald-500/5'
            : item.level === 'Warning'
              ? 'border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10'
              : 'border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10',
        );
        return (
          <li key={`${item.key}-${item.businessProfileId ?? ''}-${item.label}`} data-testid={`checklist-${item.key}`} data-ok={item.ok}>
            {item.ok ? (
              <div className={box}>{inner}</div>
            ) : (
              <Link to={checklistTarget(item.key, participantId, applicationId)} className={cn(box, 'transition-shadow hover:shadow-sm')}>
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** "Missing details" on the applicant / member details page. Nothing is shown when nothing is missing. */
export function MissingDetailsCard({ participantId, applicationId }) {
  const query = useQuery({
    queryKey: ['participant', participantId, 'missing-details'],
    queryFn: () => getMissingDetails(participantId),
    enabled: Boolean(participantId),
    staleTime: 0,
  });
  const items = (query.data?.items ?? []).filter((i) => !i.ok);
  if (!items.length) return null;
  return (
    <section data-testid="missing-details-card" aria-label="Missing details" className="space-y-3 rounded-2xl border border-amber-300 bg-white p-4 dark:border-amber-500/30 dark:bg-slate-900">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
        Missing details <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">{items.length}</span>
      </h3>
      <ChecklistItems items={items} participantId={participantId} applicationId={applicationId} />
    </section>
  );
}
