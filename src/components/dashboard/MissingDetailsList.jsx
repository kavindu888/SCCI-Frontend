// Release 1.1: applications and members with missing checklist items, 5 per page, each linking to its record.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import client from '@/api/client';
import Pager from '@/components/common/Pager';
import { DashCard, DashboardEmpty } from './DashboardStates';

const PAGE_SIZE = 5;

export default function MissingDetailsList() {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['dashboard', 'missing-details', page],
    queryFn: () => client.get('/dashboard/missing-details', { params: { page, pageSize: PAGE_SIZE } }).then((r) => r.data),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
  const data = query.data;
  return (
    <DashCard
      testId="missing-details-list"
      title={data ? `Missing details (${data.total})` : 'Missing details'}
      subtitle="Open applications and current members with a missing document or detail"
    >
      {query.isError && (
        <p role="alert" className="text-xs text-rose-600">
          The list could not be loaded. <button type="button" className="underline" onClick={() => query.refetch()}>Try again</button>
        </p>
      )}
      {query.isLoading && <p className="text-xs text-slate-500">Loading...</p>}
      {data?.total === 0 && <DashboardEmpty title="Nothing is missing" hint="Every open application and current member has its documents and details." />}
      {data?.total > 0 && (
        <>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.rows.map((r) => (
              <li key={r.participantId} data-testid="missing-details-row" className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0 flex-1">
                  <Link to={`/participants/${r.participantId}`} className="font-bold text-slate-900 hover:text-[#2563EB] dark:text-white">
                    {r.name}
                  </Link>
                  <span className="ml-2 font-mono text-[10px] text-slate-500">{r.number}</span>
                  <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                    <span className="font-semibold">{r.kind}</span>: {r.missing.join(', ')}
                  </p>
                </div>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                  {r.missing.length} missing
                </span>
              </li>
            ))}
          </ul>
          <Pager label="Missing details" page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
        </>
      )}
    </DashCard>
  );
}
