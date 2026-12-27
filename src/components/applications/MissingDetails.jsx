// Release 1.1: the checklist of an applicant or member, a tick or a cross per item. A missing item links to where it is entered.
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { getMissingDetails } from '@/api/participants.api';
import { cn } from '@/lib/utils';
import { checklistFixTarget } from '@/lib/checklist';

const LEVELS = { Mandatory: 'Mandatory', Required: 'Required', Warning: 'Warning', Optional: 'Optional' };

/** Documents and the details a decision needs; everything else is listed underneath. */
const IMPORTANT = ['photo', 'identity', 'br', 'proposer', 'reasons', 'personal', 'decision'];
export const isImportant = (item) => IMPORTANT.includes(item.key);

export function useMissingDetails(participantId) {
  return useQuery({
    queryKey: ['participant', participantId, 'missing-details'],
    queryFn: () => getMissingDetails(participantId),
    enabled: Boolean(participantId),
    staleTime: 0,
  });
}

export function ChecklistItems({ items, testId = 'missing-details-items', ...props }) {
  const groups = [
    ['Important', items.filter(isImportant)],
    ['Other details', items.filter((i) => !isImportant(i))],
  ].filter(([, list]) => list.length);
  return (
    <div className="space-y-3" data-testid={testId}>
      {groups.map(([title, list]) => (
        <div key={title} className="space-y-1.5">
          <h4 className={cn('text-[11px] font-bold uppercase tracking-wide', title === 'Important' ? 'text-rose-700 dark:text-rose-300' : 'text-slate-500 dark:text-slate-400')}>{title}</h4>
          <ItemList items={list} {...props} />
        </div>
      ))}
    </div>
  );
}

function ItemList({ items, participantId, applicationId, compact = false, idPrefix = '', returnTo }) {
  const [params] = useSearchParams();
  // On the participant page a link keeps the way back it arrived with.
  const back = returnTo ?? params.get('return');
  return (
    <ul className={cn('grid gap-2', !compact && 'md:grid-cols-2')}>
      {items.map((item) => {
        const inner = (
          <>
            {item.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Done" />
            ) : (
              <XCircle className={cn('mt-0.5 h-4 w-4 shrink-0', isImportant(item) ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400')} aria-label="Missing" />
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
            : !isImportant(item)
              ? 'border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10'
              : 'border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10',
        );
        return (
          <li key={`${item.key}-${item.businessProfileId ?? ''}-${item.label}`} data-testid={`${idPrefix}checklist-${item.key}`} data-ok={item.ok}>
            {item.ok ? (
              <div className={box}>{inner}</div>
            ) : (
              <Link to={checklistFixTarget(item.key, participantId, item.applicationId ?? applicationId, back)} className={cn(box, 'transition-shadow hover:shadow-sm')}>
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
export function MissingDetailsCard({ participantId, applicationId, testId = 'missing-details-card', idPrefix = '' }) {
  const query = useMissingDetails(participantId);
  const items = (query.data?.items ?? []).filter((i) => !i.ok);
  if (!items.length) return null;
  const urgent = items.filter(isImportant).length;
  return (
    <section
      data-testid={testId}
      aria-label="Missing details"
      className={cn('space-y-3 rounded-2xl border bg-white p-4 dark:bg-slate-900', urgent ? 'border-rose-400 dark:border-rose-500/40' : 'border-amber-300 dark:border-amber-500/30')}
    >
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
        Missing details{' '}
        <span className={cn('ml-1 rounded-full px-2 py-0.5 text-[11px]', urgent ? 'bg-rose-600 text-white' : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200')}>{items.length}</span>
      </h3>
      <ChecklistItems
        items={items}
        participantId={participantId}
        applicationId={applicationId}
        idPrefix={idPrefix}
        testId={testId === 'missing-details-card' ? 'missing-details-items' : `${testId}-items`}
      />
    </section>
  );
}
