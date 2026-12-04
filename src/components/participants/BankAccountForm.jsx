import { LoadingButton } from '@/components/common/LoadingButton';
import { SelectField, TextField } from '@/components/common/FormFields';
import { useZodForm } from '@/hooks/useZodForm';
import { useAddBankAccount } from '@/hooks/useParticipants';
import { SRI_LANKA_BANKS } from '@/lib/enums';
import { omitEmpty } from '@/lib/formatters';
import { bankAccountSchema } from '@/schemas/misc.schema';

const ACCOUNT_TYPES = ['Current', 'Savings', 'Fixed Deposit', 'Corporate / Business'];

const EMPTY = {
  bankName: '',
  branch: '',
  accountType: 'Current',
  accountName: '',
  accountNumber: '',
  sixMonthStatementAttachmentUrl: '',
};

export default function BankAccountForm({ participantId, businessProfileId, onSuccess }) {
  const form = useZodForm(bankAccountSchema, EMPTY);
  const mutation = useAddBankAccount(participantId, { onSuccess });

  return (
    <form
      onSubmit={form.handleSubmit((values) => mutation.mutate({ businessProfileId, ...omitEmpty(values) }))}
      className="space-y-4"
      noValidate
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField form={form} name="bankName" label="Bank name" options={SRI_LANKA_BANKS} required />
        <TextField form={form} name="branch" label="Branch" placeholder="e.g. Ratnapura Main" />
        <TextField form={form} name="accountName" label="Account name / Holder name" placeholder="Registered business name on account" />
        <TextField form={form} name="accountNumber" label="Account number" placeholder="e.g. 0012345678" />
        <SelectField form={form} name="accountType" label="Account type" options={ACCOUNT_TYPES} />
        <TextField
          form={form}
          name="sixMonthStatementAttachmentUrl"
          label="6-Month bank statement URL / Document reference"
          placeholder="e.g. DOC-STMNT-2026-001 or URL"
        />
      </div>
      <div className="flex justify-end pt-1">
        <LoadingButton type="submit" loading={mutation.isPending}>
          Add Bank Account
        </LoadingButton>
      </div>
    </form>
  );
}
