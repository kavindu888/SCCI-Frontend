import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Clock, CreditCard, ShieldAlert, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, humanize } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { DashCard, DashboardEmpty } from './DashboardStates';

// P6-10: Alerts & Renewals. Windows come from the settings (Lifecycle.expiryAlertDays, YouthClub.nearAgeOutAlertDays,
// YouthClub.maxAge) through GET /api/dashboard/analytics; the Grace / Arrears / Pending deactivation counts are the
// lifecycle engine's member statuses. Nothing here holds a default number.

function AlertCard({ title, value, badge, subtitle, footer, icon: Icon, tone, testId, children }) {
  const tones = {
    amber: ['border-t-amber-500', 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/80'],
    rose: ['border-t-rose-600 dark:border-t-rose-500', 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/80'],
    blue: ['border-t-blue-600 dark:border-t-blue-500', 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border-blue-200 dark:border-blue-800/80'],
    slate: ['border-t-slate-600', 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'],
  }[tone];
  return (
    <div
      data-testid={testId}
      className={cn(
        'p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 border-t-2 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between',
        tones[0]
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

export default function DashboardAlertsWidget({ analytics }) {
  const a = analytics.alerts;
  const expiring = a.expiring ?? [];
  const ageOut = a.ageOut ?? [];
  const ageOutAge = a.youthMaxAge + 1;

  return (
    <div className="space-y-6" data-testid="alerts-tab">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AlertCard
          testId="alert-renewal-horizon"
          title="Renewal horizon"
          value={expiring.length}
          badge="members"
          subtitle={`Validity ends within ${a.expiryAlertDays} days (or has ended)`}
          footer="Window from Admin Settings, Lifecycle"
          icon={Clock}
          tone="amber"
        />
        <AlertCard
          testId="alert-urgent"
          title="Urgent action"
          value={a.grace + a.arrears}
          badge={`${a.grace} Grace • ${a.arrears} Arrears`}
          subtitle="Members behind on dues (lifecycle engine)"
          footer={
            <Link to="/arrears" className="font-bold text-blue-600 dark:text-sky-400 inline-flex items-center gap-1">
              Open the arrears report <ArrowRight className="h-3 w-3" />
            </Link>
          }
          icon={AlertTriangle}
          tone="rose"
        />
        <AlertCard
          testId="alert-pending-deactivation"
          title="Pending deactivation"
          value={a.pendingDeactivation}
          subtitle="Waiting for an administrator to confirm"
          footer={
            <Link
              to="/participants"
              data-testid="pending-deactivation-link"
              className="font-bold text-blue-600 dark:text-sky-400 inline-flex items-center gap-1"
            >
              Open the confirmation list <ArrowRight className="h-3 w-3" />
            </Link>
          }
          icon={ShieldAlert}
          tone="slate"
        />
        <AlertCard
          testId="alert-age-out"
          title="Age-out engine"
          value={ageOut.length}
          badge={`turning ${ageOutAge}`}
          subtitle={`Youth Club members within ${a.nearAgeOutAlertDays} days of leaving (ages ${a.youthMinAge} to ${a.youthMaxAge})`}
          footer="Limits from Admin Settings, Youth Club"
          icon={Sparkles}
          tone="blue"
        />
      </div>

      <DashCard
        testId="validity-register"
        title={`${a.expiryAlertDays}-day validity register`}
        subtitle="Chamber-roll members whose validity ends within the renewal window, soonest first"
      >
        {expiring.length === 0 ? (
          <DashboardEmpty title={`No membership ends within the next ${a.expiryAlertDays} days`} />
        ) : (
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
                {expiring.map((m) => (
                  <tr key={m.memberId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2 px-3">
                      <Link to={`/participants/${m.participantId}`} className="font-bold text-slate-900 dark:text-white hover:text-blue-600">
                        {m.displayName}
                      </Link>
                      <div className="font-mono text-[10px] text-slate-500">{m.membershipNo}</div>
                    </td>
                    <td className="py-2 px-3">{humanize(m.category)}</td>
                    <td className="py-2 px-3">{humanize(m.status)}</td>
                    <td className="py-2 px-3 font-mono">{formatDate(m.validUntil)}</td>
                    <td className={cn('py-2 px-3 text-right font-bold tabular-nums', m.daysRemaining < 0 ? 'text-rose-600' : 'text-slate-900 dark:text-white')}>
                      {m.daysRemaining < 0 ? `${-m.daysRemaining} overdue` : m.daysRemaining}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs gap-1">
                        <Link to={`/participants/${m.participantId}?tab=billing`} data-testid="renew-dues">
                          <CreditCard className="h-3 w-3" /> Renew dues
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashCard>

      <DashCard
        testId="age-out-register"
        title="Youth age-out register"
        subtitle={`Current Youth Business Club members reaching age ${ageOutAge} within ${a.nearAgeOutAlertDays} days, or already past it`}
      >
        {ageOut.length === 0 ? (
          <DashboardEmpty title="No Youth Club member is near the age limit" hint={`Ages ${a.youthMinAge} to ${a.youthMaxAge}; alert window ${a.nearAgeOutAlertDays} days.`} />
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
                {ageOut.map((y) => (
                  <tr key={y.participantId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2 px-3">
                      <Link to={`/participants/${y.participantId}`} className="font-bold text-slate-900 dark:text-white hover:text-blue-600">
                        {y.displayName}
                      </Link>
                      {y.scciCode && <div className="font-mono text-[10px] text-slate-500">{y.scciCode}</div>}
                    </td>
                    <td className="py-2 px-3 font-mono">{formatDate(y.dateOfBirth)}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{y.currentAge}</td>
                    <td className="py-2 px-3 font-mono">{formatDate(y.ageOutDate)}</td>
                    <td className={cn('py-2 px-3 text-right font-bold tabular-nums', y.hasAgedOut ? 'text-rose-600' : '')}>
                      {y.hasAgedOut ? 'Aged out' : y.daysUntilAgeOut}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashCard>
    </div>
  );
}
