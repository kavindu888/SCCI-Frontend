import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArchiveRestore } from 'lucide-react';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useApiMutation } from '@/hooks/useApiMutation';
import * as applicationsApi from '@/api/membershipApplications.api';

// P4c-4: old "BoardApproved" applications (before Release 1) without a member used to be finalized as a side effect
// of loading the pending list. Now an administrator does it here, explicitly, and each one is logged.
export default function LegacyBoardApprovedPanel() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['applications', 'legacy-board-approved'],
    queryFn: applicationsApi.legacyBoardApproved,
  });
  const finalize = useApiMutation({
    mutationFn: applicationsApi.finalizeLegacyBoardApproved,
    invalidate: () => [['applications'], ['participants'], ['dashboard']],
    success: (r) => `${r.finalized} application(s) finalized as members.`,
  });
  const count = data?.count ?? 0;

  // Nothing waiting (or still loading): show nothing, not an empty box.
  if (isLoading || (!isError && count === 0)) return null;

  return (
    <section
      aria-labelledby="legacy-board-approved-title"
      className="rounded-xl border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 p-4 space-y-3"
    >
      <div className="flex items-start gap-3">
        <ArchiveRestore className="h-5 w-5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" aria-hidden />
        <div className="space-y-1">
          <h3 id="legacy-board-approved-title" className="text-sm font-semibold text-slate-900 dark:text-white">
            Board approvals recorded before Release 1
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Applications marked Board approved by the old system that never became members. Finalizing creates the member
            code for each one and records it in the application log. No bill is created automatically.
          </p>
        </div>
      </div>
      {isError ? (
        <p className="text-xs text-rose-600">Could not load the list.</p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-700 dark:text-slate-300" data-testid="legacy-board-approved-count">
            {isLoading ? 'Checking…' : count === 0 ? 'None waiting.' : `${count} waiting: ${data.items.map((i) => i.displayName).join(', ')}`}
          </p>
          <LoadingButton
            type="button"
            size="sm"
            disabled={count === 0}
            loading={finalize.isPending}
            onClick={() => finalize.mutate(undefined, { onSuccess: () => queryClient.invalidateQueries({ queryKey: ['applications', 'legacy-board-approved'] }) })}
          >
            Finalize {count > 0 ? count : ''} as members
          </LoadingButton>
        </div>
      )}
    </section>
  );
}
