import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  FileCheck,
  FileText,
  Lock,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useSubmitApplication } from '@/hooks/useMembershipApplications';
import { cn } from '@/lib/utils';
import { formatDate, humanize } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import {
  ApprovalsSection,
  EligibilitySection,
  ProposerPicker,
  Section,
} from './DecisionSections';
import DocumentChecklist, { missingMandatoryDocuments } from './DocumentChecklist';
import ReasonsToJoinInput from './ReasonsToJoinInput';
import { CategoryDataDisplay } from './CategorySpecificFormFields';

const STEPS = [
  { label: 'Reasons & Proposer', icon: UserCheck, desc: 'Membership motivation & nominator' },
  { label: 'Documents', icon: FileText, desc: 'Verification files dropzone' },
  { label: 'Eligibility', icon: ShieldCheck, desc: 'Administrative review' },
  { label: 'Approvals', icon: CheckCircle2, desc: 'Committee & Board review' },
];

const P = PERMISSIONS.Application;

// The stepper status is driven by the SERVER's application.status.
function stepState(status) {
  switch (status) {
    case 'Draft':
      return { done: [], current: [0, 1] };
    case 'Submitted':
      return { done: [0, 1], current: [2] };
    case 'UnderReview':
    case 'CommitteeApproved':
    case 'BoardApproved':
      return { done: [0, 1, 2], current: [3] };
    case 'Approved':
      return { done: [0, 1, 2, 3], current: [] };
    default: // Rejected
      return { done: [], current: [] };
  }
}

function getDefaultStep(status) {
  switch (status) {
    case 'Draft':
      return 0;
    case 'Submitted':
      return 2;
    case 'UnderReview':
    case 'CommitteeApproved':
    case 'BoardApproved':
    case 'Approved':
      return 3;
    default:
      return 0;
  }
}

