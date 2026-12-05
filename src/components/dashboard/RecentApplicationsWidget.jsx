import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle2, Clock, ArrowRight, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import QuickApprovalDialog from '@/components/applications/QuickApprovalDialog';
import ApplicationNumberBadge from '@/components/applications/ApplicationNumberBadge';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useAwaitingDecision } from '@/hooks/useDashboard';
import { humanize, formatDate } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { isApprovalActionable } from '@/lib/quickActions';
import { DashboardEmpty, DashboardError, DashboardLoading } from './DashboardStates';

// P6-7: the "Awaiting decision" table. One row per open application (Draft, Under review, Pending further
// information, Committee approved), from GET /api/dashboard/awaiting-decision, the same source as the counts above.
// Eligibility is evaluated now by the API (the rules checked at Submit and before each approval).
export default function RecentApplicationsWidget() {
  const { can } = useCurrentUser();
  const allowed = can(PERMISSIONS.Application.View) || can(PERMISSIONS.Application.RecordApproval);
  const canDecide = can(PERMISSIONS.Application.RecordApproval);
  const { data, isLoading, isError, refetch } = useAwaitingDecision();
  const [target, setTarget] = useState(null);

  if (!allowed) return null;
  const rows = data?.rows ?? [];

  return (
    <div
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1423] shadow-sm dark:shadow-xl overflow-hidden transition-colors"
      data-testid="recent-applications"
    >
      <div className="border-b border-slate-100 dark:border-slate-800/80 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="h-4 w-1 rounded-full bg-blue-600 dark:bg-sky-400" />
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border border-blue-100 dark:border-blue-900/50">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white font-roboto tracking-tight">
              Applications Awaiting Administrative Decision
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-roboto">
              Pending eligibility, awaiting Committee, awaiting Board and pending further information
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          {rows.length > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
              <Clock className="h-3.5 w-3.5" />
              {rows.length} open
            </span>
          )}
          <Button variant="ghost" size="sm" asChild className="text-xs font-semibold text-blue-600 dark:text-sky-400 gap-1 h-8 px-2.5">
            <Link to="/participants">
              <span>View applications</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <DashboardLoading className="p-6" rows={3} />
      ) : isError ? (
        <DashboardError className="m-6" message="Could not load the applications waiting for a decision." onRetry={refetch} />
      ) : rows.length === 0 ? (
        <DashboardEmpty title="No applications currently awaiting a decision" hint="Every application has been decided.">
          <Button size="sm" asChild className="mt-3 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white">
            <Link to="/intake/new">Start New Applicant Intake</Link>
          </Button>
        </DashboardEmpty>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/60 dark:bg-slate-900/40">
                {['Applicant', 'Category', 'Submitted', 'Days waiting', 'Stage', 'Eligibility'].map((h) => (
                  <TableHead key={h} className="text-slate-600 dark:text-slate-400 font-bold text-xs uppercase tracking-wider py-3 px-4">
                    {h}
                  </TableHead>
                ))}
                <TableHead className="text-right text-slate-600 dark:text-slate-400 font-bold text-xs uppercase tracking-wider py-3 px-4">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const application = { id: r.applicationId, status: r.status, requestNo: r.requestNo };
                const actionable = canDecide && isApprovalActionable(application);
                return (
                  <TableRow key={r.applicationId} data-testid="awaiting-row" data-stage={r.status}>
                    <TableCell className="py-3 px-4">
                      <Link className="font-bold text-sm text-slate-900 dark:text-white hover:text-blue-600" to={`/applications/${r.applicationId}`}>
                        {r.applicant}
                      </Link>
                      <div className="mt-0.5">
                        <ApplicationNumberBadge application={application} />
                      </div>
                    </TableCell>
                    <TableCell className="py-3 px-4 text-xs font-semibold">{humanize(r.category)}</TableCell>
                    <TableCell className="py-3 px-4 text-xs font-mono">{r.submittedDate ? formatDate(r.submittedDate) : 'Not submitted'}</TableCell>
                    <TableCell className="py-3 px-4 text-xs font-bold tabular-nums" data-testid="days-waiting">{r.daysWaiting}</TableCell>
                    <TableCell className="py-3 px-4 text-xs font-semibold" data-testid="stage">{r.stage}</TableCell>
                    <TableCell className="py-3 px-4">
                      <span
                        data-testid="eligibility"
                        title={r.failedRules?.length ? `Not met: ${r.failedRules.join(', ')}` : 'Every eligibility rule is met'}
                        className={
                          r.eligibility === 'Eligible'
                            ? 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                        }
                      >
                        {r.eligibility}
                      </span>
                    </TableCell>
                    <TableCell className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {actionable && (
                          <Button
                            size="sm"
                            onClick={() => setTarget({ id: r.applicationId, name: r.applicant })}
                            className="h-8 px-3 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Record decision
                          </Button>
                        )}
                        <Button variant="outline" size="sm" asChild className="h-8 px-2.5 text-xs">
                          <Link to={`/applications/${r.applicationId}`}>
                            <ExternalLink className="h-3 w-3 mr-1" />
                            Review dossier
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {target && (
        <QuickApprovalDialog
          applicationId={target.id}
          applicantName={target.name}
          open={Boolean(target)}
          onOpenChange={(isOpen) => {
            if (!isOpen) setTarget(null);
          }}
        />
      )}
    </div>
  );
}
