import { listParticipants } from '@/api/participants.api';
import { getSettings } from '@/api/settings.api';
import { WING_ORDER, WING_INFO } from '@/lib/wingInfo';

// Club / wing directory reports: one club or several, and which parts. Used by the Wing Directory page (default: that
// club, honouring the page's search and filters) and by the Dashboard "Wings & Gender Split" tab (default: all clubs).
export const CLUB_PARTS = [
  { id: 'rules', label: 'Rules and key figures' },
  { id: 'chart', label: 'Summary tables (gender, standing)' },
  { id: 'members', label: 'Member table' },
];

export function makeClubReport({ defaultClubs = WING_ORDER } = {}) {
  return {
    id: `club-${defaultClubs.length === WING_ORDER.length ? 'all' : defaultClubs.join('-')}`,
    title: 'Club / wing report',
    fileName: 'Club_Report',
    sections: WING_ORDER.map((id) => ({ id, label: WING_INFO[id].name })),
    sectionsLabel: 'Clubs to include',
    sectionNoun: 'club',
    formats: ['pdf', 'xlsx'],
    charts: true,
    signatureOptional: true,
    defaults: { sections: defaultClubs, parts: CLUB_PARTS.map((p) => p.id) },
    dataKey: (o) => [...o.sections].sort().join(','),
    async loadData(options) {
      const [youth, ...lists] = await Promise.all([
        getSettings('YouthClub').then((r) => r?.value).catch(() => null),
        ...options.sections.map((wing) => listParticipants({ wing, pageSize: 1000, status: 'active' }).then((r) => ({ wing, items: r?.items ?? [] }))),
      ]);
      return { youth, lists };
    },
    renderOptions({ options, set }) {
      const parts = options.parts || CLUB_PARTS.map((p) => p.id);
      return (
        <fieldset className="space-y-1.5" data-testid="report-parts">
          <legend className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Parts to include</legend>
          {CLUB_PARTS.map((p) => (
            <label key={p.id} className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={parts.includes(p.id)}
                onChange={() => set({ parts: CLUB_PARTS.map((x) => x.id).filter((id) => (id === p.id ? !parts.includes(id) : parts.includes(id))) })}
                data-testid={`report-part-${p.id}`}
              />
              {p.label}
            </label>
          ))}
        </fieldset>
      );
    },
    async build(args) {
      const b = await import('../builders/clubBuilder');
      return args.format === 'xlsx' ? b.buildClubXlsx(args) : b.buildClubReport(args);
    },
  };
}
