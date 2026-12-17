import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/common/Common';
import { Chip } from '@/components/common/Chip';
import Pager from '@/components/common/Pager';
import { MultiToggle, linkClass, tdClass, thClass } from '@/components/common/FilterBits';
import { Field, inputClass } from '@/components/services/ServiceDialogs';
import { RatingBadge } from '@/components/ratings/RatingParts';
import { apiErrorMessage } from '@/api/client';
import { listDeletedRatings, listRatings } from '@/api/stage3.api';
import { useDebounce } from '@/hooks/useDebounce';
import { usePaging } from '@/hooks/usePaging';
import { isoToDisplay } from '@/lib/dates';
import { RATING_PAGE_SIZES } from '@/lib/stage3';
import ReportButton from '@/reports/ReportButton';
import { ratingsReport } from '@/reports/definitions/stage3Reports';

const noFilters = { colour: [], status: 'active', type: '', futureLeader: '', search: '' };

/** Admin-only list of every member's rating. */
export default function RatingsPage() {
  const [filters, setFilters] = useState(noFilters);
  const search = useDebounce(filters.search.trim(), 300);
  const query = { colour: filters.colour.join(','), status: filters.status === 'all' ? '' : filters.status, type: filters.type, futureLeader: filters.futureLeader, search };
  const [total, setTotal] = useState(undefined);
  const paging = usePaging(total, RATING_PAGE_SIZES);
  const { data, isError, error } = useQuery({
    queryKey: ['ratings', query, paging.page, paging.pageSize],
    queryFn: () => listRatings({ ...query, page: paging.page, pageSize: paging.pageSize }),
    placeholderData: keepPreviousData,
  });
  if (data && data.total !== total) setTotal(data.total);
  const { data: deleted } = useQuery({ queryKey: ['ratings', 'deleted'], queryFn: listDeletedRatings });
  const set = (patch) => { setFilters({ ...filters, ...patch }); paging.setPage(1); };
  const items = data?.items ?? [];

  return (
    <div className="space-y-4" data-testid="ratings-page">
      <PageHeader title="Ratings" description="Member rating colours. Only administrators and staff see this page." />
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <MultiToggle label="Colour" testId="ratings-colour-filter" options={['Green', 'Yellow', 'Orange', 'Red', 'Unrated']} value={filters.colour} onChange={(colour) => set({ colour })} />
          </div>
          <Field label="Status">
            <select aria-label="Status" className={inputClass} value={filters.status} onChange={(e) => set({ status: e.target.value })}>
              <option value="active">Active</option>
              <option value="deactivated">Deactivated</option>
              <option value="all">All</option>
            </select>
          </Field>
          <Field label="Member type">
            <select aria-label="Member type" className={inputClass} value={filters.type} onChange={(e) => set({ type: e.target.value })}>
              <option value="">All types</option>
              <option value="Individual">Individual</option>
              <option value="Corporate">Corporate</option>
              <option value="Association">Association</option>
            </select>
          </Field>
          <Field label="Future leader">
            <select aria-label="Future leader" className={inputClass} value={filters.futureLeader} onChange={(e) => set({ futureLeader: e.target.value })}>
              <option value="">Any</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </Field>
          <Field label="Search">
            <input aria-label="Search ratings" className={inputClass} placeholder="Name, NIC or number" value={filters.search} onChange={(e) => set({ search: e.target.value })} />
          </Field>
          <div className="flex items-end">
            <Button type="button" variant="outline" size="sm" onClick={() => set(noFilters)}>Clear filters</Button>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <ReportButton report={ratingsReport} pageData={{ query }} label="Export Excel / PDF" disabled={!total} />
      </div>
      <Card>
        <CardContent className="p-0">
          {isError && <p role="alert" className="p-4 text-xs text-rose-600">{apiErrorMessage(error)}</p>}
          {data && !items.length && <p data-testid="ratings-empty" className="p-6 text-center text-xs text-slate-500">No member matches.</p>}
          {items.length > 0 && (
            <div className="overflow-x-auto">
              <table data-testid="ratings-table" className="w-full min-w-[820px]">
                <thead className="border-b border-slate-200 dark:border-slate-800">
                  <tr>{['Rating', 'Number', 'Name', 'Type', 'Status', 'Last updated'].map((h) => <th key={h} className={thClass}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.participantId} data-testid="ratings-row" className="border-b border-slate-100 dark:border-slate-800/70">
                      <td className={tdClass}>
                        <RatingBadge colour={r.colour} />
                        {r.futureLeader && <span className="ml-1.5"><Chip tone="blue">Future leader</Chip></span>}
                      </td>
                      <td className={tdClass}>{r.number}</td>
                      <td className={tdClass}><Link className={linkClass} to={`/participants/${r.participantId}?tab=rating`}>{r.name}</Link>{r.nic && <span className="block text-[11px] text-slate-500">{r.nic}</span>}</td>
                      <td className={tdClass}>{r.type}</td>
                      <td className={tdClass}>{r.isActive ? 'Active' : 'Deactivated'}</td>
                      <td className={`${tdClass} whitespace-nowrap`}>{r.updatedAt ? isoToDisplay(String(r.updatedAt).slice(0, 10)) : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager className="p-3" label="Ratings" total={total} page={paging.page} pageSize={paging.pageSize} sizes={RATING_PAGE_SIZES}
            onPageChange={paging.setPage} onPageSizeChange={paging.setPageSize} />
        </CardContent>
      </Card>
      {deleted?.items?.length > 0 && (
        <Card data-testid="ratings-deleted">
          <CardContent className="space-y-2 p-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Deleted accounts (rating kept)</h3>
            <ul className="space-y-1 text-xs">
              {deleted.items.map((d, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2"><RatingBadge colour={d.colour} /> <span className="font-semibold">{d.name}</span> <span className="text-slate-500">{d.number}</span> <Chip tone="grey">Deleted account</Chip></li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
