import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SettingsSectionPanel from '@/components/settings/SettingsSectionPanel';
import { classifyScale, getScaleStatus } from '@/api/scale.api';
import { apiErrorMessage } from '@/api/client';
import { formatDateTime } from '@/lib/formatters';

// P5-5: Scale settings: thresholds per group and tier, the sector -> group map, the criteria rule (in plain words),
// Edit -> Preview impact ("N businesses will change") -> Confirm; the recalculation then runs in the background.

const GROUPS = ['Manufacturing', 'Services', 'Trading'];
const LIMIT_TIERS = [
  ['micro', 'Micro'],
  ['small', 'Small'],
  ['medium', 'Medium'],
  ['large', 'Large'],
];
const RULES = [
  { value: 'HigherOf', label: 'Higher of the two: the larger tier of turnover and employees counts' },
  { value: 'LowerOf', label: 'Lower of the two: the smaller tier of turnover and employees counts' },
  { value: 'TurnoverPrevails', label: 'Turnover prevails: turnover decides; employees only when turnover is unknown' },
];

const FIELDS = [
  { path: 'criteriaRule', label: 'Criteria rule', type: 'select', options: RULES, wide: true,
    help: 'Each business gets a tier from its turnover and a tier from its employees; this rule decides which one counts.' },
  { path: 'defaultGroup', label: 'Group for a sector not in the table', type: 'select', options: GROUPS },
  { path: 'toBeConfirmed', label: 'Values are the national SME framework defaults, to be confirmed by the chamber', type: 'boolean' },
  ...GROUPS.flatMap((g) => [
    { heading: `${g}: upper limits per tier (above Large is Extra Large)` },
    ...LIMIT_TIERS.flatMap(([key, label]) => [
      { path: `thresholds.${g}.${key}.maxTurnoverMillions`, label: `${label}: turnover up to (LKR Mn)`, type: 'number', min: 0, step: 0.01 },
      { path: `thresholds.${g}.${key}.maxEmployees`, label: `${label}: employees up to`, type: 'number', min: 1 },
    ]),
  ]),
];

const inputClass =
  'w-full rounded-lg border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white';

