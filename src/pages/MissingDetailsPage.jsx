import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/common/Common';
import DatePicker from '@/components/common/DatePicker';
import Pager from '@/components/common/Pager';
import { Field, inputClass } from '@/components/services/ServiceDialogs';
import MissingRow, { MissingCounts } from '@/components/dashboard/MissingRow';
import { apiErrorMessage } from '@/api/client';
import { listMissingDetails } from '@/api/stage3.api';
import { useDebounce } from '@/hooks/useDebounce';
import { usePaging } from '@/hooks/usePaging';
import { MISSING_STAGES, MISSING_TYPES, RATING_PAGE_SIZES } from '@/lib/stage3';
import ReportButton from '@/reports/ReportButton';
import { missingDetailsReport } from '@/reports/definitions/stage3Reports';

const noFilters = { items: [], stage: '', type: '', addedFrom: '', addedTo: '', search: '' };

/** Full "Missing details" list: the same rows and counts as the Dashboard card and the eligibility checklist. */
export default function MissingDetailsPage() {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ ...noFilters, items: params.get('items') ? params.get('items').split(',') : [] });
  const search = useDebounce(filters.search.trim(), 300);
  const query = { ...filters, items: filters.items.join(','), search };
  const [total, setTotal] = useState(undefined);
  const paging = usePaging(total, RATING_PAGE_SIZES);
  const { data, isError, error } = useQuery({
    queryKey: ['missing-details', 'all', query, paging.page, paging.pageSize],
    queryFn: () => listMissingDetails({ ...query, page: paging.page, pageSize: paging.pageSize }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
  if (data && data.total !== total) setTotal(data.total);
  const set = (patch) => { setFilters({ ...filters, ...patch }); paging.setPage(1); };
  const toggle = (chip) => set({ items: filters.items.includes(chip) ? filters.items.filter((c) => c !== chip) : [...filters.items, chip] });

  return (
    <div className="space-y-4" data-testid="missing-details-page">
      <PageHeader title="Missing details" description="Open applications and current members with a missing document or detail." />
      {data?.counts && <MissingCounts counts={data.counts} selected={filters.items} onToggle={toggle} />}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Stage / status">
            <select aria-label="Stage" className={inputClass} value={filters.stage} onChange={(e) => set({ stage: e.target.value })}>
              <option value="">All stages</option>
              {MISSING_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Member type">
            <select aria-label="Member type" className={inputClass} value={filters.type} onChange={(e) => set({ type: e.target.value })}>
              <option value="">All types</option>
              {MISSING_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <div className="space-y-1">
            <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Added from</span>
            <DatePicker aria-label="Added from" value={filters.addedFrom} onChange={(e) => set({ addedFrom: e.target.value })} />
          </div>
          <div className="space-y-1">
            <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Added to</span>
            <DatePicker aria-label="Added to" value={filters.addedTo} onChange={(e) => set({ addedTo: e.target.value })} />
          </div>
          <Field label="Search">
            <input aria-label="Search missing details" className={inputClass} placeholder="Name, NIC or number" value={filters.search} onChange={(e) => set({ search: e.target.value })} />
          </Field>
          <div className="flex items-end">
            <Button type="button" variant="outline" size="sm" onClick={() => set(noFilters)}>Clear filters</Button>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <ReportButton report={missingDetailsReport} pageData={{ query }} label="Export Excel / PDF" disabled={!total} />
      </div>
      <Card>
        <CardContent className="p-4">
          {isError && <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>}
          {data && !data.rows.length && <p data-testid="missing-empty" className="p-6 text-center text-xs text-slate-500">Nothing is missing for this selection.</p>}
          {data?.rows.length > 0 && <ul className="divide-y divide-slate-100 dark:divide-slate-800">{data.rows.map((r) => <MissingRow key={r.participantId} row={r} />)}</ul>}
          <Pager className="pt-3" label="Missing details" total={total} page={paging.page} pageSize={paging.pageSize} sizes={RATING_PAGE_SIZES}
            onPageChange={paging.setPage} onPageSizeChange={paging.setPageSize} />
        </CardContent>
      </Card>
    </div>
  );
}
