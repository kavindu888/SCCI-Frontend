import { useState } from 'react';
import {
  Trash2,
  Search,
  RefreshCw,
  Clock,
  User,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { usePurgedRecords } from '@/hooks/useDashboard';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useDebounce } from '@/hooks/useDebounce';
import { usePaging } from '@/hooks/usePaging';
import { formatDateTime, humanize } from '@/lib/formatters';
import { DashboardError, DashboardLoading } from './DashboardStates';
import { Chip } from '@/components/common/Chip';
import Pager from '@/components/common/Pager';

// P6-7: the protected deletion audit trail (PurgedParticipantRecords). READ-ONLY: filter and refresh only; these
// records can never be deleted (no endpoint does it and the database refuses it). Administrators only (the API
// returns 403 to the other roles, so the widget is not shown to them).
export default function PurgedAccountsAuditWidget() {
  const { isAdmin } = useCurrentUser();
  const admin = isAdmin();
  const [searchTerm, setSearchTerm] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);
  const search = useDebounce(searchTerm.trim(), 300);
  const [matching, setMatching] = useState(undefined);
  const paging = usePaging(matching);
  // The API filters the whole trail first and returns this page of the matches.
  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = usePurgedRecords(
    search,
    { page: paging.page, pageSize: paging.pageSize },
    { enabled: admin },
  );
  if (data && data.filtered !== matching) setMatching(data.filtered);

  if (!admin) return null;
  const pageRecords = data?.items ?? [];
  const totalRecords = data?.total ?? 0;
  const filteredCount = data?.filtered ?? 0;

  return (
    <Card data-testid="purged-records" className="glass bg-[color:var(--glass-bg)] dark:bg-[color:var(--glass-bg)] rounded-2xl overflow-hidden">
      <CardHeader className="p-5 pb-4 border-b border-[color:var(--glass-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 shadow-xs">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm font-bold text-slate-900 dark:text-white">
                Purged Accounts &amp; Deletion Audit Trail
              </CardTitle>
              <Chip tone="red" size="md">
                {totalRecords} Record{totalRecords === 1 ? '' : 's'}
              </Chip>
            </div>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Governance ledger of permanently purged participant accounts &amp; administrative justifications
            </CardDescription>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-8 px-2.5 rounded-xl text-xs font-medium cursor-pointer border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span className="ml-1 hidden sm:inline">Refresh</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-8 px-2 rounded-xl text-xs font-medium cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="p-5 space-y-4">
          {totalRecords > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter by name, identifier, reason..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    paging.setPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400">
                Showing <strong className="text-slate-800 dark:text-slate-200">{pageRecords.length}</strong> of{' '}
                {totalRecords} purged entries
              </div>
            </div>
          )}

          {isLoading ? (
            <DashboardLoading rows={2} />
          ) : isError ? (
            <DashboardError message="The deletion audit trail could not be loaded." onRetry={refetch} />
          ) : totalRecords === 0 ? (
            <div className="text-center py-10 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 space-y-2">
              <ShieldCheck className="h-9 w-9 text-emerald-500 mx-auto opacity-80" />
              <h3 className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                No Purged Participant Records
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                All participant registry accounts are active and intact. When a participant is permanently deleted, their details and administrative justification will be logged here for audit compliance.
              </p>
            </div>
          ) : filteredCount === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 dark:text-slate-400">
              No purged records match "{searchTerm}"
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800" aria-busy={isPlaceholderData}>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Participant Details</th>
                    <th className="py-2.5 px-3">Category &amp; Identifier</th>
                    <th className="py-2.5 px-3">Reason / Justification for Deletion</th>
                    <th className="py-2.5 px-3">Purged By &amp; Timestamp</th>
                    <th className="py-2.5 px-3 text-right">Last Status &amp; Dues</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {pageRecords.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{r.displayName}</span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                            {r.type}
                          </span>
                        </div>
                        {r.primaryContact && (
                          <div className="text-[10px] text-slate-400 mt-0.5">{r.primaryContact}</div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                          {r.identifier}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {humanize(r.category || 'General')}
                          {r.membershipNo && ` • #${r.membershipNo}`}
                          {r.lifeMemberNo && ` • Life Member No: ${r.lifeMemberNo}`}
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-xs">
                        <div className="p-2 rounded-lg bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 text-rose-900 dark:text-rose-300 text-[11px] font-medium leading-relaxed">
                          "{r.reason}"
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1">
                          <User className="h-3 w-3 text-slate-400" />
                          <span>{r.deletedBy}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />
                          <span>{formatDateTime(r.deletedAt)}</span>
                        </div>
                      </td>
                      {/* P5-3: protected record (no one can delete it): last status, total paid, arrears at deletion. */}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{r.lastStatus ? humanize(r.lastStatus) : '—'}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          Paid LKR {Number(r.totalPaid ?? 0).toLocaleString('en-US')} • Arrears LKR {Number(r.arrearsAmount ?? 0).toLocaleString('en-US')}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!isLoading && !isError && (
            <Pager
              label="Purged records"
              page={paging.page}
              pageSize={paging.pageSize}
              total={filteredCount}
              onPageChange={paging.setPage}
              onPageSizeChange={paging.setPageSize}
            />
          )}
        </CardContent>
      )}

    </Card>
  );
}
