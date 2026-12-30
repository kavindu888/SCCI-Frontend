import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CircleX, ExternalLink, RefreshCw, User, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApplicationStatusBadge } from '@/components/common/Common';
import { Section } from '@/components/applications/DecisionSections';
import { MemberSheetReview } from '@/components/intake/MemberSheetCard';
import { ApprovalPanel } from '@/components/applications/ApplicationWorkflow';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { normalizeStatus } from '@/lib/applicationStatus';
import { applicationStatusLabel, formatDate, humanize } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';

const P = PERMISSIONS.Application;

function Summary({ application, participant }) {
  const items = [
    ['Applicant', participant?.displayName],
    ['Category', humanize(application.categoryApplied)],
    ['Reasons to join', application.reasonsToJoin?.length ? application.reasonsToJoin.join('; ') : 'None recorded'],
    ['Documents', `${application.supportingDocuments?.length ?? 0} attached`],
  ];
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="rounded-xl border border-[color:var(--glass-border)] bg-white/55 p-4 dark:bg-white/[0.03]">
          <dt className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">{k}</dt>
          <dd className="text-sm font-semibold text-slate-900 dark:text-white">{v}</dd>
        </div>
      ))}
      <MemberSheetReview participant={participant} />
    </dl>
  );
}

// Step 5: submit. An administrator continues with the Eligibility, Committee and Board decisions right here (same components and
// rules as the application page); everyone else ends with "what happens next" and a link to the application.
export default function StepSubmit({ application, participant, onStartAnother, onBack }) {
  const { can } = useCurrentUser();
  const queryClient = useQueryClient();
  // The eligibility checks come with the application. Re-read them on arrival, so a document added on an earlier
  // step (or in another tab) is never reported missing here (P4b-9).
  const applicationId = application?.id;
  useEffect(() => {
    if (applicationId) queryClient.invalidateQueries({ queryKey: ['application', applicationId] });
  }, [applicationId, queryClient]);
  if (!application) return <Skeleton className="h-48 w-full rounded-xl" />;

  const status = normalizeStatus(application.status);
  const open = status === 'Draft' || status === 'NeedsMoreInformation';
  const canDecide = can(P.Approve);

  if (open) {
    // P7a-6: the eligibility checks and the Submit button are in the right column.
    return (
      <>
      <Section title="Step 5: Submit" description="Check the details here and the eligibility rules in the right column, then submit the application for review.">
        <div className="space-y-6">
          <Summary application={application} participant={participant} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--glass-border)] pt-4">
            {onBack ? (
              <Button type="button" variant="outline" onClick={onBack} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to application
              </Button>
            ) : (
              <div />
            )}
            {can(P.Submit) ? (
              <p className="text-sm text-slate-600 dark:text-slate-300" data-testid="submit-in-rail">
                Submit from <strong>Eligibility checks</strong> on the right.
              </p>
            ) : (
              <p className="text-sm text-slate-500">You do not have permission to submit applications.</p>
            )}
          </div>
        </div>
      </Section>
      {canDecide && status === 'NeedsMoreInformation' && <div className="mt-6"><ApprovalPanel application={application} /></div>}
      </>
    );
  }

  if (status === 'Approved') {
    return (
      <div className="space-y-6">
        <ApprovalPanel application={application} />
        <div className="space-y-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-center dark:border-emerald-500/40 dark:bg-emerald-500/10">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Membership granted</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {participant?.displayName} is now an active member{application.resultingMembershipNo ? ` (${application.resultingMembershipNo})` : ''}.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button onClick={onStartAnother} className="gap-2">
              <UserPlus className="h-4 w-4" /> Register next applicant
            </Button>
            <Button variant="outline" asChild className="gap-2">
              <Link to={`/participants/${application.participantId}`}>
                <User className="h-4 w-4" /> View participant
              </Link>
            </Button>
            {application.resultingMemberId && (
              <Button variant="outline" asChild className="gap-2">
                <Link to={`/members/${application.resultingMemberId}`}>
                  <ExternalLink className="h-4 w-4" /> View member record
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // What the application waits for now (the approval flow is Committee, then Board).
  const waiting = {
    EligibilityReview: 'Submitted, awaiting the Eligibility decision',
    UnderReview: 'Eligible, awaiting Committee decision',
    CommitteeApproved: 'Committee approved, awaiting Board decision',
    Rejected: 'Not approved. The application is closed.',
  }[status] ?? applicationStatusLabel(status);

  return (
    <div className="space-y-6">
      <Section title="Step 5: Submit" description="The application is in review.">
        <div
          data-testid="submitted-banner"
          role="status"
          className={
            status === 'Rejected'
              ? 'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-500/40 dark:bg-rose-500/10'
              : 'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-500/40 dark:bg-emerald-500/10'
          }
        >
          <div className="flex items-center gap-3">
            {status === 'Rejected' ? (
              <CircleX className="h-6 w-6 text-rose-600 dark:text-rose-400" />
            ) : (
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-white">{waiting}</h3>
                <ApplicationStatusBadge status={application.status} />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {participant?.displayName} ({humanize(application.categoryApplied)}) · submitted {formatDate(application.submittedDate)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={onStartAnother} className="gap-1.5">
              <UserPlus className="h-4 w-4" /> Register another applicant
            </Button>
            <Button asChild size="sm" className="gap-1.5">
              <Link to={`/applications/${application.id}`}>
                <ExternalLink className="h-3.5 w-3.5" /> Open application review
              </Link>
            </Button>
          </div>
        </div>
        {!canDecide && (
          <div className="mt-4 space-y-2 rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800" data-testid="what-happens-next">
            <h3 className="font-semibold text-slate-900 dark:text-white">What happens next</h3>
            <ol className="list-decimal space-y-1 pl-5 text-slate-600 dark:text-slate-400">
              <li>Eligibility is screened.</li>
              <li>The Membership Development Committee reviews the application.</li>
              <li>After the Committee approves, the Board of Directors decides.</li>
              <li>On Board approval the member code is assigned. No bill is created automatically.</li>
            </ol>
          </div>
        )}
      </Section>
      {canDecide && <ApprovalPanel application={application} />}
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="outline" asChild className="gap-2">
          <Link to={`/participants/${application.participantId}`}>
            <User className="h-4 w-4" /> View participant
          </Link>
        </Button>
        <Button onClick={onStartAnother} className="gap-2">
          <RefreshCw className="h-4 w-4" /> Start another intake
        </Button>
      </div>
    </div>
  );
}
