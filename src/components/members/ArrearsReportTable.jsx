import LifeMemberNo from '@/components/common/LifeMemberNo';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/common/Common';
import { RowActions } from '@/components/common/RowActions';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatCurrency, humanize } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { outstandingPayments } from '@/lib/quickActions';
import QuickRecordPaymentDialog from './QuickRecordPaymentDialog';

const COLUMNS = [
  { key: 'name', label: 'Member', value: (m) => m.participant?.displayName || m.participantName || m.membershipNo },
  { key: 'membershipNo', label: 'Membership no.', value: (m) => m.membershipNo },
  { key: 'lifeMemberNo', label: 'Life Member no.', value: (m) => m.lifeMemberNo || '' },
  { key: 'category', label: 'Category', value: (m) => m.category },
  { key: 'arrearsBalance', label: 'Arrears balance', value: (m) => (m.arrearsBalance ?? m.totalArrears ?? 0), numeric: true },
];

export default function ArrearsReportTable({ rows }) {
  const { can } = useCurrentUser();
  const navigate = useNavigate();
  // Default: highest arrears first. Client-side sort is fine, the list is small.
  const [sort, setSort] = useState({ key: 'arrearsBalance', dir: 'desc' });
  // The member whose "Record payment" quick action is open (one dialog for the whole table).
  const [payingMember, setPayingMember] = useState(null);

  const sorted = useMemo(() => {
    const col = COLUMNS.find((c) => c.key === sort.key);
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = col.value(a);
      const y = col.value(b);
      return (col.numeric ? x - y : String(x).localeCompare(String(y))) * factor;
    });
  }, [rows, sort]);

  const toggle = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));

  if (rows.length === 0) {
    return <EmptyState title="No members in arrears" description="Everyone is up to date with their payments." />;
  }

  // Same permission as the Record Payment button on the member page; only offered when there is something to record.
  const canRecord = (m) => can(PERMISSIONS.Member.RecordPayment) && outstandingPayments(m.payments).length > 0;
  const memberName = (m) => m.participant?.displayName || m.participantName || m.membershipNo;

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNS.map((c) => (
              <TableHead key={c.key} className={c.numeric ? 'text-right' : undefined}>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 font-medium hover:underline"
                  onClick={() => toggle(c.key)}
                  aria-label={`Sort by ${c.label}`}
                  title={`Sort by ${c.label} (Click or Enter)`}
                >
                  {c.label}
                  {sort.key === c.key && (sort.dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                </button>
              </TableHead>
            ))}
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((m) => (
            <TableRow key={m.id}>
              <TableCell>
                <Link className="text-blue-600 dark:text-blue-400 font-medium hover:underline" to={`/members/${m.id}`}>
                  {memberName(m)}
                </Link>
              </TableCell>
              <TableCell>
                {m.membershipNo}
                {m.lifeMemberNo && <span className="block text-xs"><LifeMemberNo number={m.lifeMemberNo} /></span>}
              </TableCell>
              <TableCell>{humanize(m.category)}</TableCell>
              <TableCell className="text-right font-medium text-amber-600 dark:text-amber-400">{formatCurrency(m.arrearsBalance ?? m.totalArrears ?? 0)}</TableCell>
              <TableCell className="text-right">
                <RowActions label={`Actions for ${memberName(m)}`}>
                  {canRecord(m) && (
                    <DropdownMenuItem onSelect={() => setPayingMember(m)}>Record payment</DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => navigate(`/members/${m.id}`)}>Open member</DropdownMenuItem>
                </RowActions>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {payingMember && (
        <QuickRecordPaymentDialog
          member={payingMember}
          open
          onOpenChange={(open) => !open && setPayingMember(null)}
        />
      )}
    </>
  );
}
