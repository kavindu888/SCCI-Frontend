import { Link } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Pager from '@/components/common/Pager';
import LifeMemberNo from '@/components/common/LifeMemberNo';
import { usePaging } from '@/hooks/usePaging';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatDate, humanize } from '@/lib/formatters';
import { DashCard, DashboardEmpty } from './DashboardStates';
import ListFilterBar, { useListFilters } from './ListFilterBar';

/**
 * Members whose membership has ended with no payment for the new period. Bills are added by hand, so this list is how
 * nobody lapses unnoticed. It is shown whatever the alert switches say.
 */
export default function RenewalsOverdue({ rows }) {
  const { isAdmin } = useCurrentUser();
  const filters = useListFilters(rows, {
    category: { label: 'Categories', get: (m) => m.categoryName },
    status: { label: 'Statuses', get: (m) => humanize(m.status) },
  }, (m) => `${m.displayName} ${m.membershipNo ?? ''} ${m.lifeMemberNo ?? ''} ${m.searchKeys ?? ''}`);
  const shown = filters.rows;
  const paging = usePaging(shown.length);
  return (
    <DashCard
      testId="renewals-overdue"
      title={`Renewals overdue: ${rows.length}`}
      subtitle="Valid until has passed and no renewal payment is recorded (Life Members never expire)"
    >
      {rows.length === 0 ? (
        <DashboardEmpty title="No renewal is overdue" />
      ) : (
        <>
          <ListFilterBar bar={filters.bar} testId="renewals-filters" placeholder="Search name, NIC, SCCI ID or number" onChange={() => paging.setPage(1)} />
          {shown.length === 0 && <p data-testid="renewals-filter-empty" className="py-6 text-center text-xs text-slate-500">No overdue renewal matches this selection.</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2 px-3 text-left">Member</th>
                  <th className="py-2 px-3 text-left">Member number</th>
                  <th className="py-2 px-3 text-left">Category</th>
                  <th className="py-2 px-3 text-left">Valid until</th>
                  <th className="py-2 px-3 text-right">Days overdue</th>
                  <th className="py-2 px-3 text-left">Status</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paging.slice(shown).map((m) => (
                  <tr key={m.memberId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2 px-3">
                      <Link to={`/participants/${m.participantId}?tab=billing`} className="font-bold text-slate-900 dark:text-white hover:text-[#2563EB]">
                        {m.displayName}
                      </Link>
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px]">
                      {m.membershipNo}
                      {m.lifeMemberNo && <span className="block"><LifeMemberNo number={m.lifeMemberNo} memberNo={m.membershipNo} /></span>}
                    </td>
                    <td className="py-2 px-3">{m.categoryName}</td>
                    <td className="py-2 px-3 font-mono">{formatDate(m.validUntil)}</td>
                    <td className="py-2 px-3 text-right font-bold tabular-nums text-[#C2362F]">{m.daysOverdue}</td>
                    <td className="py-2 px-3">{humanize(m.status)}</td>
                    <td className="py-2 px-3 text-right">
                      {isAdmin() && (
                        <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs gap-1">
                          <Link to={`/participants/${m.participantId}?tab=billing&addFee=1`} data-testid="overdue-add-fee">
                            <CreditCard className="h-3 w-3" /> Add fee
                          </Link>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager label="Renewals overdue" page={paging.page} pageSize={paging.pageSize} total={shown.length}
            onPageChange={paging.setPage} onPageSizeChange={paging.setPageSize} className="mt-3" />
        </>
      )}
    </DashCard>
  );
}
