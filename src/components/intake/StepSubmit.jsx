import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CircleX, ExternalLink, KeyRound, RefreshCw, User, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ApplicationStatusBadge } from '@/components/common/Common';
import { Section } from '@/components/applications/DecisionSections';
import { ApprovalPanel, EligibilityChecklist, SubmitForReview } from '@/components/applications/ApplicationWorkflow';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useAdminOverrideActivate } from '@/hooks/useMembershipApplications';
import { normalizeStatus } from '@/lib/applicationStatus';
import { applicationStatusLabel, formatDate, humanize, todayDateOnly } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';

const P = PERMISSIONS.Application;

// Administrator activation of a member approved outside the system (legacy paper records). The Committee and Board
// stages are skipped, so the reason is mandatory and logged.
function LegacyActivation({ application }) {
  const [open, setOpen] = useState(false);
  const [membershipNo, setMembershipNo] = useState('');
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [date, setDate] = useState(todayDateOnly());
  const activate = useAdminOverrideActivate(application.id);

  return (
    <div className="rounded-xl border border-purple-300 bg-purple-50/50 p-4 dark:border-purple-500/30 dark:bg-purple-950/20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <KeyRound className="mt-0.5 h-5 w-5 text-purple-700 dark:text-purple-300" />
          <div>
            <h4 className="text-sm font-semibold text-purple-950 dark:text-purple-100">Activate an existing member (legacy record)</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              For members approved on paper before this system. Skips the Committee and Board stages; the reason is logged.
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen((v) => !v)}>
          {open ? 'Cancel' : 'Activate legacy member'}
        </Button>
      </div>
      {open && (
        <form
          className="mt-4 grid gap-3 border-t border-purple-200 pt-4 dark:border-purple-900/60 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason.trim()) return;
            activate.mutate({
              justification: reason.trim(),
              membershipNo: membershipNo.trim() || null,
              overrideReference: reference.trim() || null,
              overrideDate: date || null,
            });
          }}
        >
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="legacy-reason">Reason (required)</Label>
            <Textarea
              id="legacy-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Approved by the Board in 2019, minutes ref. BOD 04/2019"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="legacy-no">Existing membership number (optional)</Label>
            <Input id="legacy-no" autoCase={false} value={membershipNo} onChange={(e) => setMembershipNo(e.target.value)} placeholder="Blank: next SCCI-M-YYYY-NNNN" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="legacy-ref">Approval reference (optional)</Label>
            <Input id="legacy-ref" autoCase={false} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Minutes or file reference" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="legacy-date">Approval date</Label>
            <Input id="legacy-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="flex items-end justify-end">
            <LoadingButton type="submit" loading={activate.isPending} disabled={!reason.trim()} className="gap-2 bg-purple-600 text-white hover:bg-purple-700">
              Activate as member
            </LoadingButton>
          </div>
        </form>
      )}
    </div>
  );
}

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
        <div key={k} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <dt className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">{k}</dt>
          <dd className="text-sm font-semibold text-slate-900 dark:text-white">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

// Step 5: submit. An administrator continues with the Committee and Board decisions right here (same components and
// rules as the application page); everyone else ends with "what happens next" and a link to the application.
export default function StepSubmit({ application, participant, onStartAnother, onBack }) {
  const { can, isAdmin } = useCurrentUser();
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
    return (
      <Section title="Step 5: Submit" description="Check the details and the eligibility rules, then submit the application for review.">
        <div className="space-y-6">
          <Summary application={application} participant={participant} />
          <EligibilityChecklist checks={application.eligibilityChecks} />
          {isAdmin() && <LegacyActivation application={application} />}
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800/60">
            {onBack ? (
              <Button type="button" variant="outline" onClick={onBack} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to application
              </Button>
            ) : (
              <div />
            )}
            {can(P.Submit) ? (
              <div className="w-full max-w-xl">
                <SubmitForReview application={application} />
              </div>
            ) : (
              <p className="text-sm text-slate-500">You do not have permission to submit applications.</p>
            )}
          </div>
        </div>
      </Section>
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
    UnderReview: 'Submitted, awaiting Committee decision',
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
              <li>The Membership Development Committee reviews the application.</li>
              <li>After the Committee approves, the Board of Directors decides.</li>
              <li>On Board approval the member code is assigned and the first bill is created.</li>
            </ol>
          </div>
        )}
      </Section>
      {canDecide && <ApprovalPanel application={application} />}
      {isAdmin() && status !== 'Rejected' && <LegacyActivation application={application} />}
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
