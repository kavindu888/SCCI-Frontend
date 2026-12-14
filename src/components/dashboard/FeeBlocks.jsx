import LifeMemberNo from '@/components/common/LifeMemberNo';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/common/Chip';
import Pager from '@/components/common/Pager';
import PaymentStatusDialog from '@/components/fees/PaymentStatusDialog';
import { PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from '@/components/fees/statusLabels';
import { usePaging } from '@/hooks/usePaging';
import { formatCurrency, formatDate } from '@/lib/formatters';

const card = 'p-4 rounded-2xl glass text-slate-900 dark:text-white text-xs space-y-3';
const nameLink = 'font-semibold text-[#2563EB] dark:text-[#1BA3C6]';

/** Dashboard: "Unpaid and overdue", "Subscriptions ending soon" and pending Life Membership requests. */
export default function FeeBlocks({ analytics }) {
  const [open, setOpen] = useState(false);
  const fees = analytics.fees;
  const unpaidPaging = usePaging(fees?.unpaid.length);
  const endingPaging = usePaging(fees?.endingSoon.length);
  if (!fees) return null;
  const showUnpaid = analytics.alerts?.showArrearsAlerts !== false;
  const showEnding = analytics.alerts?.showExpiryAlerts !== false;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section className={`${card} lg:col-span-2 flex flex-wrap items-center justify-between gap-2 !space-y-0`} data-testid="dash-renewals">
        <h3 className="text-sm font-bold">
          Renewals overdue: <span data-testid="dash-renewals-count">{analytics.alerts?.renewalsOverdue?.length ?? 0}</span>
        </h3>
        <Link className={nameLink} to="/?tab=alerts">Open the list</Link>
      </section>
      {showUnpaid && (
        <section className={card} data-testid="dash-unpaid">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold">
              Unpaid and overdue: <span data-testid="dash-unpaid-count">{fees.unpaidCount}</span>
              <span className="ml-2 font-normal text-slate-500">({fees.overdueCount} overdue)</span>
            </h3>
            <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>View all</Button>
          </div>
          {fees.unpaidCount === 0 ? (
            <p className="text-slate-500">Nobody is overdue.</p>
          ) : (
            <>
              <p className="flex flex-wrap gap-1.5">
                {fees.byLine.filter((l) => l.unpaid > 0).map((l) => <Chip key={l.line} tone="amber">{l.name}: {l.unpaid}</Chip>)}
              </p>
              <ul className="space-y-1">
                {unpaidPaging.slice(fees.unpaid).map((r) => (
                  <li key={`${r.memberId}-${r.line}-${r.year}`} className="flex flex-wrap items-center justify-between gap-2">
                    <span><Link className={nameLink} to={`/participants/${r.participantId}`}>{r.displayName}</Link> · {r.lineName} {r.year}{r.lifeMemberNo && <> · <LifeMemberNo number={r.lifeMemberNo} memberNo={r.membershipNo} /></>}</span>
                    <span className="flex items-center gap-2 tabular-nums">
                      {formatCurrency(r.amountDue - r.amountPaid)}
                      <Chip tone={PAYMENT_STATUS_TONES[r.status]}>{PAYMENT_STATUS_LABELS[r.status]}</Chip>
                    </span>
                  </li>
                ))}
              </ul>
              <Pager
                label="Unpaid and overdue"
                page={unpaidPaging.page}
                pageSize={unpaidPaging.pageSize}
                total={fees.unpaid.length}
                onPageChange={unpaidPaging.setPage}
                onPageSizeChange={unpaidPaging.setPageSize}
              />
            </>
          )}
        </section>
      )}
      {showEnding && (
        <section className={card} data-testid="dash-ending">
          <h3 className="text-sm font-bold">Subscriptions ending soon: <span>{fees.endingSoonCount}</span></h3>
          <p className="text-slate-500">Within {analytics.alerts?.expiryAlertDays} days.</p>
          {fees.endingSoonCount === 0 ? (
            <p className="text-slate-500">No subscriptions are ending soon.</p>
          ) : (
            <>
            <ul className="space-y-1">
              {endingPaging.slice(fees.endingSoon).map((r) => (
                <li key={r.memberId} className="flex justify-between gap-2">
                  <span><Link className={nameLink} to={`/participants/${r.participantId}`}>{r.displayName}</Link> · {r.lineName}{r.lifeMemberNo && <> · <LifeMemberNo number={r.lifeMemberNo} memberNo={r.membershipNo} /></>}</span>
                  <span>{formatDate(r.validUntil)}</span>
                </li>
              ))}
            </ul>
            <Pager
              label="Subscriptions ending soon"
              page={endingPaging.page}
              pageSize={endingPaging.pageSize}
              total={fees.endingSoon.length}
              onPageChange={endingPaging.setPage}
              onPageSizeChange={endingPaging.setPageSize}
            />
            </>
          )}
        </section>
      )}
      {fees.lifeRequests.length > 0 && (
        <section className={card} data-testid="dash-life-requests">
          <h3 className="text-sm font-bold">Life Membership requests: {fees.lifeRequests.length}</h3>
          <ul className="space-y-1">
            {fees.lifeRequests.slice(0, 8).map((r) => (
              <li key={r.id} className="flex justify-between gap-2">
                <Link className={nameLink} to={`/participants/${r.participantId}`}>{r.displayName}</Link>
                <span>{formatDate(r.requestDate)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <PaymentStatusDialog open={open} onOpenChange={setOpen} initial={{ year: 'All', status: 'Unpaid' }} />
    </div>
  );
}