function Stepper({ status, activeIndex, onSelectStep }) {
  const { done, current } = stepState(status);

  return (
    <div className="rounded-xl bg-white dark:bg-[#0c0e15] border border-slate-200/80 dark:border-slate-800 shadow-xs p-2.5">
      <ol className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 overflow-x-auto" aria-label="Application progress">
        {STEPS.map((s, i) => {
          const isDone = done.includes(i);
          const isCurrentServer = current.includes(i);
          const isSelected = i === activeIndex;

          return (
            <li key={s.label} className="flex items-center gap-2 flex-1 min-w-[130px]" aria-current={isSelected ? 'step' : undefined}>
              <button
                type="button"
                onClick={() => onSelectStep(i)}
                className={cn(
                  'group relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200 outline-none select-none cursor-pointer',
                  // Currently selected focused step: Solid Theme Color
                  isSelected &&
                    'bg-blue-600 text-white shadow-xs font-semibold',
                  // Completed step according to server
                  isDone && !isSelected &&
                    'bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40',
                  // Current step on server but not selected
                  isCurrentServer && !isSelected &&
                    'bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-blue-900/40',
                  // Future / inactive: Clean Neutral Outline
                  !isDone && !isCurrentServer && !isSelected &&
                    'bg-white dark:bg-[#121520] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 shadow-xs'
                )}
              >
                {/* Step badge */}
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold transition-all duration-200',
                    isSelected && 'bg-white text-blue-600 shadow-xs',
                    isDone && !isSelected && 'bg-emerald-600 text-white',
                    !isDone && !isSelected && 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  )}
                >
                  {isDone ? <Check className="h-3 w-3 stroke-[2.5]" /> : <span>{i + 1}</span>}
                </span>

                <div className="min-w-0 text-left">
                  <p className="truncate tracking-wide">
                    {s.label}
                  </p>
                </div>
              </button>

              {/* Connecting chevron */}
              {i < STEPS.length - 1 && (
                <ChevronRight className="hidden lg:block h-3.5 w-3.5 shrink-0 text-slate-600" />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function ApplicationWizard({ application }) {
  const { can } = useCurrentUser();
  const submit = useSubmitApplication(application.id);

  const [activeStep, setActiveStep] = useState(() => getDefaultStep(application.status));

  const isDraft = application.status === 'Draft';
  const missing = missingMandatoryDocuments(application);

  return (
    <div className="space-y-6">
      {/* Stepper with Stage Selector */}
      <Stepper
        status={application.status}
        activeIndex={activeStep}
        onSelectStep={setActiveStep}
      />

      {/* Rejection Alert */}
      {application.status === 'Rejected' && (
        <div
          role="status"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-200 shadow-lg"
        >
          <span className="font-bold text-white">This application was rejected.</span>
          {application.eligibilityNotes ? ` Notes: ${application.eligibilityNotes}` : ''}
        </div>
      )}

      {/* Clean Focused Step View (No infinite vertical scroll) */}
      <div className="transition-all duration-300">
        {/* Category Specific Summary Card */}
        {application.categoryData && (
          <div className="mb-6">
            <CategoryDataDisplay
              category={application.categoryApplied}
              data={application.categoryData}
            />
          </div>
        )}

        {/* Stage 0: Reasons to join & Proposer nomination */}
        {activeStep === 0 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <Section
              title="Stage 1: Reasons to Join & Proposer"
              description="Provide motivation for joining the chamber and nominate an eligible proposer."
            >
              <div className="space-y-6">
                <div>
                  <h3 className="mb-3 font-semibold text-white text-sm">Reasons to Join (Up to 3)</h3>
                  <ReasonsToJoinInput
                    application={application}
                    editable={isDraft && can(P.AddReason)}
                  />
                </div>

                <div className="pt-4 border-t border-white/[0.08]">
                  <h3 className="mb-3 font-semibold text-white text-sm">Proposer Representative</h3>
                  <ProposerPicker
                    application={application}
                    editable={isDraft && can(P.NominateProposer)}
                  />
                </div>
              </div>
            </Section>

            {/* Bottom Navigation */}
            <div className="flex justify-end pt-2">
              <Button onClick={() => setActiveStep(1)} className="gap-2">
                Proceed to Documents <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Stage 1: Supporting Documents with Drag & Drop Dropzone */}
        {activeStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <Section
              title="Stage 2: Supporting Documents"
              description="Attach all mandatory documents via the drag & drop verification dropzone."
            >
              <div className="space-y-6">
                <DocumentChecklist
                  application={application}
                  editable={isDraft && can(P.AttachDocument)}
                />

                {isDraft && can(P.Submit) && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.08]">
                    <div>
                      {missing.length > 0 ? (
                        <p className="text-xs text-amber-300 font-medium" role="status">
                          ⚠️ Missing files for: {missing.map((d) => humanize(d.type)).join(', ')}
                        </p>
                      ) : (
                        <p className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" />
                          All mandatory documents attached. Ready to submit!
                        </p>
                      )}
                    </div>
                    <LoadingButton
                      loading={submit.isPending}
                      disabled={missing.length > 0}
                      onClick={() => submit.mutate()}
                      className="gap-2"
                    >
                      <Send className="h-4 w-4" />
                      Submit Application
                    </LoadingButton>
                  </div>
                )}

                {application.submittedDate && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-xs text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Submitted on {formatDate(application.submittedDate)}.</span>
                  </div>
                )}
              </div>
            </Section>

            {/* Bottom Navigation */}
            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" onClick={() => setActiveStep(0)} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to Reasons
              </Button>
              <Button onClick={() => setActiveStep(2)} className="gap-2">
                Proceed to Eligibility <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Stage 2: Eligibility Review */}
        {activeStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <EligibilitySection application={application} />

            {/* Bottom Navigation */}
            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" onClick={() => setActiveStep(1)} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to Documents
              </Button>
              <Button onClick={() => setActiveStep(3)} className="gap-2">
                Proceed to Approvals <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Stage 3: Approvals Workflow (Two-Stage Lock with Visual Padlock) */}
        {activeStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <ApprovalsSection application={application} />

            {/* Bottom Navigation */}
            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" onClick={() => setActiveStep(2)} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to Eligibility
              </Button>
              <span className="text-xs text-slate-500 font-medium">Final Application Stage</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
