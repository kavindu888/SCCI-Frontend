// Release 1.1: applications and members with missing checklist items, with a count per item, 5 per page. "View all" opens the full page.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import client from '@/api/client';
import Pager from '@/components/common/Pager';
import { DashCard, DashboardEmpty } from './DashboardStates';
import MissingRow, { MissingCounts } from './MissingRow';

const PAGE_SIZE = 5;

export default function MissingDetailsList() {
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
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
      actions={<Link to="/missing-details" data-testid="missing-view-all" className="rounded-xl border border-[color:var(--glass-border)] px-3 py-1.5 text-xs font-bold text-[#1B3E9C] hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800">View all</Link>}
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
          {data.counts && (
            <MissingCounts counts={data.counts} selected={[]} onToggle={(chip) => navigate(`/missing-details?items=${encodeURIComponent(chip)}`)} />
          )}
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.rows.map((r) => <MissingRow key={r.participantId} row={r} />)}
          </ul>
          <Pager label="Missing details" page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
        </>
      )}
    </DashCard>
  );
}
