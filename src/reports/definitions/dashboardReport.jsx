import { presetRange } from '../core/common';
import * as dashboardApi from '@/api/dashboard.api';
import DatePicker from '@/components/common/DatePicker';

// Metadata only (small, ships with the page). The heavy builder is imported when the dialog builds a report.
export const DASHBOARD_TABS = [
  { id: 'overview', label: 'Overview & KPIs' },
  { id: 'sectors', label: 'Sectors & Enterprise Scale' },
  { id: 'wings', label: 'Wings & Gender Split' },
  { id: 'alerts', label: 'Alerts & Renewals' },
  { id: 'templates', label: 'Official Blank Templates' },
];

export const dashboardReport = {
  id: 'dashboard',
  title: 'Dashboard report',
  fileName: 'Dashboard_Report',
  sections: DASHBOARD_TABS,
  sectionsLabel: 'Dashboard tabs to include',
  sectionNoun: 'tab',
  formats: ['pdf', 'xlsx'],
  charts: true,
  defaults: { startDate: presetRange('last-12')[0], endDate: presetRange('last-12')[1] },
  signatureOptional: false,
  dataKey: (o) => `${o.startDate}|${o.endDate}`,
  async loadData(o) {
    const [analytics, awaiting, activity] = await Promise.all([
      dashboardApi.getDashboardAnalytics(),
      dashboardApi.getAwaitingDecision().catch(() => null),
      o.startDate && o.endDate && o.startDate <= o.endDate
        ? dashboardApi.getHistoricalReport({ startDate: o.startDate, endDate: o.endDate }).catch(() => null)
        : Promise.resolve(null),
    ]);
    return { analytics, awaiting, activity };
  },
  renderOptions({ options, set }) {
    const bad = options.startDate && options.endDate && options.startDate > options.endDate;
    return (
      <fieldset className="space-y-1.5" data-testid="report-date-range">
        <legend className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Date range (Overview activity)</legend>
        <div className="flex items-center gap-2 text-xs">
          <DatePicker value={options.startDate} onChange={(e) => set({ startDate: e.target.value })} data-testid="report-start" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5" />
          <span>to</span>
          <DatePicker value={options.endDate} onChange={(e) => set({ endDate: e.target.value })} data-testid="report-end" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5" />
        </div>
        {bad && <p role="alert" className="text-[11px] text-rose-600">The start date must be on or before the end date.</p>}
      </fieldset>
    );
  },
  async build(args) {
    const b = await import('../builders/dashboardBuilder');
    return args.format === 'xlsx' ? b.buildDashboardXlsx(args) : b.buildDashboardReport(args);
  },
};
