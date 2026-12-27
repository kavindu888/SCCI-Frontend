import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import client from '@/api/client';
import MissingDetailsList from './MissingDetailsList';
import { AlertTriangle, ArrowRight, Clock, CreditCard, ShieldAlert, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, humanize } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { DashCard, DashboardEmpty } from './DashboardStates';
import { chipTone } from '@/components/common/Chip';
import RenewalsOverdue from './RenewalsOverdue';
import ListFilterBar, { useListFilters } from './ListFilterBar';

// Release 1.1: whom the Youth age-out register lists. A club affiliate has no chamber membership.
const AGE_OUT_FILTERS = [
  { value: 'affiliates', label: 'Club affiliates (non-members)', keep: (y) => !y.isChamberMember },
  { value: 'members', label: 'Chamber members', keep: (y) => y.isChamberMember },
  { value: 'all', label: 'All', keep: () => true },
];

// P6-10: Alerts & Renewals. Windows come from the settings (Lifecycle.expiryAlertDays, YouthClub.nearAgeOutAlertDays,
// YouthClub.maxAge) through GET /api/dashboard/analytics; the Grace / Arrears / Pending deactivation counts are the
// lifecycle engine's member statuses. Nothing here holds a default number.

function AlertCard({ title, value, badge, subtitle, footer, icon: Icon, tone, testId, children }) {
  const tones = {
    amber: ['border-t-[#D9A021]', chipTone('amber')],
    rose: ['border-t-[#C2362F] dark:border-t-rose-500', ('text-[#C2362F] ' + chipTone('red'))],
    blue: ['border-t-[#2563EB] dark:border-t-blue-500', 'bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] dark:text-[#1BA3C6] border-blue-200 dark:border-blue-800/80'],
    slate: ['border-t-slate-600', 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'],
  }[tone];
  return (
    <div
      data-testid={testId}
      className={cn(
        'p-5 rounded-2xl glass text-slate-900 dark:text-white flex flex-col justify-between'
      )}
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">{title}</span>
          <div className={cn('h-8 w-8 rounded-xl border flex items-center justify-center shrink-0', tones[1])}>
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <p data-testid="count" className="text-3xl font-extrabold font-roboto tracking-tight">{value}</p>
          {badge && <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{badge}</span>}
        </div>
        <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">{subtitle}</h4>
      </div>
      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
        {footer}
        {children}
      </div>
    </div>
  );
}

// People with a document missing, and members whose approval was changed afterwards.
function MissingWarningCards() {
  const { data } = useQuery({
    queryKey: ['dashboard', 'missing-details', 'warning-cards'],
    queryFn: () => client.get('/dashboard/missing-details', { params: { items: 'Photo,NIC copy,BR certificate', page: 1, pageSize: 1 } }).then((r) => r.data),
    staleTime: 0,
  });
  if (!data) return null;
  const decisions = data.counts?.find((c) => c.chip === 'Decision')?.count ?? 0;
  const footer = (
    <Link to="/missing-details" className="font-bold text-[#2563EB] dark:text-[#1BA3C6] inline-flex items-center gap-1">
      Open the list <ArrowRight className="h-3 w-3" />
    </Link>
  );
  return (
    <>
      <AlertCard testId="alert-missing-documents" title="Missing documents" value={data.total} badge="people"
        subtitle="Photo, NIC copy or BR certificate not attached" footer={footer} icon={AlertTriangle} tone="rose" />
      {decisions > 0 && (
        <AlertCard testId="alert-decision-review" title="Decisions to review" value={decisions} badge="members"
          subtitle="Approval changed after the member was created" footer={footer} icon={ShieldAlert} tone="rose" />
      )}
    </>
  );
}

export default function DashboardAlertsWidget({ analytics }) {
  const a = analytics.alerts;
  const expiring = a.expiring ?? [];
  const ageOut = a.ageOut ?? [];
  const [ageOutFilter, setAgeOutFilter] = useState('affiliates');
  const validity = useListFilters(expiring, {
    category: { label: 'Categories', get: (m) => humanize(m.category) },
    status: { label: 'Statuses', get: (m) => humanize(m.status) },
  }, (m) => `${m.displayName} ${m.membershipNo ?? ''} ${m.searchKeys ?? ''}`);
  const ageOutGroup = ageOut.filter(AGE_OUT_FILTERS.find((f) => f.value === ageOutFilter).keep);
  const ageOutSearch = useListFilters(ageOutGroup, {
    state: { label: 'States', get: (y) => (y.hasAgedOut ? 'Aged out' : 'Not yet') },
  }, (y) => `${y.displayName} ${y.scciCode ?? ''} ${y.searchKeys ?? ''}`);
  const shownAgeOut = ageOutSearch.rows;
  const ageOutAge = a.youthMaxAge + 1;
  // QA1: the Alerts settings switches (Admin Settings, Policies). A switched-off alert is not shown.
  const showExpiry = a.showExpiryAlerts !== false;
  const showArrears = a.showArrearsAlerts !== false;
  const showAgeOut = a.showYouthAgeOutAlerts !== false;

  return (
    <div className="space-y-6" data-testid="alerts-tab">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MissingWarningCards />
        {showExpiry && <AlertCard
          testId="alert-renewal-horizon"
          title="Renewal horizon"
          value={expiring.length}
          badge="members"
          subtitle={`Validity ends within ${a.expiryAlertDays} days (or has ended)`}
          footer="Renewal notice window: Admin Settings, Membership lifecycle"
          icon={Clock}
          tone="amber"
        />}
        {showArrears && <AlertCard
          testId="alert-urgent"
          title="Urgent action"
          value={a.grace + a.arrears}
          badge={`${a.grace} Grace • ${a.arrears} Arrears`}
          subtitle="Members behind on dues (lifecycle engine)"
          footer={
            <Link to="/arrears" className="font-bold text-[#2563EB] dark:text-[#1BA3C6] inline-flex items-center gap-1">
              Open the arrears report <ArrowRight className="h-3 w-3" />
            </Link>
          }
          icon={AlertTriangle}
          tone="rose"
        />}
        {showArrears && <AlertCard
          testId="alert-pending-deactivation"
          title="Pending deactivation"
          value={a.pendingDeactivation}
          subtitle="Waiting for an administrator to confirm"
          footer={
            <Link
              to="/participants"
              data-testid="pending-deactivation-link"
              className="font-bold text-[#2563EB] dark:text-[#1BA3C6] inline-flex items-center gap-1"
            >
              Open the confirmation list <ArrowRight className="h-3 w-3" />
            </Link>
          }
          icon={ShieldAlert}
          tone="slate"
        />}
        {showAgeOut && <AlertCard
          testId="alert-age-out"
          title="Age-out engine"
          value={ageOut.length}
          badge={`turning ${ageOutAge}`}
          subtitle={`Youth Club members within ${a.nearAgeOutAlertDays} days of leaving (ages ${a.youthMinAge} to ${a.youthMaxAge})`}
          footer="Limits from Admin Settings, Youth Club"
          icon={Sparkles}
          tone="blue"
        />}
      </div>

      {!showExpiry && !showArrears && !showAgeOut && (
        <DashboardEmpty title="All dashboard alerts are switched off" hint="Turn them on in Admin Settings, Policies, Dashboard alerts." />
      )}

      <p className="text-xs">
        <Link to="/missing-details" data-testid="alerts-missing-link" className="font-bold text-[#2563EB] dark:text-[#1BA3C6] inline-flex items-center gap-1">
          See every application and member with missing details <ArrowRight className="h-3 w-3" />
        </Link>
      </p>
      <MissingDetailsList />

      <RenewalsOverdue rows={a.renewalsOverdue ?? []} />

      {showExpiry && <DashCard
        testId="validity-register"
        title={`${a.expiryAlertDays}-day validity register`}
        subtitle="Chamber-roll members whose validity ends within the renewal window, soonest first"
      >
        {expiring.length === 0 ? (
          <DashboardEmpty title={`No membership ends within the next ${a.expiryAlertDays} days`} />
        ) : (
          <>
          <ListFilterBar bar={validity.bar} testId="validity-filters" placeholder="Search name, NIC, SCCI ID or number" />
          {validity.rows.length === 0 && <p data-testid="validity-filter-empty" className="py-6 text-center text-xs text-slate-500">No member matches this selection.</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2 px-3 text-left">Member</th>
                  <th className="py-2 px-3 text-left">Category</th>
                  <th className="py-2 px-3 text-left">Status</th>
                  <th className="py-2 px-3 text-left">Valid until</th>
                  <th className="py-2 px-3 text-right">Days</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {validity.rows.map((m) => (
                  <tr key={m.memberId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2 px-3">
                      <Link to={`/participants/${m.participantId}`} className="font-bold text-slate-900 dark:text-white hover:text-[#2563EB]">
                        {m.displayName}
                      </Link>
                      <div className="font-mono text-[10px] text-slate-500">{m.membershipNo}</div>
                    </td>
                    <td className="py-2 px-3">{humanize(m.category)}</td>
                    <td className="py-2 px-3">{humanize(m.status)}</td>
                    <td className="py-2 px-3 font-mono">{formatDate(m.validUntil)}</td>
                    <td className={cn('py-2 px-3 text-right font-bold tabular-nums', m.daysRemaining < 0 ? 'text-[#C2362F]' : 'text-slate-900 dark:text-white')}>
                      {m.daysRemaining < 0 ? `${-m.daysRemaining} overdue` : m.daysRemaining}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs gap-1">
                        <Link to={`/participants/${m.participantId}?tab=billing&addFee=1`} data-testid="renew-dues">
                          <CreditCard className="h-3 w-3" /> Renew dues
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </DashCard>}

      {showAgeOut && <DashCard
        testId="age-out-register"
        title="Youth age-out register"
        subtitle={`Current Youth Business Club members reaching age ${ageOutAge} within ${a.nearAgeOutAlertDays} days, or already past it`}
      >
        <label className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
          Show
          <select data-testid="age-out-filter" value={ageOutFilter} onChange={(e) => setAgeOutFilter(e.target.value)}
            className="h-9 max-w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900">
            {AGE_OUT_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </label>
        {ageOutGroup.length > 0 && <ListFilterBar bar={ageOutSearch.bar} testId="age-out-filters" placeholder="Search name, NIC or SCCI ID" />}
        {shownAgeOut.length === 0 ? (
          <DashboardEmpty title={ageOut.length === 0 ? 'No Youth Club member is near the age limit' : ageOutGroup.length > 0 ? 'Nobody matches this selection' : 'Nobody in this group is near the age limit'} hint={`Ages ${a.youthMinAge} to ${a.youthMaxAge}; alert window ${a.nearAgeOutAlertDays} days.`} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2 px-3 text-left">Member</th>
                  <th className="py-2 px-3 text-left">Date of birth</th>
                  <th className="py-2 px-3 text-right">Age</th>
                  <th className="py-2 px-3 text-left">Leaves the club on</th>
                  <th className="py-2 px-3 text-right">Days</th>
                </tr>
              </thead>
              <tbody>
                {shownAgeOut.map((y) => (
                  <tr key={y.participantId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2 px-3">
                      <Link to={`/participants/${y.participantId}`} className="font-bold text-slate-900 dark:text-white hover:text-[#2563EB]">
                        {y.displayName}
                      </Link>
                      {y.scciCode && <div className="font-mono text-[10px] text-slate-500">{y.scciCode}</div>}
                    </td>
                    <td className="py-2 px-3 font-mono">{formatDate(y.dateOfBirth)}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{y.currentAge}</td>
                    <td className="py-2 px-3 font-mono">{formatDate(y.ageOutDate)}</td>
                    <td className={cn('py-2 px-3 text-right font-bold tabular-nums', y.hasAgedOut ? 'text-[#C2362F]' : '')}>
                      {y.hasAgedOut ? 'Aged out' : y.daysUntilAgeOut}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashCard>}
    </div>
  );
}
