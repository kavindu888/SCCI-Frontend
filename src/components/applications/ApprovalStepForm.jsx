import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField, TextareaField } from '@/components/common/FormFields';
import { useZodForm } from '@/hooks/useZodForm';
import { useRecordApproval } from '@/hooks/useMembershipApplications';
import { APPROVAL_DECISIONS } from '@/lib/enums';
import { omitEmpty, todayDateOnly } from '@/lib/formatters';
import { recordApprovalSchema } from '@/schemas/recordApproval.schema';

// One form per approval stage; `stepType` fixes which stage it records
// ('MembershipDevelopmentCommittee' or 'BoardOfDirectors'). `onSuccess` lets a host (e.g. a quick-action dialog)
// react to a recorded decision.
export default function ApprovalStepForm({ applicationId, participantId, stepType, disabled, onSuccess }) {
  const navigate = useNavigate();
  const [redirectAfterSave, setRedirectAfterSave] = useState(false);

  const form = useZodForm(recordApprovalSchema, {
    meetingNo: '',
    meetingDate: todayDateOnly(),
    decision: 'Approved',
    comments: '',
  });

  const mutation = useRecordApproval(applicationId, {
    onSuccess: (data, variables) => {
      form.reset();
      const stageName = stepType === 'MembershipDevelopmentCommittee' ? 'Membership Development Committee' : 'Board of Directors';
      if (variables?.decision === 'Approved') {
        toast.success(`${stageName} approval recorded successfully!`);
      } else {
        toast.success(`${stageName} status saved as ${variables?.decision || 'Pending'}!`);
      }
      onSuccess?.(data, variables);
      if (redirectAfterSave && participantId) {
        navigate(`/participants/${participantId}`);
      }
    },
  });

  const currentDecision = form.watch('decision');

  const onSubmit = (values, shouldRedirect = false) => {
    setRedirectAfterSave(shouldRedirect);
    mutation.mutate({ stepType, ...omitEmpty(values) });
  };

  return (
    <form
      onSubmit={form.handleSubmit((values) => onSubmit(values, false))}
      className="space-y-3"
      noValidate
    >
      <fieldset disabled={disabled || mutation.isPending} className="space-y-3 disabled:opacity-60">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            form={form}
            name="meetingNo"
            label={currentDecision === 'Approved' ? 'Meeting Reference' : 'Meeting Reference (Optional)'}
            placeholder={currentDecision === 'Approved' ? 'e.g. EC-2026/04' : 'e.g. EC-2026/04 (Optional if pending)'}
            required={currentDecision === 'Approved'}
          />
          <TextField
            form={form}
            name="meetingDate"
            label="Meeting Date (DD/MM/YYYY)"
            type="date"
            required
          />
        </div>
        <SelectField
          form={form}
          name="decision"
          label="Decision"
          options={APPROVAL_DECISIONS}
          required
          disabled={disabled}
        />
        <TextareaField
          form={form}
          name="comments"
          label="Governance Notes / Comments"
          placeholder="Enter committee or board deliberations, conditions, or referral requests..."
          rows={2}
        />
      </fieldset>
      <div className="flex items-center justify-end gap-2 pt-1 flex-wrap">
        {participantId && (
          <LoadingButton
            type="button"
            variant="outline"
            size="sm"
            loading={mutation.isPending && redirectAfterSave}
            disabled={disabled || mutation.isPending}
            onClick={form.handleSubmit((values) => onSubmit(values, true))}
            className="h-9 text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <User className="h-3.5 w-3.5" />
            Save &amp; Return to Profile
          </LoadingButton>
        )}
        <LoadingButton
          type="submit"
          loading={mutation.isPending && !redirectAfterSave}
          disabled={disabled || mutation.isPending}
          className="h-9 text-xs cursor-pointer"
        >
          {currentDecision === 'Pending' ? 'Save as Pending Review' : 'Record Decision & Save'}
        </LoadingButton>
      </div>
    </form>
  );
}
