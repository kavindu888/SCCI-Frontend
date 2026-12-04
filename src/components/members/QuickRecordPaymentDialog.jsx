import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormDialog } from '@/components/common/FormDialog';
import { defaultPayment, outstandingPayments } from '@/lib/quickActions';
import { formatCurrency, formatDate, humanize } from '@/lib/formatters';
import { RecordPaymentForm } from './RecordPaymentDialog';

// "Record payment" opened straight from a table row. The member's oldest OVERDUE payment (else oldest Due) is
// already selected; if there are several outstanding payments the user can pick another. Same form, same rules,
// same permission as on the member page: only the way of getting here is shorter.
function Body({ member, onSuccess }) {
  const payments = outstandingPayments(member.payments);
  const [paymentId, setPaymentId] = useState(defaultPayment(member.payments)?.id);
  const payment = payments.find((p) => p.id === paymentId);
  if (!payment) return <p className="text-sm text-muted-foreground">This member has no outstanding payments.</p>;

  return (
    <div className="space-y-4">
      {payments.length > 1 && (
        <div className="space-y-1.5">
          <Label htmlFor="quick-payment">Payment</Label>
          <Select value={paymentId} onValueChange={setPaymentId}>
            <SelectTrigger id="quick-payment" aria-label="Payment">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {payments.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {humanize(p.type)} {p.year} - {formatCurrency(p.amount)} - due {formatDate(p.dueDate)} ({p.status})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {/* key: switching payment resets the form so a receipt typed for one payment is never reused for another */}
      <RecordPaymentForm key={payment.id} memberId={member.id} payment={payment} onSuccess={onSuccess} />
    </div>
  );
}

export default function QuickRecordPaymentDialog({ member, open, onOpenChange }) {
  const name = member.participant?.displayName ?? member.membershipNo;
  return (
    <FormDialog
      title="Record payment"
      description={`${name} (${member.membershipNo})`}
      open={open}
      onOpenChange={onOpenChange}
    >
      {(close) => <Body member={member} onSuccess={close} />}
    </FormDialog>
  );
}
