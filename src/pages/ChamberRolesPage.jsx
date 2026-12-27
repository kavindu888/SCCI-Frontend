import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/common/Common';
import { Chip } from '@/components/common/Chip';
import DatePicker from '@/components/common/DatePicker';
import Pager from '@/components/common/Pager';
import { linkClass, tdClass, thClass } from '@/components/common/FilterBits';
import { Field, inputClass } from '@/components/services/ServiceDialogs';
import { approvalText, roleDates } from '@/components/roles/ChamberRolesTab';
import { useRoleOptions } from '@/components/roles/RoleParts';
import { InterestedInRoles, useInterested } from '@/components/roles/RoleInterest';
import { apiErrorMessage } from '@/api/client';
import { listChamberRoles } from '@/api/stage3.api';
import { useDebounce } from '@/hooks/useDebounce';
import { usePaging } from '@/hooks/usePaging';
import { ROLE_PAGE_SIZES } from '@/lib/stage3';
import ReportButton from '@/reports/ReportButton';
import { chamberRolesReport } from '@/reports/definitions/stage3Reports';

const noFilters = { position: '', committee: '', heldOn: '', search: '' };

// The tabs: the first three are the role register by status, the last is who would like a role.
const VIEWS = [
  { value: 'all', label: 'All roles', status: '' },
  { value: 'current', label: 'Current', status: 'current' },
  { value: 'past', label: 'Past', status: 'past' },
];

function Count({ value }) {
  if (value === undefined) return null;
  return <span className="ml-1.5 rounded-full bg-black/10 px-1.5 text-[10px] font-bold tabular-nums dark:bg-white/15">{value}</span>;
}

/** Every role held in the chamber, with filters, "held on" date and export. */
export default function ChamberRolesPage() {
  const { data: options } = useRoleOptions();
  const [filters, setFilters] = useState(noFilters);
  const search = useDebounce(filters.search.trim(), 300);
  const [params, setParams] = useSearchParams();
  const view = [...VIEWS.map((v) => v.value), 'interested'].includes(params.get('view')) ? params.get('view') : 'all';
  const query = { ...filters, status: VIEWS.find((v) => v.value === view)?.status ?? '', search };
  const counts = useQueries({
    queries: VIEWS.map((v) => ({
      queryKey: ['chamber-roles', 'count', v.value],
      queryFn: () => listChamberRoles({ status: v.status, page: 1, pageSize: 1 }),
      staleTime: 0,
    })),
  });
  const interested = useInterested('');
  const [total, setTotal] = useState(undefined);
  const paging = usePaging(total, ROLE_PAGE_SIZES);
  const { data, isError, error } = useQuery({
    queryKey: ['chamber-roles', 'all', query, paging.page, paging.pageSize],
    queryFn: () => listChamberRoles({ ...query, page: paging.page, pageSize: paging.pageSize }),
    placeholderData: keepPreviousData,
  });
  if (data && data.total !== total) setTotal(data.total);
  const set = (patch) => { setFilters({ ...filters, ...patch }); paging.setPage(1); };
  const items = data?.items ?? [];
  const show = (next) => {
    paging.setPage(1);
    setParams(next === 'all' ? {} : { view: next }, { replace: true });
  };

  return (
    <div className="space-y-4" data-testid="chamber-roles-page">
      <PageHeader title="Chamber Roles" description="Positions held in the chamber and its committees, current and past." />
      <Tabs value={view} onValueChange={show}>
        <TabsList aria-label="Chamber roles views">
          {VIEWS.map((v, i) => (
            <TabsTrigger key={v.value} value={v.value} data-testid={`roles-view-${v.value}`}>{v.label}<Count value={counts[i].data?.total} /></TabsTrigger>
          ))}
          <TabsTrigger value="interested" data-testid="roles-view-interested">Interested in future roles<Count value={interested.data?.total} /></TabsTrigger>
        </TabsList>
        <TabsContent value="interested" className="mt-4">
          <InterestedInRoles />
        </TabsContent>
        {view !== 'interested' && (
        <TabsContent value={view} className="mt-4 space-y-4">
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Position">
            <select aria-label="Position" className={inputClass} value={filters.position} onChange={(e) => set({ position: e.target.value })}>
              <option value="">All positions</option>
              {(options?.positions ?? []).map((o) => <option key={o.id} value={o.name}>{o.name}</option>)}
            </select>
          </Field>
          <Field label="Committee / body">
            <select aria-label="Committee" className={inputClass} value={filters.committee} onChange={(e) => set({ committee: e.target.value })}>
              <option value="">All committees</option>
              {(options?.committees ?? []).map((o) => <option key={o.id} value={o.name}>{o.name}</option>)}
            </select>
          </Field>
          <div className="space-y-1">
            <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Held on date</span>
            <DatePicker aria-label="Held on date" value={filters.heldOn} onChange={(e) => set({ heldOn: e.target.value })} />
          </div>
          <Field label="Search">
            <input aria-label="Search roles" className={inputClass} placeholder="Name, NIC or number" value={filters.search} onChange={(e) => set({ search: e.target.value })} />
          </Field>
          <div className="flex items-end">
            <Button type="button" variant="outline" size="sm" onClick={() => set(noFilters)}>Clear filters</Button>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <ReportButton report={chamberRolesReport} pageData={{ query }} label="Export Excel / PDF" disabled={!total} />
      </div>
      <Card>
        <CardContent className="p-0">
          {isError && <p role="alert" className="p-4 text-xs text-rose-600">{apiErrorMessage(error)}</p>}
          {data && !items.length && <p data-testid="roles-empty" className="p-6 text-center text-xs text-slate-500">No role matches.</p>}
          {items.length > 0 && (
            <div className="overflow-x-auto">
              <table data-testid="roles-table" className="w-full min-w-[900px]">
                <thead className="border-b border-slate-200 dark:border-slate-800">
                  <tr>{['Person', 'Position', 'Committee / body', 'Dates', 'Status', 'Approval'].map((h) => <th key={h} className={thClass}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id} data-testid="roles-row" className="border-b border-slate-100 dark:border-slate-800/70">
                      <td className={tdClass}>
                        {r.accountDeleted
                          ? <><span className="font-semibold">{r.person}</span> <Chip tone="grey">Deleted account</Chip></>
                          : <Link className={linkClass} to={`/participants/${r.participantId}?tab=chamber-roles`}>{r.person}</Link>}
                        {r.number && <span className="block text-[11px] text-slate-500">{r.number}</span>}
                      </td>
                      <td className={tdClass}>{r.position}{r.incomplete && <span className="ml-1.5"><Chip tone="grey">Incomplete</Chip></span>}</td>
                      <td className={tdClass}>{r.committee}</td>
                      <td className={tdClass}>{roleDates(r)}</td>
                      <td className={tdClass}>{r.isCurrent ? 'Current' : 'Past'}</td>
                      <td className={`${tdClass} max-w-[16rem] break-words`}>{approvalText(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager className="p-3" label="Chamber roles" total={total} page={paging.page} pageSize={paging.pageSize} sizes={ROLE_PAGE_SIZES}
            onPageChange={paging.setPage} onPageSizeChange={paging.setPageSize} />
        </CardContent>
      </Card>
        </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
