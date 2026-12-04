import { useEffect, useState } from 'react';
import { ArrowRight, Trash2, User, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { DetailSkeleton, PageHeader } from '@/components/common/Common';
import IntakeStepper from '@/components/intake/IntakeStepper';
import StepApplication from '@/components/intake/StepApplication';
import StepBusiness from '@/components/intake/StepBusiness';
import StepParticipant from '@/components/intake/StepParticipant';
import StepParticipantReview from '@/components/intake/StepParticipantReview';
import StepRepresentatives from '@/components/intake/StepRepresentatives';
import StepSubmit from '@/components/intake/StepSubmit';
import { useApplication, useDeleteDraftApplication } from '@/hooks/useMembershipApplications';
import { useParticipant, useDeleteParticipant } from '@/hooks/useParticipants';
import { humanize } from '@/lib/formatters';
import { rememberApplication } from '@/lib/recentApplications';

// ONE route for taking a new applicant from registration to a submitted application. Nothing here navigates: each
// step is a section of this page, and the ids the user produced (participant, application) live in this component's
// state and flow forward, so nothing is ever re-typed or re-searched.
//
// State is mirrored to sessionStorage so an accidental page refresh in the middle does not lose current progress.
// Once an application is Approved / completed, the wizard automatically resets so returning to New Intake always starts fresh!
const STORAGE_KEY = 'scci_intake_wizard';
const EMPTY = { participant: null, applicationId: null, step: 0, maxReached: 0 };

const loadState = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    if (parsed.step >= 4) {
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem('intake_wizard_state');
      return EMPTY;
    }
    return { ...EMPTY, ...parsed };
  } catch {
    return EMPTY;
  }
};

