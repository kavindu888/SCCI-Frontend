import { Button } from '@/components/ui/button';
import { FormDialog } from '@/components/common/FormDialog';
import { LoadingButton } from '@/components/common/LoadingButton';
import { TextField } from '@/components/common/FormFields';
import { useZodForm } from '@/hooks/useZodForm';
import { useRecordPayment } from '@/hooks/useMembers';
import { formatCurrency, todayDateOnly } from '@/lib/formatters';
import { recordPaymentSchema } from '@/schemas/recordPayment.schema';

// Exported so the quick-action dialog on the arrears table records a payment with exactly the same form.
export function RecordPaymentForm({ memberId, payment, onSuccess }) {
  const form = useZodForm(recordPaymentSchema, { receiptNo: '', paidDate: todayDateOnly() });
  // isPending disables the button, so a double click can never send the payment twice
  const mutation = useRecordPayment(memberId, { onSuccess });

  return (
    <form onSubmit={form.handleSubmit((v) => mutation.mutate({ paymentId: payment.id, ...v }))} className="space-y-4" noValidate>
      <p className="text-sm">
        Recording payment of <strong>{formatCurrency(payment.amount)}</strong> ({payment.type}, {payment.year}).
      </p>
      <TextField form={form} name="receiptNo" label="Receipt no." required />
      <TextField form={form} name="paidDate" label="Paid date" type="date" max={todayDateOnly()} required />
      <div className="flex justify-end">
        <LoadingButton type="submit" loading={mutation.isPending}>
          Record payment
        </LoadingButton>
      </div>
    </form>
  );
}

export default function RecordPaymentDialog({ memberId, payment }) {
  return (
    <FormDialog title="Record payment" trigger={<Button size="sm">Record Payment</Button>}>
      {(close) => <RecordPaymentForm memberId={memberId} payment={payment} onSuccess={close} />}
    </FormDialog>
  );
}
