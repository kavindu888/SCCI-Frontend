import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField } from '@/components/common/FormFields';
import { useZodForm } from '@/hooks/useZodForm';
import { useRecordStatutoryCompliance } from '@/hooks/useParticipants';
import { RESPONSIBILITY_TYPES } from '@/lib/enums';
import { omitEmpty } from '@/lib/formatters';
import { statutoryComplianceSchema } from '@/schemas/misc.schema';

export default function StatutoryComplianceForm({ participantId, businessProfileId, onSuccess }) {
  const form = useZodForm(statutoryComplianceSchema, {
    responsibilityType: '', paidUpToMonth: '', paidUpToYear: '', details: '',
  });
  const mutation = useRecordStatutoryCompliance(participantId, { onSuccess });

  return (
    <form
      onSubmit={form.handleSubmit((values) => mutation.mutate({ businessProfileId, ...omitEmpty(values) }))}
      className="space-y-4"
      noValidate
    >
      <SelectField form={form} name="responsibilityType" label="Responsibility" options={RESPONSIBILITY_TYPES} required />
      <div className="grid grid-cols-2 gap-4">
        <TextField form={form} name="paidUpToMonth" label="Paid up to (month)" type="number" min="1" max="12" placeholder="1 - 12" />
        <TextField form={form} name="paidUpToYear" label="Paid up to (year)" type="number" min="1990" max="2100" placeholder="e.g. 2026" />
      </div>
      <TextField form={form} name="details" label="Details" />
      <p className="text-xs text-muted-foreground">Only the latest figure per responsibility is kept; saving again replaces it.</p>
      <div className="flex justify-end">
        <LoadingButton type="submit" loading={mutation.isPending}>
          Save
        </LoadingButton>
      </div>
    </form>
  );
}
