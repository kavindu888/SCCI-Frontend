import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Calendar,
  UserCheck,
  UserX,
  Loader2,
  ShieldAlert,
  BellRing,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRenewMember } from '@/hooks/useDashboard';
import { useSettings } from '@/hooks/useSettings';
import { formatDate } from '@/lib/formatters';
import { cn } from '@/lib/utils';

export default function DashboardAlertsWidget({ alerts }) {
  // P5-1: limits come from the settings, not from the code.
  const { value: youth } = useSettings('YouthClub');
  const { value: lifecycle } = useSettings('Lifecycle');
  const [hoveredExpiryId, setHoveredExpiryId] = useState(null);
  const [hoveredYouthId, setHoveredYouthId] = useState(null);

  const expiryList = alerts?.expiryAlerts ?? [];
  const youthList = alerts?.youthAgeOutAlerts ?? [];
  const [renewingId, setRenewingId] = useState(null);

  // Split urgent vs upcoming
  const criticalExpiries = expiryList.filter((m) => m.daysRemaining <= 14);
  const regularExpiries = expiryList.filter((m) => m.daysRemaining > 14);

  const renewMutation = useRenewMember({
    onSuccess: () => {
      setRenewingId(null);
    },
  });

  const handleQuickRenew = (member) => {
    // P5-3: renewing without a payment is an admin waiver and needs a reason (it is written to the status history).
    const reason = window.prompt(`Renew ${member.displayName} (#${member.membershipNo}) without a payment (admin waiver). Reason:`);
    if (reason?.trim()) {
      setRenewingId(member.memberId);
      renewMutation.mutate({ memberId: member.memberId, reason: reason.trim() });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ── 1. TOP 3 ALERT COCKPIT CARDS (Executive Style) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: 90-Day Renewal Horizon */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 border-t-2 border-t-amber-500 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md cursor-default">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">
                Renewal Horizon
              </span>
              <div className="h-8 w-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/80 flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
                {expiryList.length}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/80">
                Accounts Expiring
              </span>
            </div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">
              Upcoming 90-Day Window
            </h4>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
            Automated billing notices queued
          </p>
        </div>

        {/* Card 2: Critical Expiries <= 14 Days */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 border-t-2 border-t-rose-600 dark:border-t-rose-500 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md cursor-default">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">
                Urgent Action
              </span>
              <div className="h-8 w-8 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/80 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
                {criticalExpiries.length}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/80">
                Critical (≤ 14 Days)
              </span>
            </div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">
              Imminent Lapsing Risk
            </h4>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
            Direct executive intervention advised
          </p>
        </div>

        {/* Card 3: Youth Age-Out Milestones */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 border-t-2 border-t-blue-600 dark:border-t-blue-500 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md cursor-default">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">
                Age-Out Engine
              </span>
              <div className="h-8 w-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border border-blue-200 dark:border-blue-800/80 flex items-center justify-center shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
                {youthList.length}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-sky-300 border-blue-200 dark:border-blue-800/80">
                Approaching Age {youth?.maxAge ?? '…'}
              </span>
            </div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">
              Statutory 40 Limit Rule
            </h4>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
            Scheduled for Chamber Alumni archiving
          </p>
        </div>
      </div>

      {/* ── 2. 90-DAY EXPIRE RISK REGISTER WITH HOVER QUANTITY TOOLTIPS ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-amber-500" />
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2 font-roboto">
                <Clock className="h-4 w-4 text-amber-500" />
                90-Day Validity &amp; Subscription Expiry Alerts Register
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hover over countdown badges to inspect exact validity dates and invoice status
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            {expiryList.length} Accounts Monitored
          </span>
        </div>

        {expiryList.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 text-center shadow-sm dark:shadow-xl transition-colors">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              All Memberships in Continuous Good Standing
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
              No active chamber memberships are expiring within the next {lifecycle?.expiryAlertDays ?? '…'} days. All statutory annual subscription fees are paid.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1423] overflow-hidden shadow-sm dark:shadow-xl transition-colors relative">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 text-[11px]">
                  <tr>
                    <th className="py-4 px-5 font-bold">Member Entity</th>
                    <th className="py-4 px-4 font-bold">Category</th>
                    <th className="py-4 px-4 font-bold">Expiry Date</th>
                    <th className="py-4 px-4 font-bold">Countdown</th>
                    <th className="py-4 px-5 text-right font-bold">One-Click Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {expiryList.map((m) => (
                    <tr
                      key={m.memberId}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <Link
                          to={`/participants/${m.participantId}`}
                          className="font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-400 inline-flex items-center gap-1.5"
                        >
                          <span>{m.displayName}</span>
                        </Link>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          #{m.membershipNo}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px]">
                          {m.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-800 dark:text-slate-200">
                        {formatDate(m.validUntil)}
                      </td>
                      <td
                        className="py-3.5 px-4 relative"
                        onMouseEnter={() => setHoveredExpiryId(m.memberId)}
                        onMouseLeave={() => setHoveredExpiryId(null)}
                      >
                        <span
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer transition-transform hover:scale-105',
                            m.daysRemaining <= 14
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                              : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                          )}
                        >
                          <Clock className="h-3 w-3" />
                          {m.daysRemaining < 0
                            ? 'Expired'
                            : `${m.daysRemaining} days remaining`}
                        </span>

                        {/* Interactive Countdown Tooltip */}
                        {hoveredExpiryId === m.memberId && (
                          <div className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full z-30 pointer-events-none animate-in fade-in duration-150">
                            <div className="px-3 py-1.5 rounded-xl bg-slate-900/95 dark:bg-[#12182b]/95 text-white shadow-xl border border-slate-700 text-center whitespace-nowrap">
                              <p className="text-[10px] font-bold text-amber-300">
                                Exact Expiration: {formatDate(m.validUntil)}
                              </p>
                              <p className="text-[10px] text-slate-300">
                                {m.daysRemaining <= 14 ? '⚠️ Immediate renewal required' : 'Standard renewal window'}
                              </p>
                            </div>
                            <div className="w-1.5 h-1.5 bg-slate-900 dark:bg-[#12182b] rotate-45 -mt-0.5 mx-auto border-r border-b border-slate-700" />
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Button
                          size="sm"
                          onClick={() => handleQuickRenew(m)}
                          disabled={renewingId === m.memberId}
                          className="h-8 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer gap-1.5"
                        >
                          {renewingId === m.memberId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3.5 w-3.5" />
                          )}
                          <span>Renew Dues</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ── 3. YOUTH WING AGE-OUT PREDICTIVE REGISTER WITH HOVER QUANTITY TOOLTIPS ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-blue-600 dark:bg-sky-400" />
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2 font-roboto">
                <Sparkles className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                Youth Wing Auto-Age-Out Predictive Register (age limit {youth?.maxAge ?? '…'})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hover over age badges to inspect exact milestones and alumni archiving triggers
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-sky-300 border border-blue-200 dark:border-blue-800">
            {youthList.length} Scheduled
          </span>
        </div>

        {youthList.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 text-center shadow-sm dark:shadow-xl transition-colors">
            <div className="h-12 w-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              No Pending Age-Out Transitions
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
              All active Youth Business Club participants are well within the age limit of {youth?.maxAge ?? '…'}.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1423] overflow-hidden shadow-sm dark:shadow-xl transition-colors">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 text-[11px]">
                  <tr>
                    <th className="py-4 px-5 font-bold">Youth Entrepreneur</th>
                    <th className="py-4 px-4 font-bold">Date of Birth</th>
                    <th className="py-4 px-4 font-bold">Current Age</th>
                    <th className="py-4 px-4 font-bold">40th Birthday Milestone</th>
                    <th className="py-4 px-4 font-bold">Days Remaining</th>
                    <th className="py-4 px-5 text-right font-bold">Dossier Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {youthList.map((y) => (
                    <tr
                      key={y.participantId}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <Link
                          to={`/participants/${y.participantId}`}
                          className="font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-sky-400"
                        >
                          {y.displayName}
                        </Link>
                        <span className="text-[11px] text-slate-400 block font-mono">
                          {y.identifier}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 font-mono">
                        {y.dateOfBirth}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-blue-700 dark:text-sky-300 font-mono">
                        {y.currentAge} yrs
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-800 dark:text-slate-200">
                        {y.fortiethBirthday}
                      </td>
                      <td
                        className="py-3.5 px-4 relative"
                        onMouseEnter={() => setHoveredYouthId(y.participantId)}
                        onMouseLeave={() => setHoveredYouthId(null)}
                      >
                        <span
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer transition-transform hover:scale-105',
                            y.hasAgedOut
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                              : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                          )}
                        >
                          {y.hasAgedOut ? 'Aged Out (Eligible for Alumni)' : `${y.daysUntilForty} days remaining`}
                        </span>

                        {/* Interactive Milestone Tooltip */}
                        {hoveredYouthId === y.participantId && (
                          <div className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full z-30 pointer-events-none animate-in fade-in duration-150">
                            <div className="px-3 py-1.5 rounded-xl bg-slate-900/95 dark:bg-[#12182b]/95 text-white shadow-xl border border-slate-700 text-center whitespace-nowrap">
                              <p className="text-[10px] font-bold text-sky-300">
                                40 Milestone: {y.fortiethBirthday}
                              </p>
                              <p className="text-[10px] text-slate-300">
                                {y.hasAgedOut ? 'Eligible for Chamber Alumni' : `${y.daysUntilForty} days to automatic archive`}
                              </p>
                            </div>
                            <div className="w-1.5 h-1.5 bg-slate-900 dark:bg-[#12182b] rotate-45 -mt-0.5 mx-auto border-r border-b border-slate-700" />
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          asChild
                          className="h-8 text-xs font-semibold gap-1 text-blue-700 dark:text-sky-300 border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        >
                          <Link to={`/participants/${y.participantId}`}>
                            <span>View Profile</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
