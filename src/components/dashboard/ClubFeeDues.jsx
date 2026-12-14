import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/common/Chip';
import Pager from '@/components/common/Pager';
import LifeMemberNo from '@/components/common/LifeMemberNo';
import { usePaging } from '@/hooks/usePaging';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { DashCard, DashboardEmpty } from './DashboardStates';

// "Fee not charged" for the fee kind that is off; alone when nothing of the club is charged (the Life Members Wing has one fee).
const offLabels = (c) => {
  const entranceOff = !c.entranceActive;
  const yearlyOff = c.code !== 'LifeMember' && !c.yearlyActive;
  if (entranceOff && (yearlyOff || c.code === 'LifeMember')) return ['Fee not charged'];
  if (entranceOff) return ['Entrance fee: Fee not charged'];
  return yearlyOff ? ['Yearly subscription: Fee not charged'] : [];
};

/**
 * Unpaid and overdue club fees: the same bills as "Unpaid and overdue", club bills only (from the analytics
 * `clubDues`). A club switched off in Settings is not charged any more; its earlier bills stay due.
 */
export default function ClubFeeDues({ dues }) {
  const { isAdmin } = useCurrentUser();
  const [club, setClub] = useState('');
  const clubs = dues?.clubs ?? [];
  const rows = (dues?.rows ?? []).filter((r) => !club || r.club === club);
  const paging = usePaging(rows.length);
  return (
    <div className="space-y-4" data-testid="club-dues">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {clubs.map((c) => (
          <div key={c.code} className="rounded-2xl glass p-4 text-xs space-y-1" data-testid={`club-dues-${c.code}`}>
            <p className="font-bold text-slate-900 dark:text-white">{c.name}</p>
            {offLabels(c).map((label) => <span key={label} className="block"><Chip tone="grey">{label}</Chip></span>)}
            {(c.entranceActive || (c.code !== 'LifeMember' && c.yearlyActive) || c.members > 0) && (
              <p className="text-slate-600 dark:text-slate-300">
                <span data-testid="club-dues-members" className="font-bold">{c.members}</span> member{c.members === 1 ? '' : 's'} unpaid or overdue
                <span data-testid="club-dues-total" className="block text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">{formatCurrency(c.total)}</span>
              </p>
            )}
          </div>
        ))}
      </div>

      <DashCard testId="club-dues-list" title={`Club fees unpaid / overdue: ${rows.length}`} subtitle="Club bills added to a ledger and not yet paid">
        <select
          aria-label="Filter by club"
          value={club}
          onChange={(e) => { setClub(e.target.value); paging.setPage(1); }}
          className="mb-3 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
        >
          <option value="">All clubs</option>
          {clubs.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
        {rows.length === 0 ? (
          <DashboardEmpty title="No club fee is unpaid" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    {['Member', 'Member number', 'Club', 'Fee', 'Year', 'Amount', 'Due date', 'Days overdue', 'Action'].map((h) => (
                      <th key={h} className="py-2 px-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paging.slice(rows).map((r) => (
                    <tr key={r.paymentId} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="py-2 px-3">
                        <Link to={`/participants/${r.participantId}?tab=billing`} className="font-bold text-slate-900 dark:text-white hover:text-[#2563EB]">
                          {r.displayName}
                        </Link>
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px]">
                        {r.membershipNo}
                        {r.lifeMemberNo && <span className="block"><LifeMemberNo number={r.lifeMemberNo} memberNo={r.membershipNo} /></span>}
                      </td>
                      <td className="py-2 px-3">{r.clubName}</td>
                      <td className="py-2 px-3">{r.feeType === 'Yearly' ? 'Yearly subscription' : 'Entrance fee'}</td>
                      <td className="py-2 px-3 font-mono">{r.year}</td>
                      <td className="py-2 px-3 tabular-nums whitespace-nowrap">{formatCurrency(r.amount)}</td>
                      <td className="py-2 px-3 font-mono">{formatDate(r.dueDate)}</td>
                      <td className={`py-2 px-3 tabular-nums ${r.daysOverdue > 0 ? 'font-bold text-[#C2362F]' : ''}`}>{r.daysOverdue > 0 ? r.daysOverdue : '-'}</td>
                      <td className="py-2 px-3">
                        {isAdmin() && (
                          <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs gap-1">
                            <Link to={`/participants/${r.participantId}?tab=billing&addFee=1`} data-testid="club-dues-add-fee">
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
            <Pager label="Club fees unpaid" page={paging.page} pageSize={paging.pageSize} total={rows.length}
              onPageChange={paging.setPage} onPageSizeChange={paging.setPageSize} className="mt-3" />
          </>
        )}
      </DashCard>
    </div>
  );
}
