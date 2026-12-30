import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/common/Chip';
import DatePicker from '@/components/common/DatePicker';
import { apiErrorMessage } from '@/api/client';
import { getRatingHistory } from '@/api/stage3.api';
import { isoToDisplay, todayIso } from '@/lib/dates';
import { ratingOf } from '@/lib/rating';
import { changedRating, doneByText, EVENT_TITLES, HISTORY_FILTERS, yesNo } from '@/lib/ratingHistory';
import { cn } from '@/lib/utils';
import ReportButton from '@/reports/ReportButton';
import { ratingHistoryReport } from '@/reports/definitions/stage3Reports';
import { RatingBadge, RatingStars } from './RatingStars';

export const PAGE = 20;
const RED_TYPES = ['Blacklisted', 'BlockedAttempt', 'AdminOverride'];

const Value = ({ value }) => (ratingOf(value) ? <RatingStars value={value} /> : <RatingBadge value={value} />);
const Arrow = () => <ArrowRight className="h-3.5 w-3.5" aria-label="to" />;

/** The timeline dot: red for blacklist events, amber for corrections, blue for notes and Future leader, else the level. */
function dot(e) {
  if (RED_TYPES.includes(e.type)) return 'history-dot-red';
  if (e.type === 'Correction' || e.type === 'BlacklistRemoved') return 'history-dot-amber';
  if (e.type === 'NoteAdded' || e.type === 'FutureLeader') return 'history-dot-blue';
  return `history-dot-level rating-l${ratingOf(e.to)?.stars ?? 0}`;
}

export function HistoryEntry({ e, incomplete }) {
  const red = RED_TYPES.includes(e.type);
  const plainNote = e.type === 'NoteAdded' || e.type === 'FutureLeader';
  return (
    <li data-testid="rating-log-row" data-type={e.type} className="relative grid grid-cols-1 gap-1 pl-7 sm:grid-cols-[7.5rem_1fr] sm:gap-3">
      <span aria-hidden="true" data-testid="history-dot" className={cn('history-dot', dot(e))} />
      <p className="pt-3 text-xs font-bold text-slate-900 dark:text-white">
        {isoToDisplay(e.date)} <span className="font-medium text-slate-600 dark:text-slate-400">{e.time}</span>
      </p>
      <div className={cn('min-w-0 space-y-1.5 rounded-xl border px-4 py-3 text-xs text-slate-700 dark:text-slate-200', red ? 'history-card-red' : 'history-card')}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className={cn('text-[13px] font-bold', red ? 'history-red-text' : 'text-slate-900 dark:text-white')}>
            {EVENT_TITLES[e.type] ?? e.type}
            {incomplete && <span className="ml-2"><Chip tone="grey">Incomplete</Chip></span>}
            {e.correction && <span data-testid="mistake-fix" className="history-fix-tag">Mistake fix</span>}
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">{doneByText(e)}</p>
        </div>
        {changedRating(e) && e.to && (
          <div className="flex flex-wrap items-center gap-2">
            {e.from && <><Value value={e.from} /><Arrow /></>}
            <Value value={e.to} />
            {e.type === 'FirstRating' && ratingOf(e.to) && <span className="font-bold">{ratingOf(e.to).name}</span>}
          </div>
        )}
        {e.type === 'FutureLeader' && <p className="flex items-center gap-2 font-bold">Future leader: {yesNo(e.futureFrom)} <Arrow /> {yesNo(e.futureTo)}</p>}
        {e.note && e.note !== EVENT_TITLES[e.type] && <p className="break-words">{plainNote ? '' : 'Note: '}{e.note}</p>}
        {e.reason && <p className="break-words">Reason: {e.reason}</p>}
      </div>
    </li>
  );
}

/** The rating history of one member: filters, date range, export and the timeline. Lines are permanent: no edit, no delete. */
export default function RatingHistory({ participantId, name, incomplete }) {
  const [filters, setFilters] = useState({ type: 'all', from: '', to: '' });
  const [shown, setShown] = useState(PAGE);
  const { data, isError, error } = useQuery({
    queryKey: ['rating-history', participantId, filters, shown],
    queryFn: () => getRatingHistory(participantId, { ...filters, page: 1, pageSize: shown }),
    placeholderData: keepPreviousData,
  });
  const set = (patch) => { setFilters({ ...filters, ...patch }); setShown(PAGE); };
  const items = data?.items ?? [];
  const filtered = filters.type !== 'all' || filters.from || filters.to;

  return (
    <section aria-label="Rating history" className="space-y-3">
      <h4 className="text-sm font-bold text-slate-900 dark:text-white">Rating history</h4>
      <div className="flex flex-wrap items-end gap-3">
        <div role="group" aria-label="History filter" className="flex flex-wrap gap-1.5">
          {HISTORY_FILTERS.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filters.type === value} onClick={() => set({ type: value })}
              className={cn('rounded-full border px-3 py-1 text-[11px] font-bold', filters.type === value ? 'history-chip-on' : 'history-chip')}>
              {label}
            </button>
          ))}
        </div>
        <div className="w-36"><span aria-hidden="true" className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">From</span><DatePicker aria-label="From" value={filters.from} max={filters.to || todayIso()} onChange={(e) => set({ from: e.target.value })} /></div>
        <div className="w-36"><span aria-hidden="true" className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">To</span><DatePicker aria-label="To" value={filters.to} max={todayIso()} onChange={(e) => set({ to: e.target.value })} /></div>
        <div className="ml-auto">
          <ReportButton report={ratingHistoryReport} pageData={{ query: { participantId, ...filters }, name }} label="Export Excel / PDF" disabled={!data?.total} />
        </div>
      </div>
      {isError && <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>}
      {data && !items.length && (
        <p data-testid={filtered ? 'history-empty' : 'rating-empty'} className="py-4 text-center text-xs text-slate-600 dark:text-slate-400">
          {filtered ? 'No history for this filter' : 'No rating entries yet. The member is Unrated.'}
        </p>
      )}
      {items.length > 0 && (
        <ol data-testid="rating-log" className="history-line space-y-3">
          {items.map((e) => <HistoryEntry key={e.id} e={e} incomplete={incomplete?.has(e.id)} />)}
        </ol>
      )}
      {data && items.length < data.total && (
        <div className="text-center">
          <Button type="button" variant="outline" size="sm" onClick={() => setShown(shown + PAGE)}>Load more ({data.total - items.length} more)</Button>
        </div>
      )}
    </section>
  );
}
