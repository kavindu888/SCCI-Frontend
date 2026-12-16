import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, FileCheck, FilePlus2, Pencil, RotateCcw, Save, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import CategorySpecificFormFields, { CategoryDataDisplay } from '@/components/applications/CategorySpecificFormFields';
import { Section, ProposerPicker } from '@/components/applications/DecisionSections';
import ParticipantDocumentsTab from '@/components/participants/ParticipantDocumentsTab';
import MemberSheetCard from '@/components/intake/MemberSheetCard';
import ReasonsToJoinInput from '@/components/applications/ReasonsToJoinInput';
import { SelectField } from '@/components/common/FormFields';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useDraftApplication, useUpdateDraftApplication, useDeleteDraftApplication } from '@/hooks/useMembershipApplications';
import { useZodForm } from '@/hooks/useZodForm';
import { categoryOptionsFor } from '@/lib/enums';
import { humanize } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { draftApplicationSchema } from '@/schemas/misc.schema';
import { askConfirm } from '@/components/common/AppDialog';

const P = PERMISSIONS.Application;

function DraftForm({ participantId, participantType, onDrafted, onCategoryChange }) {
  // Only the categories of this participant type are offered (an individual never sees Corporate or Association).
  const options = categoryOptionsFor(participantType);
  const form = useZodForm(draftApplicationSchema, { categoryApplied: options.length === 1 ? options[0].value : '' });
  const [categoryData, setCategoryData] = useState({});
  const mutation = useDraftApplication({ onSuccess: onDrafted });

  const categoryApplied = form.watch('categoryApplied');

  useEffect(() => {
    setCategoryData({});
    // P8-0: the Fees-on-approval card follows the category as soon as it is selected.
    if (onCategoryChange) onCategoryChange(categoryApplied || '');
  }, [categoryApplied, onCategoryChange]);

  const handleSubmit = (v) => {
    mutation.mutate({
      participantId,
      categoryApplied: v.categoryApplied,
      categoryData,
    });
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-5"
      noValidate
    >
      <div className="max-w-md">
        <SelectField
          form={form}
          name="categoryApplied"
          label="Membership category"
          options={options}
          required
        />
      </div>

      {categoryApplied && (
        <div className="animate-in fade-in duration-200">
          <CategorySpecificFormFields
            category={categoryApplied}
            values={categoryData}
            onChange={setCategoryData}
          />
        </div>
      )}

      <LoadingButton type="submit" loading={mutation.isPending} className="gap-2">
        <FilePlus2 className="h-4 w-4" />
        Create draft application
      </LoadingButton>
    </form>
  );
}

