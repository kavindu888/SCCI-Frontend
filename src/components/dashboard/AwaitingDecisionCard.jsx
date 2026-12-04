import { Link } from 'react-router-dom';
import { ArrowRight, FileClock, Gavel, Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useAwaitingDecision } from '@/hooks/useDashboard';

// P4b-12: applications waiting for a decision, per review stage. Each count opens the Applications list filtered to
// exactly those applicants (the API counts them the same way the list filters them).
const STAGES = [
  { key: 'underReview', status: 'UnderReview', label: 'Under review', hint: 'Awaiting Committee', icon: Users },
  { key: 'committeeApproved', status: 'CommitteeApproved', label: 'Awaiting Board', hint: 'Committee approved', icon: Gavel },
  { key: 'needsMoreInformation', status: 'NeedsMoreInformation', label: 'Pending further information', hint: 'Waiting for the applicant', icon: FileClock },
];

export default function AwaitingDecisionCard() {
  const { data, isLoading, isError } = useAwaitingDecision();

  return (
    <section
      data-testid="awaiting-decision-card"
      aria-labelledby="awaiting-decision-title"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0f1423]"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="awaiting-decision-title" className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          Awaiting decision
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">Committee, then Board</span>
      </div>
      {isError ? (
        <p className="text-sm text-rose-600 dark:text-rose-400">The counts could not be loaded.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-3">
          {STAGES.map(({ key, status, label, hint, icon: Icon }) => (
            <li key={key}>
              <Link
                to={`/participants?applicationStatus=${status}`}
                data-testid={`awaiting-${status}`}
                aria-label={`${label}: ${isLoading ? 'loading' : (data?.[key] ?? 0)}. Open the list`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 transition-colors hover:border-blue-400 hover:bg-blue-50/50 dark:border-slate-800 dark:hover:border-sky-600 dark:hover:bg-sky-950/30"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-sky-400">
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
