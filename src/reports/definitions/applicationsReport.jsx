import { listParticipants } from '@/api/participants.api';

// Applications list report (Active / Deactivated accounts). pageData = { query, tab, total, filterSummary, search }.
// The report honours the page's current tab, search and filters; the dialog can also widen it to a whole roster.
const SCOPES = [
  ['view', 'Current list (this tab, search and filters)'],
  ['active', 'All active accounts'],
  ['inactive', 'All deactivated accounts'],
  ['all', 'Whole roster (active + deactivated)'],
];

export const applicationsReport = {
  id: 'applications',
  title: 'Applications report',
  fileName: 'Applications_Report',
  sections: [
    { id: 'summary', label: 'Summary page with charts' },
    { id: 'details', label: 'Detail tables' },
  ],
  sectionsLabel: 'Parts to include',
  sectionNoun: 'part',
  formats: ['pdf', 'xlsx'],
  charts: true,
  signatureOptional: true,
  defaults: { scope: 'view' },
  dataKey: (o) => o.scope,
  async loadData(options, pageData) {
    const base = { page: 1, pageSize: 5000 };
    const query =
      options.scope === 'view'
        ? { ...pageData.query, ...base }
        : { ...base, status: options.scope === 'all' ? 'All' : options.scope };
    const res = await listParticipants(query);
    return { rows: res?.items ?? [], total: res?.total ?? 0 };
  },
  renderOptions({ options, set, pageData }) {
    return (
      <fieldset className="space-y-1.5" data-testid="report-scope">
        <legend className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Accounts to include</legend>
        {SCOPES.map(([value, label]) => (
          <label key={value} className="flex items-center gap-2 text-xs">
            <input type="radio" name="scope" checked={options.scope === value} onChange={() => set({ scope: value })} data-testid={`report-scope-${value}`} />
            {label}
          </label>
        ))}
        {options.scope === 'view' && pageData?.filterSummary?.length > 0 && (
          <p className="pl-5 text-[11px] text-slate-500 dark:text-slate-400">{pageData.filterSummary.join('; ')}</p>
        )}
      </fieldset>
    );
  },
  async build(args) {
    const b = await import('../builders/applicationsBuilder');
    return args.format === 'xlsx' ? b.buildApplicationsXlsx(args) : b.buildApplicationsReport(args);
  },
};
