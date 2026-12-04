import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  RefreshCw,
  Send,
  ShieldAlert,
  User,
  UserPlus,
  Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/common/Common';
import { ApprovalsSection, EligibilitySection, Section } from '@/components/applications/DecisionSections';
import { missingMandatoryDocuments } from '@/components/applications/DocumentChecklist';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useSubmitApplication, useAdminOverrideActivate } from '@/hooks/useMembershipApplications';
import { formatDate, humanize } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';

const P = PERMISSIONS.Application;

// Step 5: submit. If the person doing intake can also record eligibility / approvals, the decision sections appear
// right here (same components, same rules as the application page). Otherwise (the usual case: the person doing
// intake is not the one approving) the wizard ends with a clear "what happens next" and a link back to the application.
export default function StepSubmit({ application, participant, onStartAnother, onBack }) {
  const { can } = useCurrentUser();
  const submit = useSubmitApplication(application?.id);
  const adminOverride = useAdminOverrideActivate(application?.id);

  const [isAdminOverride, setIsAdminOverride] = useState(false);
  const [overrideMemberNo, setOverrideMemberNo] = useState('');
  const [overrideJustification, setOverrideJustification] = useState('Administrative Fast-Track / Legacy Data Entry Override');
  const [overrideDate, setOverrideDate] = useState(new Date().toISOString().split('T')[0]);

  if (!application) return <Skeleton className="h-48 w-full bg-white/[0.06] rounded-xl" />;

  const isDraft = application.status === 'Draft';
  const missing = missingMandatoryDocuments(application);
  const canDecide = can(P.RecordEligibility) || can(P.RecordApproval) || can(P.Approve);
  const canOverride = can(P.Approve) || can(P.RecordApproval);

  const handleAdminOverride = () => {
    adminOverride.mutate({
      membershipNo: overrideMemberNo.trim() || null,
      justification: overrideJustification.trim(),
      overrideDate: overrideDate,
    });
  };

  if (isDraft) {
    return (
      <Section
        title="Step 5: Submit"
        description="Check the details, then submit the application for review."
      >
        <div className="space-y-6">
          {/* Review Grid */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">
                Applicant
              </dt>
              <dd className="font-semibold text-slate-900 dark:text-white text-sm">{participant?.displayName}</dd>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">
                Category
              </dt>
              <dd className="font-semibold text-blue-600 dark:text-cyan-300 text-sm">
                {humanize(application.categoryApplied)}
              </dd>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">
                Reasons to join
              </dt>
              <dd className="text-slate-700 dark:text-slate-300 text-sm">
                {application.reasonsToJoin?.length ? application.reasonsToJoin.join('; ') : '-'}
              </dd>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">
                Documents
              </dt>
              <dd className="text-slate-700 dark:text-slate-300 text-sm">
                {application.supportingDocuments?.length ?? 0} attached
              </dd>
            </div>
          </div>

          {/* Missing document warning */}
          {missing.length > 0 && (
            <div
              className="flex items-start gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-900 dark:text-red-200 text-sm"
              role="status"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
              <div>
                <p className="font-semibold text-red-950 dark:text-white">Missing Mandatory Documents</p>
                <p className="text-xs text-red-800 dark:text-red-200 mt-0.5">
                  Missing a file for: {missing.map((d) => humanize(d.type)).join(', ')}. Go back to Step 4 to attach it.
                </p>
              </div>
            </div>
          )}

          {/* Admin Override Toggle & Direct Activation Box */}
          {canOverride && (
            <div className="rounded-2xl border-2 border-purple-500/30 bg-purple-50/40 dark:bg-purple-950/20 p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-purple-600 text-white flex items-center justify-center">
                    <KeyRound className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-purple-950 dark:text-purple-200 uppercase tracking-wide flex items-center gap-2">
                      Admin Override &amp; Fast-Track Activation
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-200 text-purple-900 dark:bg-purple-900 dark:text-purple-200">
                        Admin Privileged
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Bypass mandatory documents and governance stages to immediately activate member (essential for legacy data entry).
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAdminOverride}
                    onChange={(e) => setIsAdminOverride(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-purple-600"></div>
                </label>
              </div>

              {isAdminOverride && (
                <div className="pt-3 border-t border-purple-200 dark:border-purple-900/60 space-y-3 animate-in fade-in duration-200">
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Permanent Member Number (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="Leave blank for automatic SCCI-M-YYYY-NNNN"
                        value={overrideMemberNo}
                        onChange={(e) => setOverrideMemberNo(e.target.value)}
                        className="w-full rounded-lg border border-purple-300 dark:border-purple-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Override Justification / Ref
                      </label>
                      <input
                        type="text"
                        value={overrideJustification}
                        onChange={(e) => setOverrideJustification(e.target.value)}
                        className="w-full rounded-lg border border-purple-300 dark:border-purple-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <LoadingButton
                      loading={adminOverride.isPending}
                      onClick={handleAdminOverride}
                      className="gap-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-xs"
                    >
                      <Zap className="h-4 w-4" />
                      ⚡ Fast-Track / Admin Override: Activate Immediately
                    </LoadingButton>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Submit action */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60">
            {onBack ? (
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="gap-2 text-slate-700 dark:text-slate-300"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to application
              </Button>
            ) : <div />}
            {can(P.Submit) ? (
              <LoadingButton
                loading={submit.isPending}
                disabled={missing.length > 0}
                onClick={() => submit.mutate()}
                className="gap-2"
              >
                <Send className="h-4 w-4" />
                Submit application
              </LoadingButton>
            ) : (
              <p className="text-sm text-slate-400">You do not have permission to submit applications.</p>
            )}
          </div>
        </div>
      </Section>
    );
  }

  return (
    <div className="space-y-6">
      <Section
        title="Step 5: Submit"
        description="The application has been submitted successfully."
      >
        <div className="space-y-5 text-sm">
          {/* Submission confirmation banner with direct Save & Exit options */}
          <div className="rounded-2xl border-2 border-emerald-500/40 bg-gradient-to-r from-emerald-500/10 via-blue-500/5 to-transparent p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                  <CheckCircle2 className="h-6 w-6 stroke-[2.5]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      Application Successfully Submitted!
                    </h3>
                    <StatusBadge status={application.status} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {participant?.displayName} ({humanize(application.categoryApplied)}) · Submitted on {formatDate(application.submittedDate || new Date())}
                  </p>
                </div>
              </div>

              {/* Action Buttons: Return to Participant or Open Application */}
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    sessionStorage.removeItem('scci_intake_wizard');
                    sessionStorage.removeItem('intake_wizard_state');
                    onStartAnother?.();
                  }}
                  className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs h-9 text-xs cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Register Another Applicant</span>
                </Button>

                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="gap-2 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 font-semibold shadow-xs h-9 text-xs cursor-pointer"
                  onClick={() => {
                    sessionStorage.removeItem('scci_intake_wizard');
                    sessionStorage.removeItem('intake_wizard_state');
                  }}
                >
                  <Link to={`/participants/${application.participantId}`}>
                    <User className="h-4 w-4" />
                    <span>Go to Participant Profile</span>
                  </Link>
                </Button>

                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="gap-1.5 h-9 text-xs font-semibold border-slate-300 dark:border-slate-700"
                >
                  <Link to={`/applications/${application.id}`}>
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open Application Details</span>
                  </Link>
                </Button>
              </div>
            </div>

            {/* Workflow guidance info */}
            <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 border border-emerald-500/20 p-3 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">Governance Notice:</span>
              <span>
                All details have been securely recorded in the Chamber registry. Committee and Board approvals will be unlocked sequentially as screening decisions are logged below, or you can return to the participant record anytime to proceed when meetings occur.
              </span>
            </div>
          </div>

          {!canDecide && (
            <div
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3"
              data-testid="what-happens-next"
            >
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm tracking-wide">What happens next</h3>
              <ol className="list-decimal space-y-1.5 pl-5 text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                <li>An officer reviews the application and records whether the applicant is eligible.</li>
                <li>The Membership Development Committee, then the Board of Directors, record their decisions.</li>
                <li>Once both have approved, a membership number is assigned and the member record is created.</li>
              </ol>
              <div className="pt-2">
                <Link
                  className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 font-medium underline underline-offset-4 transition-colors"
                  to={`/applications/${application.id}`}
                >
                  Open the application <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </Section>

      {canDecide && (
        <>
          <EligibilitySection application={application} />
          {(can(P.RecordApproval) || can(P.Approve)) && <ApprovalsSection application={application} />}
          {canOverride && application.status !== 'Approved' && (
            <div className="rounded-2xl border-2 border-purple-500/30 bg-purple-50/40 dark:bg-purple-950/20 p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-purple-950 dark:text-purple-200 uppercase tracking-wide flex items-center gap-2">
                      Administrative Override: Fast-Track Member Activation
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-200 text-purple-900 dark:bg-purple-900 dark:text-purple-200">
                        Admin Privileged
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Bypass remaining Committee and Board meetings to immediately grant active membership with a permanent membership number.
                    </p>
                  </div>
                </div>
                <LoadingButton
                  loading={adminOverride.isPending}
                  onClick={handleAdminOverride}
                  className="gap-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs shadow-xs"
                >
                  <Zap className="h-4 w-4" />
                  ⚡ Fast-Track: Activate Immediately
                </LoadingButton>
              </div>
            </div>
          )}
        </>
      )}

      {/* Direct Action Buttons / Completion State */}
      {application?.status === 'Approved' ? (
        <div className="rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/10 p-6 text-center space-y-4 shadow-sm animate-in fade-in duration-300">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-md">
            <CheckCircle2 className="h-8 w-8 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Membership Successfully Granted!
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-lg mx-auto leading-relaxed">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{participant?.displayName}</span> is now an active registered member of SCCI. This intake lifecycle is 100% complete.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              onClick={onStartAnother}
              size="lg"
              className="gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              Register Next Applicant
            </Button>
            <Button variant="outline" asChild size="lg" className="gap-2">
              <Link to={`/participants/${application.participantId}`}>
                <User className="h-4 w-4" />
                View Participant Profile
              </Link>
            </Button>
            {application.resultingMemberId && (
              <Button variant="outline" asChild size="lg" className="gap-2">
                <Link to={`/members/${application.resultingMemberId}`}>
                  <ExternalLink className="h-4 w-4" />
                  View Member Record
                </Link>
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <Button variant="outline" asChild className="gap-2">
            <Link to={`/participants/${application.participantId}`}>
              <User className="h-4 w-4" />
              View participant
            </Link>
          </Button>
          <Button onClick={onStartAnother} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Start another intake
          </Button>
        </div>
      )}
    </div>
  );
}