export default function IntakeWizardPage() {
  const [state, setStateRaw] = useState(loadState);
  const { participant: summary, applicationId, step, maxReached } = state;

  const setState = (patch) =>
    setStateRaw((prev) => {
      const next = { ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) };
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable: the wizard still works, it just won't survive a refresh */
      }
      return next;
    });

  // Live data for the lists inside the steps. The id itself comes from wizard state, not from a URL.
  const { data: participantData, isError: participantError } = useParticipant(summary?.id);
  // A user allowed to register but not to VIEW participants gets a 403 here; fall back to what registration returned
  // so the wizard still works (the lists just cannot refresh).
  const participant = participantData ?? (participantError && summary
    ? { ...summary, businessProfiles: [], representatives: [], wingEnrollments: [] }
    : undefined);
  const { data: application, isLoading: applicationLoading, isError: applicationError } = useApplication(applicationId);

  // advance to `to`, unlocking it; never beyond what has been completed
  const goTo = (to) => setState((prev) => ({ step: to, maxReached: Math.max(prev.maxReached, to) }));

  const deleteDraftApp = useDeleteDraftApplication(applicationId);
  const deleteParticipantMut = useDeleteParticipant(summary?.id);

  const startOver = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setStateRaw(EMPTY);
  };

  const handleDiscardIntake = async () => {
    let confirmPrompt = 'Are you sure you want to discard this intake session?';
    if (applicationId) {
      confirmPrompt = 'Are you sure you want to discard this intake session? The draft application will be permanently deleted from the database.';
    }

    if (!window.confirm(confirmPrompt)) return;

    try {
      if (applicationId) {
        await deleteDraftApp.mutateAsync();
      }
      if (summary?.id) {
        const deletePart = window.confirm(
          `Do you also want to remove the applicant "${summary.displayName}" (${summary.identifier}) completely from the participant directory?`
        );
        if (deletePart) {
          try {
            await deleteParticipantMut.mutateAsync();
          } catch {
            /* the mutation already shows the error toast; the intake is still reset below */
          }
        }
      }
      startOver();
      toast.success('Intake session and draft removed. Started fresh.');
    } catch {
      startOver();
      toast.success('Intake session reset.');
    }
  };

  // If the application in state has completed or was submitted, clear sessionStorage
  // so that navigating to New Intake later starts completely blank for the next person!
  useEffect(() => {
    if (application && application.status !== 'Draft') {
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem('intake_wizard_state');
    }
  }, [application]);

  useEffect(() => {
    if (participantError && summary?.id) {
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem('intake_wizard_state');
      setStateRaw(EMPTY);
    }
  }, [participantError, summary?.id]);

  const onParticipantDone = (p) =>
    setState({
      participant: { id: p.id, displayName: p.displayName, type: p.type, identifier: p.identifier, scciCode: p.scciCode },
      step: 1,
      maxReached: 1,
    });

  const onDrafted = (app) => {
    // app may be null when called from Change-Category / Reset (deleteMutation.onSuccess)
    if (app?.id) {
      rememberApplication({
        id: app.id,
        participantId: summary?.id,
        participantName: summary?.displayName,
        category: app.categoryApplied,
      });
    }
    setState({ applicationId: app?.id ?? null });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="New intake"
        description="Register an applicant and take them through to a submitted application, all on this page."
        actions={
          summary && (
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDiscardIntake}
                className="gap-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
                title="Discard intake and delete any draft application"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Discard Intake / Delete Draft
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={startOver}
                className="gap-1.5 text-xs border-slate-300 dark:border-slate-700 hover:border-blue-500"
                title="Clear current progress and register a new applicant"
              >
                <UserPlus className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                Register New Applicant
              </Button>
            </div>
          )
        }
      />

      {/* Stepper with Glowing Active Pill */}
      <IntakeStepper current={step} maxReached={maxReached} onGo={goTo} />

      {/* Active Applicant Summary Glass Card */}
      {summary && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 flex items-center justify-center text-blue-600 dark:text-sky-400 font-bold text-sm shadow-xs">
              {summary.displayName?.charAt(0)?.toUpperCase()}
            </div>
            <p className="text-sm font-roboto" data-testid="intake-applicant">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Applicant: </span>
              <span className="font-bold text-slate-900 dark:text-white">{summary.displayName}</span>{' '}
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                ({humanize(summary.type)} • {summary.scciCode ? `${summary.scciCode} • ` : ''}{summary.identifier})
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-sky-300 border border-blue-200/80 dark:border-blue-900/50">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-sky-400 animate-pulse" />
              Step {step + 1} of 5
            </span>
          </div>
        </div>
      )}

      {/* Step 1: Participant */}
      {step === 0 &&
        (summary ? (
          participant ? (
            <StepParticipantReview
              participant={participant}
              onProceed={() => goTo(Math.max(1, maxReached))}
              onStartOver={startOver}
              onUpdated={(updated) => {
                setState((prev) => ({
                  ...prev,
                  participant: {
                    ...prev.participant,
                    displayName: updated.displayName,
                    identifier: updated.identifier,
                  },
                }));
              }}
              onDiscardIntake={handleDiscardIntake}
            />
          ) : (
            <DetailSkeleton />
          )
        ) : (
          <StepParticipant onDone={onParticipantDone} />
        ))}

      {step > 0 && !participant && <DetailSkeleton />}

      {step === 1 && participant && (
        <StepBusiness
          participantId={participant.id}
          participant={participant}
          onNext={() => goTo(2)}
          onBack={() => goTo(0)}
        />
      )}
      {step === 2 && participant && (
        <StepRepresentatives
          participant={participant}
          onNext={() => goTo(3)}
          onBack={() => goTo(1)}
        />
      )}
      {step === 3 && participant && (
        <StepApplication
          participantId={participant.id}
          participant={participant}
          application={application}
          applicationLoading={Boolean(applicationId) && applicationLoading}
          applicationError={applicationError}
          onDrafted={onDrafted}
          onNext={() => goTo(4)}
          onBack={() => goTo(2)}
        />
      )}
      {step === 4 && participant && (
        <StepSubmit
          application={application}
          participant={participant}
          onStartAnother={startOver}
          onBack={() => goTo(3)}
        />
      )}
    </div>
  );
}
