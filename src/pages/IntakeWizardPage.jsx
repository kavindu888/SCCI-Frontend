import { Chip } from '@/components/common/Chip';
import { useEffect, useState } from 'react';
import { FileArchive, Trash2, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { DetailSkeleton, PageHeader } from '@/components/common/Common';
import IntakeStepper from '@/components/intake/IntakeStepper';
import IntakeSideRail from '@/components/intake/IntakeSideRail';
import StepApplication from '@/components/intake/StepApplication';
import StepBusiness from '@/components/intake/StepBusiness';
import StepParticipant from '@/components/intake/StepParticipant';
import StepParticipantReview from '@/components/intake/StepParticipantReview';
import StepRepresentatives from '@/components/intake/StepRepresentatives';
import StepSubmit from '@/components/intake/StepSubmit';
import { EMPTY_EXISTING, StepExistingMembership, StepExistingSave } from '@/components/intake/StepExistingMember';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { cn } from '@/lib/utils';
import { useApplication, useDeleteDraftApplication } from '@/hooks/useMembershipApplications';
import { useParticipant, useDeleteParticipant } from '@/hooks/useParticipants';
import { humanize } from '@/lib/formatters';
import { rememberApplication } from '@/lib/recentApplications';
import { askConfirm } from '@/components/common/AppDialog';

// ONE route for taking a new applicant from registration to a submitted application. Nothing here navigates: each
// step is a section of this page, and the ids the user produced (participant, application) live in this component's
// state and flow forward, so nothing is ever re-typed or re-searched.
//
// State is mirrored to sessionStorage so an accidental page refresh in the middle does not lose current progress.
// Once an application is Approved / completed, the wizard automatically resets so returning to New Intake always starts fresh!
const STORAGE_KEY = 'scci_intake_wizard';
// mode: 'new' (the normal flow, default) or 'existing' (P6b-1: a member from a paper file, Admin only).
const EMPTY = { participant: null, applicationId: null, step: 0, maxReached: 0, mode: 'new', existing: EMPTY_EXISTING };

const loadState = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    if (parsed.step >= 4 && parsed.mode !== 'existing') {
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
  const [selectedCategory, setSelectedCategory] = useState(''); // P8-0: live fees follow the chosen category
  const { participant: summary, applicationId, step, maxReached } = state;
  const { isAdmin } = useCurrentUser();
  const existingMode = state.mode === 'existing' && isAdmin();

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
    setSelectedCategory('');
    setStateRaw(EMPTY);
  };

  // P6b-1b: "Save and add another" clears the form and keeps the mode.
  const startNextExisting = () => {
    const next = { ...EMPTY, mode: 'existing' };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
    setStateRaw(next);
  };

  const setMode = (mode) => {
    if (summary) return; // the mode is chosen before the participant is registered
    setState({ mode });
  };

  const handleDiscardIntake = async () => {
    let confirmPrompt = 'Are you sure you want to discard this intake session?';
    if (applicationId) {
      confirmPrompt = 'Are you sure you want to discard this intake session? The draft application will be permanently deleted from the database.';
    }

    if (!await askConfirm(confirmPrompt)) return;

    try {
      if (applicationId) {
        await deleteDraftApp.mutateAsync();
      }
      if (summary?.id) {
        const deletePart = await askConfirm(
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

  // extra.memberSince: the joined date asked in Step 1 (existing-member mode) pre-fills "Member since" in Step 4.
  const onParticipantDone = (p, extra) =>
    setState((prev) => ({
      participant: { id: p.id, displayName: p.displayName, type: p.type, identifier: p.identifier, scciCode: p.scciCode },
      step: 1,
      maxReached: 1,
      ...(extra?.memberSince ? { existing: { ...(prev.existing ?? EMPTY_EXISTING), memberSince: extra.memberSince } } : {}),
    }));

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
        title="New Intake"
        section="Membership intake"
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
                <UserPlus className="h-3.5 w-3.5 text-[#2563EB]" />
                Register New Applicant
              </Button>
            </div>
          )
        }
      />

      {/* P6b-1: mode switch (Admin only). Existing mode uses the same forms and steps. */}
      {isAdmin() && (
        <div className="glass rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3" data-testid="intake-mode">
          <div role="radiogroup" aria-label="Intake mode" className="inline-flex rounded-xl border border-[color:var(--glass-border)] bg-white/60 p-1 dark:bg-white/[0.04]">
            {[
              ['new', 'New application', UserPlus],
              ['existing', 'Existing member', FileArchive],
            ].map(([value, label, Icon]) => {
              const selected = (existingMode ? 'existing' : 'new') === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={Boolean(summary) && !selected}
                  onClick={() => setMode(value)}
                  data-testid={`intake-mode-${value}`}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                    selected
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white/80 dark:text-slate-300 dark:hover:bg-white/[0.06]',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {existingMode
              ? 'Existing member from a paper file: saved directly as a member. No Committee, Board or fee invoice.'
              : 'New applicant: Submit, then Committee and Board approval.'}
            {summary && ' The mode is fixed for this intake.'}
          </p>
        </div>
      )}

      {/* Active Applicant Summary Glass Card */}
      {summary && (
        <div className="glass flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#2563EB] flex items-center justify-center text-white font-bold text-sm shadow-sm">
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
            {summary.scciCode && !existingMode && (
              <span
                data-testid="request-number"
                title="Request number (the applicant's SCCI-A code). The member number is given only at Board approval."
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#1BA3C6]/12 text-[#0e7490] dark:text-[#7dd3e8] border border-[#1BA3C6]/30"
              >
                Request No. <span className="font-mono font-bold">{summary.scciCode}</span>
              </span>
            )}
            <Chip tone="blue" size="md">Step {step + 1} of 5</Chip>
          </div>
        </div>
      )}

      {/* P7a-6: steps on the left, Eligibility / Fees / Next on the right */}
      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)] items-start">
      <div className="space-y-5 lg:order-1 lg:sticky lg:top-16">
        <IntakeStepper current={step} maxReached={maxReached} onGo={goTo} />
        <IntakeSideRail step={step} application={application} existingMode={existingMode} selectedCategory={selectedCategory} participantType={participant?.type} />
      </div>
      <div className="min-w-0 space-y-6 lg:order-2">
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
          <StepParticipant onDone={onParticipantDone} existingMember={existingMode} />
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
      {step === 3 && participant && existingMode && (
        <StepExistingMembership
          participant={participant}
          value={state.existing ?? EMPTY_EXISTING}
          onChange={(existing) => setState({ existing })}
          onNext={() => goTo(4)}
          onBack={() => goTo(2)}
        />
      )}
      {step === 4 && participant && existingMode && (
        <StepExistingSave
          participant={participant}
          details={state.existing ?? EMPTY_EXISTING}
          onAddAnother={startNextExisting}
          onSaved={() => sessionStorage.removeItem(STORAGE_KEY)}
          onBack={() => goTo(3)}
        />
      )}
      {step === 3 && participant && !existingMode && (
        <StepApplication
          participantId={participant.id}
          participant={participant}
          application={application}
          applicationLoading={Boolean(applicationId) && applicationLoading}
          applicationError={applicationError}
          onDrafted={onDrafted}
          onCategoryChange={setSelectedCategory}
          onNext={() => goTo(4)}
          onBack={() => goTo(2)}
        />
      )}
      {step === 4 && participant && !existingMode && (
        <StepSubmit
          application={application}
          participant={participant}
          onStartAnother={startOver}
          onBack={() => goTo(3)}
        />
      )}
      </div>
      </div>
    </div>
  );
}
