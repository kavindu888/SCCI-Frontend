import React from 'react';
import { useSettings } from '@/hooks/useSettings';
import { Users, FileCheck2, Sparkles, Award } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardKpiCards({ kpis, isLoading }) {
  const { value: youth } = useSettings('YouthClub'); // P5-4
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-32 rounded-2xl bg-slate-200/70 dark:bg-white/[0.06]" />
        ))}
      </div>
    );
  }

  // P6-7: definitions in PHASE6_CHANGES.md ("Metric definitions"); no fallback numbers.
  const k = kpis ?? {};
  const roll = k.chamberRoll ?? 0;
  const cards = [
    {
      testId: 'chamber-roll',
      color: '#2563EB',
      title: 'Chamber Roll',
      value: roll,
      badgeText: `${k.active ?? 0} Active • ${k.grace ?? 0} Grace`,
      subtitle: 'Members in Active or Grace status',
      footer: `${k.lapsed ?? 0} lapsed (${k.arrears ?? 0} Arrears, ${k.pendingDeactivation ?? 0} pending deactivation, ${k.deactivated ?? 0} deactivated)${k.toVerify ? `, ${k.toVerify} to verify` : ''}`,
      icon: Users,
    },
    {
      testId: 'intake-pipeline',
      color: '#1BA3C6',
      title: 'Intake Pipeline',
      value: k.intakePipeline ?? 0,
      badgeText: 'Open applications',
      subtitle: 'Draft, Eligibility, Committee, Board, Further information',
      footer: `${k.draft ?? 0} Draft • ${k.eligibilityReview ?? 0} Eligibility • ${k.underReview ?? 0} Committee • ${k.committeeApproved ?? 0} Board • ${k.needsMoreInformation ?? 0} Info`,
      icon: FileCheck2,
    },
    {
      testId: 'youth',
      color: '#2F9E44',
      title: 'Next Gen Youth',
      value: `${k.youthPercent ?? 0}%`,
      badgeText: 'of chamber roll',
      subtitle: 'Youth Business Club',
      footer: `${k.youthOnRoll ?? 0} on the roll in the Youth Club • Ages ${youth?.minAge ?? '…'} to ${youth?.maxAge ?? '…'}`,
      icon: Sparkles,
    },
    {
      testId: 'women',
      color: '#D9A021',
      title: "Women Entrepreneurs' Wing",
      value: `${k.womenPercent ?? 0}%`,
      badgeText: 'of chamber roll',
      subtitle: "Women Entrepreneurs' Wing (female members)",
      footer: `${k.womenOnRoll ?? 0} on the roll in the Women Entrepreneurs' Wing`,
      icon: Award,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c, idx) => {
        const Icon = c.icon;
        return (
          <div
            key={idx}
            data-testid={`kpi-${c.testId}`}
            style={{ '--kpi': c.color }}
            className="glass relative overflow-hidden p-5 rounded-2xl text-slate-900 dark:text-white flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {c.title}
                </span>
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                  style={{ background: `linear-gradient(135deg, ${c.color}, ${c.color}CC)`, boxShadow: `0 8px 18px -8px ${c.color}` }}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>

              <div className="flex items-baseline gap-2">
                <p data-testid="value" className="text-[32px] leading-none font-extrabold tracking-tight text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-heading)' }}>
                  {c.value}
                </p>
                <span
                  className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                  style={{ color: c.color, background: `color-mix(in srgb, ${c.color} 14%, transparent)` }}
                >
                  {c.badgeText}
                </span>
              </div>

              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-2">
                {c.subtitle}
              </h3>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-[color:var(--glass-border)] font-medium">
              {c.footer}
            </p>
          </div>
        );
      })}
    </div>
  );
}
