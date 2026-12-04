import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  ChevronRight,
  CheckCircle2,
  Clock,
  ArrowRight,
  User,
  Building2,
  Landmark,
  ShieldAlert,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/common/Common';
import { RowActions } from '@/components/common/RowActions';
import QuickApprovalDialog from '@/components/applications/QuickApprovalDialog';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useRecentApplications } from '@/hooks/useRecentApplications';
import { humanize, formatDate, getApplicationTrackingId } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { isApprovalActionable } from '@/lib/quickActions';

export default function RecentApplicationsWidget() {
  const { can } = useCurrentUser();
  // Permissive check: allow any executive with Application View or Approval permission to monitor the register
  const allowed = can(PERMISSIONS.Application.View) || can(PERMISSIONS.Application.RecordApproval);
  const { data, isLoading, isError, refetch } = useRecentApplications({ enabled: allowed });
  const [target, setTarget] = useState(null);

  if (!allowed) return null;

  // Filter all applications that are actively awaiting administrative decision (exclude Approved, BoardApproved, and Rejected)
  const pendingApplications = (data ?? []).filter(
    ({ application }) =>
      application &&
      application.status !== 'Approved' &&
      application.status !== 'BoardApproved' &&
      application.status !== 'Rejected'
  );

  return (
    <div
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1423] shadow-sm dark:shadow-xl overflow-hidden transition-colors"
      data-testid="recent-applications"
    >
      {/* Official Header */}
      <div className="border-b border-slate-100 dark:border-slate-800/80 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="h-4 w-1 rounded-full bg-blue-600 dark:bg-sky-400" />
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border border-blue-100 dark:border-blue-900/50">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white font-roboto tracking-tight">
                Applications Awaiting Administrative Decision
              </h2>
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-roboto">
              Active intake dossiers currently queued for Committee, Board, or Secretariat determination
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {pendingApplications.length > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 shadow-xs">
              <Clock className="h-3.5 w-3.5" />
              {pendingApplications.length} Pending Action
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 gap-1 h-8 px-2.5"
          >
            <Link to="/participants">
              <span>View applications</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div>
        {isLoading ? (
          <div className="space-y-3 p-6">
            <Skeleton className="h-12 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
            <Skeleton className="h-12 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
            <Skeleton className="h-12 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
          </div>
        ) : isError ? (
          <div className="py-10 px-6 text-center" role="alert">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Could not load the applications waiting for a decision.</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : pendingApplications.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              No applications currently awaiting approval
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 mb-4">
              All submitted membership intake dossiers have been reviewed and decided by the secretariat and executive committee.
            </p>
            <Button size="sm" asChild className="text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white">
              <Link to="/intake/new">
                Start New Applicant Intake
              </Link>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/60 dark:bg-slate-900/40">
                  <TableHead className="text-slate-600 dark:text-slate-400 font-bold text-xs uppercase tracking-wider py-3.5 px-6 font-roboto">
                    Applicant / Enterprise Name
                  </TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 font-bold text-xs uppercase tracking-wider py-3.5 px-6 font-roboto">
                    Category Applied
                  </TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 font-bold text-xs uppercase tracking-wider py-3.5 px-6 font-roboto">
                    Filing Date
                  </TableHead>
                  <TableHead className="text-slate-600 dark:text-slate-400 font-bold text-xs uppercase tracking-wider py-3.5 px-6 font-roboto">
                    Workflow Stage
                  </TableHead>
                  <TableHead className="text-right text-slate-600 dark:text-slate-400 font-bold text-xs uppercase tracking-wider py-3.5 px-6 font-roboto min-w-[200px]">
                    Quick Administrative Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingApplications.map(({ recent, application }) => {
                  const displayName =
                    application?.participant?.displayName || recent?.displayName || `Application #${application.id.slice(0, 8)}`;
                  const isOrg =
                    application?.categoryApplied?.toLowerCase().includes('corp') ||
                    application?.categoryApplied?.toLowerCase().includes('assoc');
                  const actionable = isApprovalActionable(application);

                  return (
                    <TableRow
                      key={application.id}
                      className="border-b border-slate-100 dark:border-slate-800/40 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      {/* Name & Type */}
                      <TableCell className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                            {isOrg ? <Building2 className="h-4 w-4" /> : <User className="h-4 w-4" />}
                          </div>
                          <div>
                            <Link
                              className="text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-400 font-bold text-sm font-roboto transition-colors inline-flex items-center gap-1.5"
                              to={`/applications/${application.id}`}
                            >
                              <span>{displayName}</span>
                              <ChevronRight className="h-3.5 w-3.5 text-slate-400 opacity-60" />
                            </Link>
                            {(() => {
                              const tracking = getApplicationTrackingId(application);
                              return (
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span
                                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider ${tracking.type === 'member'
                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                        : 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/30'
                                      }`}
                                    title={
                                      tracking.type === 'member'
                                        ? 'Official Permanent SCCI Member ID'
                                        : 'Official Application Request Tracking Reference (Replaces with Member ID upon Governance Approval)'
                                    }
                                  >
                                    {tracking.label}: {tracking.id}
                                  </span>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </TableCell>

                      {/* Category */}
                      <TableCell className="py-3.5 px-6 text-slate-700 dark:text-slate-300 text-xs font-semibold font-roboto">
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/60">
                          {humanize(application.categoryApplied)}
                        </span>
                      </TableCell>

                      {/* Submitted Date */}
                      <TableCell className="py-3.5 px-6 text-slate-500 dark:text-slate-400 text-xs font-mono">
                        {application.submittedDate
                          ? formatDate(application.submittedDate)
                          : application.status === 'Draft' ? 'Not submitted' : 'Date not recorded'}
                      </TableCell>

                      {/* Status */}
                      <TableCell className="py-3.5 px-6">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={application.status} />
                          {application.eligibility === 'Eligible' && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              Eligible
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* 1-Click Action Buttons Right on the Table Row */}
                      <TableCell className="py-3.5 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Prominent Quick Decision Trigger */}
                          {actionable ? (
                            <Button
                              size="sm"
                              onClick={() => setTarget(application)}
                              className="h-8 px-3 text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-xs gap-1.5 cursor-pointer"
                              title="Open 1-Click Administrative Decision Dialog"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Record Decision</span>
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              asChild
                              className="h-8 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Link to={`/applications/${application.id}`}>
                                <ExternalLink className="h-3 w-3 mr-1" />
                                <span>Review Dossier</span>
                              </Link>
                            </Button>
                          )}

                          {/* Secondary Dossier Link */}
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="h-8 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Link to={`/applications/${application.id}`}>
                              <ExternalLink className="h-3 w-3 mr-1" />
                              <span>Dossier</span>
                            </Link>
                          </Button>

                          <RowActions>
                            <DropdownMenuItem
                              onClick={() => setTarget(application)}
                              className="cursor-pointer text-slate-800 dark:text-slate-200 font-roboto text-xs py-2 font-medium"
                            >
                              <CheckCircle2 className="h-4 w-4 mr-2 text-emerald-600" />
                              Record Committee Approval…
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link
                                to={`/applications/${application.id}`}
                                className="cursor-pointer text-slate-800 dark:text-slate-200 font-roboto text-xs py-2"
                              >
                                View Complete Dossier
                              </Link>
                            </DropdownMenuItem>
                          </RowActions>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {target && (
        <QuickApprovalDialog
          applicationId={target.id}
          applicantName={target.participant?.displayName ?? target.displayName ?? 'Applicant'}
          open={Boolean(target)}
          onOpenChange={(isOpen) => {
            if (!isOpen) setTarget(null);
          }}
        />
      )}
    </div>
  );
}