function SectorMap({ draft, setDraft, errors }) {
  const [newSector, setNewSector] = useState('');
  const entries = Object.entries(draft.sectorGroups || {}).sort(([a], [b]) => a.localeCompare(b));
  const setMap = (map) => setDraft({ ...draft, sectorGroups: map });
  return (
    <div data-testid="scale-sector-map" className="space-y-2">
      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Sector → group</h4>
      <p className="text-[11px] text-slate-500">The sector chosen on a business decides its group. Sectors not listed use the default group.</p>
      <table className="w-full text-xs">
        <tbody>
          {entries.map(([sector, group]) => (
            <tr key={sector} className="border-b border-slate-100 dark:border-slate-800">
              <td className="py-1 pr-2">{sector}</td>
              <td className="py-1 pr-2 w-40">
                <select aria-label={`Group of ${sector}`} value={group} className={inputClass} onChange={(e) => setMap({ ...draft.sectorGroups, [sector]: e.target.value })}>
                  {GROUPS.map((g) => <option key={g}>{g}</option>)}
                </select>
                {errors[`sectorGroups.${sector}`] && <p role="alert" className="text-[11px] text-rose-600">{errors[`sectorGroups.${sector}`]}</p>}
              </td>
              <td className="py-1 w-10">
                <Button type="button" size="sm" variant="ghost" aria-label={`Remove ${sector}`} className="h-7 p-1 text-rose-600"
                  onClick={() => { const { [sector]: _, ...rest } = draft.sectorGroups; setMap(rest); }}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex gap-2">
        <input aria-label="New sector" placeholder="New sector" value={newSector} onChange={(e) => setNewSector(e.target.value)} className={inputClass} />
        <Button type="button" size="sm" variant="outline" className="gap-1 text-xs" disabled={!newSector.trim()}
          onClick={() => { setMap({ ...draft.sectorGroups, [newSector.trim()]: draft.defaultGroup || GROUPS[1] }); setNewSector(''); }}>
          <Plus className="h-3.5 w-3.5" /> Add sector
        </Button>
      </div>
    </div>
  );
}

function Simulator() {
  const [input, setInput] = useState({ sector: '', turnoverMillions: '', employees: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const run = async () => {
    setError('');
    try {
      setResult(await classifyScale({
        sector: input.sector || null,
        turnoverMillions: input.turnoverMillions === '' ? null : Number(input.turnoverMillions),
        employees: input.employees === '' ? null : Number(input.employees),
      }));
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };
  return (
    <div data-testid="scale-simulator" className="rounded-xl border border-[color:var(--glass-border)] p-3 space-y-2">
      <h4 className="text-xs font-bold text-slate-900 dark:text-white">Simulator (saved rules)</h4>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input aria-label="Simulator sector" placeholder="Sector" value={input.sector} onChange={(e) => setInput({ ...input, sector: e.target.value })} className={inputClass} />
        <input aria-label="Simulator turnover (LKR Mn)" placeholder="Turnover (LKR Mn)" type="number" min="0" value={input.turnoverMillions} onChange={(e) => setInput({ ...input, turnoverMillions: e.target.value })} className={inputClass} />
        <input aria-label="Simulator employees" placeholder="Employees" type="number" min="0" value={input.employees} onChange={(e) => setInput({ ...input, employees: e.target.value })} className={inputClass} />
        <Button type="button" size="sm" variant="outline" className="text-xs" onClick={run}>Classify</Button>
      </div>
      {error && <p role="alert" className="text-[11px] text-rose-600">{error}</p>}
      {result && (
        <p data-testid="scale-simulator-result" className="text-xs">
          <strong>{result.tier ?? 'Not enough data'}</strong> · {result.explanation}
        </p>
      )}
    </div>
  );
}

function RecalculationStatus({ watching }) {
  const { data } = useQuery({
    queryKey: ['scale', 'status'],
    queryFn: getScaleStatus,
    refetchInterval: (q) => (q.state.data?.busy || watching ? 2000 : false),
  });
  if (!data) return null;
  return (
    <p data-testid="scale-status" className="text-[11px] text-slate-600 dark:text-slate-400">
      {data.busy
        ? 'Recalculating business sizes…'
        : data.lastRunAt
          ? `Last recalculation (rules version ${data.lastVersion}): ${data.lastChanged ?? 0} business(es) changed size, ${formatDateTime(data.lastRunAt)}.`
          : 'No recalculation has run since the server started.'}
      {data.lastError ? ` Last error: ${data.lastError}` : ''}
    </p>
  );
}

export default function ScaleSettingsPanel() {
  const queryClient = useQueryClient();
  const [watching, setWatching] = useState(false);
  return (
    <SettingsSectionPanel
      section="Scale"
      title="Enterprise Scale"
      icon={BarChart3}
      description="Micro, Small, Medium, Large and Extra Large per sector group. The size of every business is generated from these rules; a manual size is never changed."
      fields={FIELDS}
      confirmAfterPreview
      countLabels={{ businessesWillChange: 'Businesses that will change size' }}
      warning={(v) => (v?.toBeConfirmed ? 'These are the national SME framework values, to be confirmed by the chamber.' : null)}
      onSaved={() => {
        setWatching(true);
        setTimeout(() => setWatching(false), 20000);
        // The sizes were recalculated before the save answered: refresh every list and chart that shows a size.
        queryClient.invalidateQueries();
      }}
    >
      {({ draft, errors, setDraft }) => (
        <div className="space-y-4">
          <SectorMap draft={draft} setDraft={setDraft} errors={errors} />
          <Simulator />
          <RecalculationStatus watching={watching} />
        </div>
      )}
    </SettingsSectionPanel>
  );
}
