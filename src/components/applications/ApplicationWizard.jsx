import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  FileText,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { ProposerPicker, Section } from './DecisionSections';
import { useSearchParams } from 'react-router-dom';
import { ApplicationStatusHeader, ApprovalPanel, EligibilityPanel } from './ApplicationWorkflow';
import ParticipantDocumentsTab from '@/components/participants/ParticipantDocumentsTab';
import { useParticipant } from '@/hooks/useParticipants';
import { normalizeStatus } from '@/lib/applicationStatus';
import { currentStage } from '@/lib/approvalStages';
import ReasonsToJoinInput from './ReasonsToJoinInput';
import { CategoryDataDisplay } from './CategorySpecificFormFields';

const STEPS = [
  { label: 'Reasons & Proposer', icon: UserCheck, desc: 'Membership motivation & nominator' },
  { label: 'Documents', icon: FileText, desc: 'Verification files dropzone' },
  { label: 'Eligibility & submit', icon: ShieldCheck, desc: 'Rule check and Eligibility decision' },
  { label: 'Review & approval', icon: CheckCircle2, desc: 'Committee, then Board' },
];

const P = PERMISSIONS.Application;

// The stepper status is driven by the SERVER's application: its status and, when pending, the stage that asked.
function stepState(application) {
  const status = normalizeStatus(application.status);
  if (status === 'Draft') return { done: [], current: [0, 1, 2] };
  if (status === 'Approved') return { done: [0, 1, 2, 3], current: [] };
  if (status === 'Rejected') return { done: [0, 1, 2], current: [] };
  return currentStage(application) === 'Eligibility' ? { done: [0, 1], current: [2] } : { done: [0, 1, 2], current: [3] };
}

// Opens on the step that holds the current stage's decision.
function getDefaultStep(application) {
  if (normalizeStatus(application.status) === 'Draft') return 0;
  return currentStage(application) === 'Eligibility' ? 2 : 3;
}

function Stepper({ application, activeIndex, onSelectStep }) {
  const { done, current } = stepState(application);

  return (
    <div className="rounded-xl bg-white dark:bg-[#0c0e15] border border-slate-200/80 dark:border-slate-800 shadow-xs p-2.5">
      <ol className="grid grid-cols-2 lg:flex lg:flex-nowrap items-center justify-between gap-2" aria-label="Application progress">
        {STEPS.map((s, i) => {
          const isDone = done.includes(i);
          const isCurrentServer = current.includes(i);
          const isSelected = i === activeIndex;

          return (
            <li key={s.label} className="flex items-center gap-2 flex-1 min-w-0 lg:min-w-[130px]" aria-current={isSelected ? 'step' : undefined}>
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
                  <p className="tracking-wide leading-tight">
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
  const { data: participant } = useParticipant(application?.participantId);
  const { can } = useCurrentUser();
  // ?step=0 opens a step directly (a missing checklist item links here).
  const [stepParams] = useSearchParams();
  const requestedStep = stepParams.get('step');
  const [activeStep, setActiveStep] = useState(() => (/^[0-3]$/.test(requestedStep ?? '') ? Number(requestedStep) : getDefaultStep(application)));
  const [stepFor, setStepFor] = useState(requestedStep);
  if (stepFor !== requestedStep) {
    setStepFor(requestedStep);
    if (/^[0-3]$/.test(requestedStep ?? '')) setActiveStep(Number(requestedStep));
  }
  // When the status changes (submitted, decided, sent back for information), show the step that needs attention.
  const at = `${normalizeStatus(application.status)}:${currentStage(application)}`;
  const [shownFor, setShownFor] = useState(at);
  if (shownFor !== at) {
    setShownFor(at);
    setActiveStep(getDefaultStep(application));
  }

  // Reasons, proposer and documents can change while the application is a draft or pending further information.
  const isDraft = ['Draft', 'NeedsMoreInformation'].includes(normalizeStatus(application.status));

  return (
    <div className="space-y-6">
      {/* Stepper with Stage Selector */}
      <Stepper
        application={application}
        activeIndex={activeStep}
        onSelectStep={setActiveStep}
      />

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <ApplicationStatusHeader application={application} />
      </div>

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
                  <h3 className="mb-3 font-semibold text-slate-900 dark:text-white text-sm">Reasons to join (exactly 3)</h3>
                  <ReasonsToJoinInput
                    application={application}
                    editable={isDraft && can(P.AddReason)}
                  />
                </div>

                <div className="pt-4 border-t border-white/[0.08]">
                  <h3 className="mb-3 font-semibold text-slate-900 dark:text-white text-sm">Proposer</h3>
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
              description="Mandatory before Eligible: the profile photo and the NIC or passport copy of an individual, and the BR certificate of every business. Up to 3 other documents are optional."
            >
              <div className="space-y-6">
                <ParticipantDocumentsTab participant={participant} canManage={isDraft && can(P.AttachDocument)} />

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
                Proceed to eligibility &amp; submit <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Stage 2: Eligibility Review */}
        {activeStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <EligibilityPanel application={application} />

            {/* Bottom Navigation */}
            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" onClick={() => setActiveStep(1)} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to Documents
              </Button>
              <Button onClick={() => setActiveStep(3)} className="gap-2">
                Proceed to review &amp; approval <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Stage 3: Approvals Workflow (Two-Stage Lock with Visual Padlock) */}
        {activeStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <ApprovalPanel application={application} showTimeline={false} />

            {/* Bottom Navigation */}
            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" onClick={() => setActiveStep(2)} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to eligibility
              </Button>

            </div>
          </div>
        )}
      </div>
    </div>
  );
}
