import LifeMemberNo from '@/components/common/LifeMemberNo';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Chip } from '@/components/common/Chip';
import { getPaymentStatus } from '@/api/fees.api';
import { FEE_LINE_NAMES, CLUB_CODES, MAIN_CATEGORIES } from '@/lib/fees';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { useDebounce } from '@/hooks/useDebounce';
import ReportButton from '@/reports/ReportButton';
import { paymentStatusReport } from '@/reports/definitions/paymentStatusReport';
import { PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from './statusLabels';
import { currentYear } from '@/lib/dates';

const PAGE_SIZE = 25;
const select = 'h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs';

function PaymentStatusBody({ initial }) {
  const [line, setLine] = useState(initial.line ?? 'All');
  const [year, setYear] = useState(initial.year ?? String(currentYear()));
  const [status, setStatus] = useState(initial.status ?? 'All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const term = useDebounce(search, 300);

  const params = { line, year: year === 'All' ? undefined : year, status, search: term || undefined };
  const query = useQuery({
    queryKey: ['fees', 'payment-status', params, page],
    queryFn: () => getPaymentStatus({ ...params, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  const change = (set) => (e) => {
    set(e.target.value);
    setPage(1);
  };
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  // "No renewal recorded": the Dashboard's Renewals overdue members, one row each. No year or amounts apply.
  const noRenewal = status === 'NoRenewal';
  const filterSummary = [
    ...(noRenewal ? ['Year and Due date show the Valid until that has passed'] : []),
    line === 'All' ? 'All categories and clubs' : FEE_LINE_NAMES[line],
    year === 'All' ? 'All years' : `Year ${year}`,
    status === 'All' ? 'Every status' : status === 'Unpaid' ? 'Unpaid' : PAYMENT_STATUS_LABELS[status],
    ...(term ? [`Search "${term}"`] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Category or club" className={select} value={line} onChange={change(setLine)}>
          <option value="All">All categories and clubs</option>
          <optgroup label="Main categories">
            {MAIN_CATEGORIES.map((c) => <option key={c} value={c}>{FEE_LINE_NAMES[c]}</option>)}
          </optgroup>
          <optgroup label="Clubs">
            {CLUB_CODES.map((c) => <option key={c} value={c}>{FEE_LINE_NAMES[c]}</option>)}
          </optgroup>
        </select>
        <select aria-label="Year" className={select} value={year} onChange={change(setYear)} disabled={noRenewal}>
          <option value="All">All years</option>
          {(data?.years ?? [currentYear()]).map((y) => <option key={y} value={String(y)}>{y}</option>)}
        </select>
        <select aria-label="Status" className={select} value={status} onChange={change(setStatus)}>
          <option value="All">Every status</option>
          <option value="Unpaid">Unpaid (any)</option>
          {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <Input aria-label="Search member" placeholder="Search name, NIC, SCCI ID or number" className="h-9 w-56 text-xs" value={search} onChange={change(setSearch)} />
        <ReportButton report={paymentStatusReport} pageData={{ params, filterSummary }} testId="payment-status-export" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[['paid', 'Paid'], ['notPaid', 'Not paid'], ['partlyPaid', 'Partly paid'], ['overdue', 'Overdue']].map(([key, label]) => (
          <div key={key} className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2" data-testid={`ps-count-${key}`}>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
            <p className="text-xl font-bold tabular-nums">{data?.counts?.[key] ?? 0}</p>
          </div>
        ))}
      </div>

      {query.isError && <p role="alert" className="text-xs text-rose-600">{query.error?.response?.data?.error?.message || 'The list could not be loaded.'}</p>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-xs" data-testid="payment-status-table">
          <thead>
            <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
              {['Member', 'Category / club', 'Year', 'Amount due', 'Amount paid', 'Status', noRenewal ? 'Valid until' : 'Due date', 'Last payment', 'Recorded by'].map((h) => (
                <th key={h} className="py-2 px-2 font-semibold whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(data?.rows ?? []).map((r) => (
              <tr key={`${r.memberId}-${r.line}-${r.year}`} className="border-b border-slate-100 dark:border-slate-800">
                <td className="py-2 px-2">
                  <Link to={`/participants/${r.participantId}`} className="font-semibold text-[#2563EB] dark:text-[#1BA3C6]">{r.displayName}</Link>
                  <span className="block text-[10px] text-slate-500">{r.membershipNo}</span>
                  {r.lifeMemberNo && <span className="block text-[10px] text-slate-500"><LifeMemberNo number={r.lifeMemberNo} /></span>}
                </td>
                <td className="py-2 px-2">{r.lineName}</td>
                <td className="py-2 px-2">{r.year}</td>
                <td className="py-2 px-2 tabular-nums whitespace-nowrap">{r.status === 'NoRenewal' ? '-' : formatCurrency(r.amountDue)}</td>
                <td className="py-2 px-2 tabular-nums whitespace-nowrap">{r.status === 'NoRenewal' ? '-' : formatCurrency(r.amountPaid)}</td>
                <td className="py-2 px-2"><Chip tone={PAYMENT_STATUS_TONES[r.status]}>{PAYMENT_STATUS_LABELS[r.status]}</Chip></td>
                <td className="py-2 px-2">{formatDate(r.dueDate)}</td>
                <td className="py-2 px-2">{r.lastPaymentDate ? formatDate(r.lastPaymentDate) : '-'}</td>
                <td className="py-2 px-2">{r.recordedBy || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && data.rows.length === 0 && <p className="p-4 text-center text-xs text-slate-500">No members match this selection.</p>}
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span data-testid="ps-total">{data?.total ?? 0} rows</span>
        <span className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          Page {page} of {pages}
          <Button type="button" variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </span>
      </div>
    </div>
  );
}

/** Who has paid and who has not. `initial` = { line, year, status } preselects the filters. */
export default function PaymentStatusDialog({ open, onOpenChange, initial = {} }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto" data-testid="payment-status-dialog">
        <DialogHeader>
          <DialogTitle>Payment status</DialogTitle>
          <DialogDescription>Who has paid and who has not. Only bills added to a ledger are counted; "No renewal recorded" lists members whose membership has ended.</DialogDescription>
        </DialogHeader>
        {open && <PaymentStatusBody initial={initial} />}
      </DialogContent>
    </Dialog>
  );
}
