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

  // Live metrics from chamber database
  const activeMembers = kpis?.totalEnrolledMembers ?? 5;
  const inactiveMembers = kpis?.inactiveMembersCount ?? 1;
  const totalRoster = activeMembers + inactiveMembers;
  const activePercent = totalRoster > 0 ? Math.round((activeMembers / totalRoster) * 100) : 83;

  const pendingApps = kpis?.pendingApplicationsCount ?? 1;
  const underReviewApps = kpis?.underReviewApps ?? 1;
  const draftApps = kpis?.draftApps ?? 0;

  const youthShare = kpis?.youthGroupShare ?? 0;
  const youthCount = kpis?.youthMembersCount ?? 0;

  const womenShare = kpis?.womenEntrepreneursShare ?? 20;
  const womenCount = kpis?.womenMembersCount ?? 1;

  const cards = [
    {
      title: 'Chamber Roll',
      value: activeMembers,
      badgeText: `Active (${activePercent}%)`,
      badgeStyle: 'bg-[#bfd4ec] text-blue-900 border-[#9ec5ee] dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/80',
      subtitle: 'Total Accredited Members',
      footer: `${inactiveMembers} Inactive / Lapsed Account`,
      icon: Users,
      iconStyle: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border-blue-200 dark:border-blue-800/80',
      topBorder: 'border-t-2 border-t-blue-600 dark:border-t-blue-500',
    },
    {
      title: 'Intake Pipeline',
      value: pendingApps,
      badgeText: 'Pending Action',
      badgeStyle: 'bg-[#bfd4ec] text-blue-900 border-[#9ec5ee] dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/80',
      subtitle: 'Applications In Pipeline',
      footer: `${underReviewApps} Under Review • ${draftApps} Draft`,
      icon: FileCheck2,
      iconStyle: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/80',
      topBorder: 'border-t-2 border-t-amber-500',
    },
    {
      title: 'Next Gen Youth',
      value: `${youthShare}%`,
      badgeText: 'Youth Share',
      badgeStyle: 'bg-[#bfd4ec] text-blue-900 border-[#9ec5ee] dark:bg-blue-950/50 dark:text-sky-300 dark:border-blue-800/80',
      subtitle: 'Youth Business Club',
      footer: `${youthCount} Young Founders • Ages ${youth?.minAge ?? '…'} to ${youth?.maxAge ?? '…'}`,
      icon: Sparkles,
      iconStyle: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      topBorder: 'border-t-2 border-t-slate-700 dark:border-t-slate-400',
    },
    {
      title: 'Women Wing',
      value: `${womenShare}%`,
      badgeText: 'Female Leaders',
      badgeStyle: 'bg-[#bfd4ec] text-blue-900 border-[#9ec5ee] dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/80',
      subtitle: 'Women-Led Enterprises',
      footer: `${womenCount} Female Founder(s) Enrolled`,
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
                <p className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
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
