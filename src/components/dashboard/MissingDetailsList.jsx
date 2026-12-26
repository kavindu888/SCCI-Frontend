// Release 1.1: applications and members with missing checklist items, filterable, 5 per page. "View all" opens the full page.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import client from '@/api/client';
import Pager from '@/components/common/Pager';
import { useDebounce } from '@/hooks/useDebounce';
import { MISSING_STAGES, MISSING_TYPES } from '@/lib/stage3';
import { DashCard, DashboardEmpty } from './DashboardStates';
import MissingRow from './MissingRow';

const PAGE_SIZE = 5;
const noFilters = { search: '', stage: '', type: '', item: '' };
const selectClass = 'h-8 rounded-lg border border-[color:var(--glass-border)] bg-transparent px-2 text-xs font-medium text-slate-700 dark:text-slate-200';

export default function MissingDetailsList() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(noFilters);
  const search = useDebounce(filters.search.trim(), 300);
  const active = Boolean(search || filters.stage || filters.type || filters.item);
  const params = { items: filters.item, stage: filters.stage, type: filters.type, search };
  const query = useQuery({
    queryKey: ['dashboard', 'missing-details', page, params],
    queryFn: () => client.get('/dashboard/missing-details', { params: { ...params, page, pageSize: PAGE_SIZE } }).then((r) => r.data),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
  const data = query.data;
  const set = (patch) => { setFilters({ ...filters, ...patch }); setPage(1); };
  return (
    <DashCard
      testId="missing-details-list"
      title={data ? `Missing details (${data.overall ?? data.total})` : 'Missing details'}
      subtitle="Open applications and current members with a missing document or detail"
      actions={<Link to="/missing-details" data-testid="missing-view-all" className="rounded-xl border border-[color:var(--glass-border)] px-3 py-1.5 text-xs font-bold text-[#1B3E9C] hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800">View all</Link>}
    >
      {query.isError && (
        <p role="alert" className="text-xs text-rose-600">
          The list could not be loaded. <button type="button" className="underline" onClick={() => query.refetch()}>Try again</button>
        </p>
      )}
      {query.isLoading && <p className="text-xs text-slate-500">Loading...</p>}
      {data && (data.overall ?? data.total) > 0 && (
        <div data-testid="missing-filters" className="mb-2 flex flex-wrap items-center gap-2">
          <input aria-label="Search missing details" placeholder="Search name, NIC or number" value={filters.search} onChange={(e) => set({ search: e.target.value })}
            className="h-8 w-full min-w-[10rem] flex-1 rounded-lg border border-[color:var(--glass-border)] bg-transparent px-2.5 text-xs placeholder:text-slate-400 sm:w-auto" />
          <select aria-label="Missing item" className={selectClass} value={filters.item} onChange={(e) => set({ item: e.target.value })}>
            <option value="">All missing items</option>
            {data.counts?.map((c) => <option key={c.chip} value={c.chip}>{c.chip} ({c.count})</option>)}
          </select>
          <select aria-label="Stage" className={selectClass} value={filters.stage} onChange={(e) => set({ stage: e.target.value })}>
            <option value="">All stages</option>
            {MISSING_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Member type" className={selectClass} value={filters.type} onChange={(e) => set({ type: e.target.value })}>
            <option value="">All types</option>
            {MISSING_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {active && (
            <button type="button" data-testid="missing-clear" onClick={() => set(noFilters)} className="h-8 rounded-lg px-2 text-xs font-bold text-[#1B3E9C] hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800">
              Clear
            </button>
          )}
        </div>
      )}
      {data?.overall === 0 && <DashboardEmpty title="Nothing is missing" hint="Every open application and current member has its documents and details." />}
      {data && data.overall > 0 && data.total === 0 && <p data-testid="missing-empty" className="py-6 text-center text-xs text-slate-500">Nothing is missing for this selection.</p>}
      {data?.total > 0 && (
        <>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.rows.map((r) => <MissingRow key={r.participantId} row={r} />)}
          </ul>
          <Pager label="Missing details" page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
        </>
      )}
    </DashCard>
  );
}
