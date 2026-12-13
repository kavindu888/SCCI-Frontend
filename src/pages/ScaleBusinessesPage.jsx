import LifeMemberNo from '@/components/common/LifeMemberNo';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState, PageHeader, StatusBadge, TableSkeleton } from '@/components/common/Common';
import { NOT_CLASSIFIED, SCALE_TIERS } from '@/lib/scale';
import { getScaleBusinesses } from '@/api/scale.api';
import { apiErrorMessage } from '@/api/client';
import ReportButton from '@/reports/ReportButton';
import { scaleReport } from '@/reports/definitions/scaleReport';
import { cn } from '@/lib/utils';

const TIERS = [...SCALE_TIERS, NOT_CLASSIFIED];
const PAGE_SIZE = 20;
const COLUMNS = [
  ['business', 'Business'],
  ['registrationNo', 'Registration no.'],
  ['name', 'Participant / member'],
  ['memberNo', 'Number'],
  ['sector', 'Sector'],
  ['turnover', 'Turnover (LKR Mn)', 'right'],
  ['employees', 'Employees', 'right'],
  ['scale', 'Scale'],
  ['status', 'Member status'],
];

const inputClass =
  'rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white';

/** Admin: how many businesses are in each scale, and which. Counts match the Dashboard for chamber-roll members. */
export default function ScaleBusinessesPage() {
  const [params, setParams] = useSearchParams();
  const tier = TIERS.includes(params.get('tier')) ? params.get('tier') : '';
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('');
  const [scope, setScope] = useState('members');
  const [sort, setSort] = useState({ sort: 'business', dir: 'asc' });
  const [page, setPage] = useState(1);

  const query = { scope, tier: tier || undefined, sector: sector || undefined, search: search.trim() || undefined, ...sort };
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['scale', 'businesses', query, page],
    queryFn: () => getScaleBusinesses({ ...query, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const reset = (fn) => (value) => { fn(value); setPage(1); };
  const pickTier = (value) => {
    setParams(value ? { tier: value } : {}, { replace: true });
    setPage(1);
  };
  const sortBy = (key) => {
    setSort((s) => ({ sort: key, dir: s.sort === key && s.dir === 'asc' ? 'desc' : 'asc' }));
    setPage(1);
  };
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  const count = (t) => data?.counts.find((c) => c.tier === t)?.count ?? 0;

  return (
    <div className="space-y-4" data-testid="scale-businesses">
      <PageHeader
        title="Businesses by scale"
        description={scope === 'members' ? "Primary business of each chamber-roll member (the Dashboard's numbers)." : 'Every registered business.'}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
              <Link to="/admin/settings?tab=scale"><Settings className="h-3.5 w-3.5" /> Scale limits</Link>
            </Button>
            <ReportButton report={scaleReport} pageData={{ query, scopeLabel: scope === 'members' ? 'Chamber-roll members' : 'All registered businesses' }} />
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {TIERS.map((t) => (
          <button key={t} type="button" aria-pressed={tier === t} data-testid={`scale-card-${t}`} onClick={() => pickTier(tier === t ? '' : t)}
            className={cn('glass rounded-2xl p-4 text-left', tier === t && 'ring-2 ring-[#2563EB]')}>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{t}</span>
            <span className="mt-1 block text-2xl font-extrabold text-slate-900 dark:text-white" data-testid="count">{data ? count(t) : '…'}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row flex-wrap gap-2">
        <input aria-label="Search businesses" placeholder="Search name, registration or member number" maxLength={100} value={search}
          onChange={(e) => reset(setSearch)(e.target.value)} className={`${inputClass} sm:w-72`} />
        <select aria-label="Scale" value={tier} onChange={(e) => pickTier(e.target.value)} className={inputClass}>
          <option value="">All scales ({data?.all ?? '…'})</option>
          {TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select aria-label="Sector" value={sector} onChange={(e) => reset(setSector)(e.target.value)} className={inputClass}>
          <option value="">All sectors</option>
          {(data?.sectors ?? []).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select aria-label="Which businesses" value={scope} onChange={(e) => reset(setScope)(e.target.value)} className={inputClass}>
          <option value="members">Chamber-roll members</option>
          <option value="all">All registered businesses</option>
        </select>
      </div>

      {isError ? (
        <ErrorState message={apiErrorMessage(error)} onRetry={refetch} />
      ) : isLoading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : (
        <>
          <p className="text-xs text-slate-500" data-testid="scale-total">{data.total} business(es)</p>
          <div className="glass rounded-2xl overflow-x-auto">
            <table className="w-full min-w-[900px] text-xs">
              <thead>
                <tr className="text-slate-500 dark:text-slate-400">
                  {COLUMNS.map(([key, label, align]) => (
                    <th key={key} aria-sort={sort.sort === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                      className={cn('py-2 px-3 font-bold', align === 'right' ? 'text-right' : 'text-left')}>
                      <button type="button" className="inline-flex items-center gap-1 font-bold" onClick={() => sortBy(key)}>
                        {label}
                        {sort.sort === key && (sort.dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((b) => (
                  <tr key={b.businessId} data-testid="scale-row" className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">{b.businessName || '-'}</td>
                    <td className="py-2 px-3 font-mono">{b.registrationNo || '-'}</td>
                    <td className="py-2 px-3">
                      <Link to={`/participants/${b.participantId}`} className="font-semibold text-[#2563EB] dark:text-[#1BA3C6] hover:underline">{b.participantName}</Link>
                    </td>
                    <td className="py-2 px-3 font-mono">
                      {b.memberNo || b.participantCode || '-'}
                      {b.lifeMemberNo && <span className="block text-[10px] font-sans"><LifeMemberNo number={b.lifeMemberNo} /></span>}
                    </td>
                    <td className="py-2 px-3">{b.sector}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{b.turnoverMillions ?? '-'}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{b.employees ?? '-'}</td>
                    <td className="py-2 px-3">{b.scale}{b.manualScale ? ' (manual)' : ''}</td>
                    <td className="py-2 px-3">{b.memberStatus ? <StatusBadge status={b.memberStatus} /> : 'Not a member'}</td>
                  </tr>
                ))}
                {!data.items.length && (
                  <tr><td colSpan={COLUMNS.length} className="py-6 px-3 text-center text-slate-500">No business matches this selection.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-end gap-2 text-xs">
            <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span>Page {page} of {pages}</span>
            <Button type="button" variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </>
      )}
    </div>
  );
}
