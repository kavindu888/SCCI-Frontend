import React from 'react';
import { useSettings } from '@/hooks/useSettings';
import { Users, FileCheck2, Sparkles, Award } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export default function DashboardKpiCards({ kpis, isLoading }) {
  const { value: youth } = useSettings('YouthClub'); // P5-4
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800" />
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
      title: 'Chamber Roll',
      value: roll,
      badgeText: `${k.active ?? 0} Active • ${k.grace ?? 0} Grace`,
      badgeStyle: 'bg-[#bfd4ec] text-blue-900 border-[#9ec5ee] dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/80',
      subtitle: 'Members in Active or Grace status',
      footer: `${k.lapsed ?? 0} lapsed (${k.arrears ?? 0} Arrears, ${k.pendingDeactivation ?? 0} pending deactivation, ${k.deactivated ?? 0} deactivated)`,
      icon: Users,
      iconStyle: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border-blue-200 dark:border-blue-800/80',
      topBorder: 'border-t-2 border-t-blue-600 dark:border-t-blue-500',
    },
    {
      testId: 'intake-pipeline',
      title: 'Intake Pipeline',
      value: k.intakePipeline ?? 0,
      badgeText: 'Open applications',
      badgeStyle: 'bg-[#bfd4ec] text-blue-900 border-[#9ec5ee] dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/80',
      subtitle: 'Draft, Under review, Further information, Committee approved',
      footer: `${k.draft ?? 0} Draft • ${k.underReview ?? 0} Committee • ${k.committeeApproved ?? 0} Board • ${k.needsMoreInformation ?? 0} Info`,
      icon: FileCheck2,
      iconStyle: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/80',
      topBorder: 'border-t-2 border-t-amber-500',
    },
    {
      testId: 'youth',
      title: 'Next Gen Youth',
      value: `${k.youthPercent ?? 0}%`,
      badgeText: 'of chamber roll',
      badgeStyle: 'bg-[#bfd4ec] text-blue-900 border-[#9ec5ee] dark:bg-blue-950/50 dark:text-sky-300 dark:border-blue-800/80',
      subtitle: 'Youth Business Club',
      footer: `${k.youthOnRoll ?? 0} on the roll in the Youth Club • Ages ${youth?.minAge ?? '…'} to ${youth?.maxAge ?? '…'}`,
      icon: Sparkles,
      iconStyle: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      topBorder: 'border-t-2 border-t-slate-700 dark:border-t-slate-400',
    },
    {
      testId: 'women',
      title: 'Women Wing',
      value: `${k.womenPercent ?? 0}%`,
      badgeText: 'of chamber roll',
      badgeStyle: 'bg-[#bfd4ec] text-blue-900 border-[#9ec5ee] dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/80',
      subtitle: "Women's Wing (female members)",
      footer: `${k.womenOnRoll ?? 0} on the roll in the Women's Wing`,
      icon: Award,
      iconStyle: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800/80',
      topBorder: 'border-t-2 border-t-sky-500',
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
            className={cn(
              'p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white',
              'shadow-sm dark:shadow-xl flex flex-col justify-between transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md',
              c.topBorder
            )}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">
                  {c.title}
                </span>
                <div className={cn('h-8 w-8 rounded-xl border flex items-center justify-center shrink-0', c.iconStyle)}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>

              <div className="flex items-baseline gap-2">
                <p data-testid="value" className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
                  {c.value}
                </p>
                <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', c.badgeStyle)}>
                  {c.badgeText}
                </span>
              </div>

              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">
                {c.subtitle}
              </h3>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
              {c.footer}
            </p>
          </div>
        );
      })}
    </div>
  );
}
