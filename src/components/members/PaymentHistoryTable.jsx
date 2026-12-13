import LifeMemberNo from '@/components/common/LifeMemberNo';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, StatusBadge } from '@/components/common/Common';
import { FormDialog } from '@/components/common/FormDialog';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatCurrency, formatDate, humanize } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import RecordPaymentDialog from './RecordPaymentDialog';
import ScheduleFeeForm from './ScheduleFeeForm';

export default function PaymentHistoryTable({ member }) {
  const { can } = useCurrentUser();
  const payments = member.payments ?? [];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-medium">Payments</h2>
        {can(PERMISSIONS.Member.SchedulePayment) && (
          <FormDialog title="Schedule a fee" trigger={<Button variant="outline">Schedule Fee</Button>}>
            {(close) => <ScheduleFeeForm memberId={member.id} memberCategory={member.category} onSuccess={close} />}
          </FormDialog>
        )}
      </div>

      {payments.length === 0 ? (
        <EmptyState title="No payments yet" description="Schedule the entrance or annual fee to start billing this member." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Year</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Paid</TableHead>
              <TableHead>Receipt</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Recorded by</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  {humanize(p.type)}
                  {p.type?.startsWith('LifeMember') && member.lifeMemberNo && (
                    <span className="block text-xs"><LifeMemberNo number={member.lifeMemberNo} memberNo={member.membershipNo} /></span>
                  )}
                </TableCell>
                <TableCell>{p.year}</TableCell>
                <TableCell className="text-right">{formatCurrency(p.amount)}</TableCell>
                <TableCell>{formatDate(p.dueDate)}</TableCell>
                <TableCell>{formatDate(p.paidDate)}</TableCell>
                <TableCell>{p.receiptNo || '-'}</TableCell>
                <TableCell>
                  <StatusBadge status={p.status} />
                </TableCell>
                <TableCell>{p.recordedBy || '-'}</TableCell>
                <TableCell className="text-right">
                  {/* Only Due/Overdue payments can be recorded (same rule as recordPayment() on the backend) */}
                  {['Due', 'Overdue'].includes(p.status) && can(PERMISSIONS.Member.RecordPayment) && (
                    <RecordPaymentDialog memberId={member.id} payment={p} />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
