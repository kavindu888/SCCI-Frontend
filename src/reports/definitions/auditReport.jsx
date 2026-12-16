import { getHistoricalReport } from '@/api/dashboard.api';
import { presetRange } from '../core/common';
import DatePicker from '@/components/common/DatePicker';

export const AUDIT_SECTIONS = [
  { id: 'activity', label: 'Activity in the period' },
  { id: 'position', label: 'Position today' },
  { id: 'sectors', label: 'Sector composition' },
  { id: 'scales', label: 'Enterprise scale distribution' },
  { id: 'clubs', label: 'Clubs' },
  { id: 'velocity', label: 'Month by month' },
];

const input = 'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5';

export const auditReport = {
  id: 'audit',
  title: 'Date-Range Audit Report',
  fileName: 'Audit_Report',
  sections: AUDIT_SECTIONS,
  sectionsLabel: 'Sections to include',
  sectionNoun: 'section',
  formats: ['pdf', 'doc'],
  signatureOptional: false,
  defaults: { preset: 'last-12', startDate: presetRange('last-12')[0], endDate: presetRange('last-12')[1] },
  dataKey: (o) => `${o.startDate}|${o.endDate}`,
  async loadData(o) {
    if (!o.startDate || !o.endDate || o.startDate > o.endDate) throw Object.assign(new Error('The start date must be on or before the end date.'), { soft: true });
    return getHistoricalReport({ startDate: o.startDate, endDate: o.endDate });
  },
  renderOptions({ options, set }) {
    return (
      <fieldset className="space-y-1.5" data-testid="report-date-range">
        <legend className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Period</legend>
        <select
          data-testid="report-preset"
          value={options.preset}
          onChange={(e) => {
            const v = e.target.value;
            set(v === 'custom' ? { preset: v } : { preset: v, startDate: presetRange(v)[0], endDate: presetRange(v)[1] });
          }}
          className={`${input} text-xs`}
        >
          <option value="last-12">Last 12 months</option>
          <option value="this-year">This calendar year</option>
          <option value="last-year">Last calendar year</option>
          <option value="custom">Custom range</option>
        </select>
        <div className="flex items-center gap-2 text-xs">
          <DatePicker value={options.startDate} onChange={(e) => set({ preset: 'custom', startDate: e.target.value })} data-testid="report-start" className={input} />
          <span>to</span>
          <DatePicker value={options.endDate} onChange={(e) => set({ preset: 'custom', endDate: e.target.value })} data-testid="report-end" className={input} />
        </div>
      </fieldset>
    );
  },
  async build(args) {
    const { buildAuditReport } = await import('../builders/auditBuilder');
    return buildAuditReport(args);
  },
};
