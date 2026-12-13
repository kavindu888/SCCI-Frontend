import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, FileClock, FilePen, Gavel, Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useAwaitingDecision } from '@/hooks/useDashboard';
import { DashboardError } from './DashboardStates';

// P6-7: applications waiting for a decision, per stage, from GET /api/dashboard/awaiting-decision (the metrics
// service). The five counts add up to the Intake pipeline. Each count opens the Applications list filtered to those
// applicants (the API counts them the same way the list filters them).
const STAGES = [
  { key: 'draft', status: 'Draft', label: 'Draft', hint: 'Not yet submitted', icon: FilePen },
  { key: 'pendingEligibility', status: 'EligibilityReview', label: 'Pending eligibility', hint: 'Submitted, not screened', icon: ClipboardCheck },
  { key: 'underReview', status: 'UnderReview', label: 'Awaiting Committee', hint: 'Eligibility approved', icon: Users },
  { key: 'committeeApproved', status: 'CommitteeApproved', label: 'Awaiting Board', hint: 'Committee approved', icon: Gavel },
  { key: 'needsMoreInformation', status: 'NeedsMoreInformation', label: 'Pending further information', hint: 'Waiting for the applicant', icon: FileClock },
];

export default function AwaitingDecisionCard() {
  const { data, isLoading, isError, refetch } = useAwaitingDecision({ page: 1, pageSize: 1 });

  return (
    <section
      data-testid="awaiting-decision-card"
      aria-labelledby="awaiting-decision-title"
      className="glass rounded-2xl p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="awaiting-decision-title" className="text-[15px] font-bold text-slate-900 dark:text-white">
          Awaiting decision
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Eligibility, Committee, then Board{data ? ` • ${data.total} open` : ''}
        </span>
      </div>
      {isError ? (
        <DashboardError message="The counts could not be loaded." onRetry={refetch} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {STAGES.map(({ key, status, label, hint, icon: Icon }) => (
            <li key={key}>
              <Link
                to={`/participants?applicationStatus=${status}`}
                data-testid={`awaiting-${status}`}
                aria-label={`${label}: ${isLoading ? 'loading' : (data?.[key] ?? 0)}. Open the list`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[color:var(--glass-border)] bg-white/50 dark:bg-white/[0.03] p-3 transition-colors hover:border-[#2563EB]/50 hover:bg-[#2563EB]/[0.06]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#7aa7ff]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {isLoading ? (
                    <Skeleton className="h-7 w-8" />
                  ) : (
                    <span data-testid="count" className="text-2xl font-bold text-slate-900 dark:text-white">
                      {data?.[key] ?? 0}
                    </span>
                  )}
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