// Step 4: choose category, complete criteria, and edit draft anytime
export default function StepApplication({
  participantId,
  participant,
  application,
  applicationLoading,
  applicationError,
  onDrafted,
  onCategoryChange,
  onNext,
  onBack,
}) {
  const { can } = useCurrentUser();
  const [isEditingData, setIsEditingData] = useState(false);
  const [editedCategoryData, setEditedCategoryData] = useState({});

  const updateMutation = useUpdateDraftApplication(application?.id, {
    onSuccess: (updated) => {
      setIsEditingData(false);
      setEditedCategoryData(updated.categoryData || {});
    },
  });

  const deleteMutation = useDeleteDraftApplication(application?.id, {
    onSuccess: () => {
      setIsEditingData(false);
      setEditedCategoryData({});
      if (onDrafted) onDrafted(null);
    },
  });

  useEffect(() => {
    if (application?.categoryData) {
      setEditedCategoryData(application.categoryData);
    }
  }, [application]);

  if (applicationLoading) return <Skeleton className="h-48 w-full bg-white/[0.06] rounded-xl" />;
  if (applicationError) return <div className="text-red-400">Failed to load application draft.</div>;

  if (!application) {
    return (
      <Section
        title="Step 4: Application"
        description="Choose the membership category to draft the application."
      >
        {can(P.Create) ? (
          <DraftForm participantId={participantId} participantType={participant?.type} onDrafted={onDrafted} onCategoryChange={onCategoryChange} />
        ) : (
          <p className="text-sm text-slate-400">You do not have permission to draft applications.</p>
        )}
      </Section>
    );
  }

  const isDraft = application.status === 'Draft';

  const handleSaveData = () => {
    updateMutation.mutate({
      categoryApplied: application.categoryApplied,
      categoryData: editedCategoryData,
    });
  };

  const handleCancelDraft = async () => {
    if (await askConfirm('Are you sure you want to change category? This will clear current draft criteria so you can choose anew.')) {
      deleteMutation.mutate();
    }
  };

  const handleDeleteDraft = async () => {
    if (await askConfirm('Are you sure you want to permanently delete this draft application?')) {
      deleteMutation.mutate();
    }
  };

  return (
    <Section
      title="Step 4: Application & Governance"
      description={`${humanize(application.categoryApplied)} application${isDraft ? ' (Draft - fully editable)' : ` (${humanize(application.status)})`}`}
    >
      <div className="space-y-8">
        {/* Category Data & Criteria Section with Live Edit Mode */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/30 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2.5">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Category Application Criteria: {humanize(application.categoryApplied)}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isDraft ? 'All criteria fields can be edited or updated anytime before submission.' : 'Submitted application criteria.'}
              </p>
            </div>
            {isDraft && (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditingData(!isEditingData)}
                  className="h-8 text-xs gap-1.5 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {isEditingData ? 'View Summary' : 'Edit Criteria'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCancelDraft}
                  disabled={deleteMutation.isPending}
                  className="h-8 text-xs gap-1.5 text-slate-600 hover:text-slate-800 dark:text-slate-300 cursor-pointer"
                  title="Change Category"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Change Category
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleDeleteDraft}
                  disabled={deleteMutation.isPending}
                  className="h-8 text-xs gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  title="Delete Draft Application"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Draft
                </Button>
              </div>
            )}
          </div>

          {isEditingData && isDraft ? (
            <div className="space-y-4 pt-2">
              <CategorySpecificFormFields
                category={application.categoryApplied}
                values={editedCategoryData}
                onChange={setEditedCategoryData}
              />
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditedCategoryData(application.categoryData || {});
                    setIsEditingData(false);
                  }}
                >
                  Cancel
                </Button>
                <LoadingButton
                  type="button"
                  size="sm"
                  loading={updateMutation.isPending}
                  onClick={handleSaveData}
                  className="gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Criteria Changes
                </LoadingButton>
              </div>
            </div>
          ) : (
            application.categoryData && (
              <CategoryDataDisplay
                category={application.categoryApplied}
                data={application.categoryData}
              />
            )
          )}
        </div>

        {/* 1. Distinct Section: Reasons to Join the Chamber */}
        <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/30">
          <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-2">
            <FileCheck className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Reasons to Join the Chamber</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Specify why your enterprise is seeking membership in SCCI (up to 3 key priorities).</p>
            </div>
          </div>
          <ReasonsToJoinInput application={application} editable={isDraft && can(P.AddReason)} />
        </div>

        {/* 2. Distinct Section: Proposer Nomination & Sponsorship */}
        <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/30">
          <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-2">
            <Users className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Proposer Nomination & Sponsorship</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Nominate an active chamber member or provide non-member sponsor details with special justification.</p>
            </div>
          </div>
          <ProposerPicker application={application} editable={isDraft && can(P.NominateProposer)} />
        </div>

        {/* Supporting Documents Checklist */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
            <FilePlus2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Documents</h3>
          </div>
          <ParticipantDocumentsTab participant={participant} canManage={isDraft && can(P.AttachDocument)} />
        </div>

        {/* Association and Corporate only: the filled official template (renders nothing for an individual) */}
        <MemberSheetCard participant={participant} canManage={isDraft && can(P.AttachDocument)} />

        {/* Step Navigation */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60">
          {onBack ? (
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="gap-2 text-slate-700 dark:text-slate-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          ) : <div />}
          <Button onClick={onNext} className="gap-2">
            Continue to submit <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Section>
  );
}
