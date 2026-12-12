import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, ListFilter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SettingsSectionPanel from '@/components/settings/SettingsSectionPanel';
import SectorManager from '@/components/settings/SectorManager';
import { SCALE_FIELDS, SCALE_LIMIT_TIERS } from '@/components/settings/settingsFields';
import { classifyScale, getScaleBusinesses } from '@/api/scale.api';
import { apiErrorMessage } from '@/api/client';
import { NOT_CLASSIFIED } from '@/lib/scale';

// One set of limits for every business: Edit -> Preview impact -> Confirm and save. The sizes are recalculated by the save.

const inputClass =
  'w-full rounded-lg border border-[color:var(--glass-border)] bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white';

function Limits({ draft, errors, change }) {
  const { data } = useQuery({ queryKey: ['scale', 'businesses', 'counts'], queryFn: () => getScaleBusinesses({ pageSize: 1 }) });
  const countCell = (tier) => (
    <td className="py-1.5 text-right whitespace-nowrap">
      <Link to={`/scale-businesses?tier=${encodeURIComponent(tier)}`} data-testid={`scale-count-${tier}`} className="font-bold text-[#2563EB] dark:text-[#1BA3C6] hover:underline">
        {data?.counts.find((c) => c.tier === tier)?.count ?? '…'}
      </Link>
    </td>
  );
  const cell = (key, tier, what, label, step) => {
    const path = `thresholds.${key}.${what}`;
    return (
      <td className="py-1.5 pr-2 align-top">
        <input type="number" min="0" step={step} aria-label={`${tier}: ${label}`} className={inputClass}
          value={draft.thresholds?.[key]?.[what] ?? ''}
          onChange={(e) => change(path, e.target.value === '' ? 0 : Number(e.target.value))} />
        {errors[path] && <p role="alert" data-field-error={path} className="mt-1 text-[11px] font-semibold text-rose-600">{errors[path]}</p>}
      </td>
    );
  };
  const plainRow = (tier, text) => (
    <tr className="border-t border-slate-100 dark:border-slate-800">
      <td className="py-1.5 pr-2 font-semibold text-slate-800 dark:text-slate-200">{tier}</td>
      <td colSpan={2} className="py-1.5 pr-2 text-slate-500">{text}</td>
      {countCell(tier)}
    </tr>
  );
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-xs" data-testid="scale-limits">
          <thead>
            <tr className="text-left text-slate-500 dark:text-slate-400">
              <th className="py-1.5 pr-2 font-bold">Scale</th>
              <th className="py-1.5 pr-2 font-bold">Turnover up to (LKR Mn)</th>
              <th className="py-1.5 pr-2 font-bold">Employees up to</th>
              <th className="py-1.5 text-right font-bold">Businesses</th>
            </tr>
          </thead>
          <tbody>
            {SCALE_LIMIT_TIERS.map(([key, tier]) => (
              <tr key={key} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-1.5 pr-2 font-semibold text-slate-800 dark:text-slate-200">{tier}</td>
                {cell(key, tier, 'maxTurnoverMillions', 'turnover up to (LKR Mn)', '0.01')}
                {cell(key, tier, 'maxEmployees', 'employees up to', '1')}
                {countCell(tier)}
              </tr>
            ))}
            {plainRow('Extra Large', 'Anything above Large')}
            {plainRow(NOT_CLASSIFIED, 'Turnover or employees missing')}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-slate-500">The counts are chamber-roll members&apos; primary businesses, as on the Dashboard.</p>
      <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
        <Link to="/scale-businesses"><ListFilter className="h-3.5 w-3.5" /> View businesses by scale</Link>
      </Button>
    </div>
  );
}

function Simulator() {
  const [input, setInput] = useState({ turnoverMillions: '', employees: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const run = async () => {
    setError('');
    try {
      setResult(await classifyScale({
        turnoverMillions: input.turnoverMillions === '' ? null : Number(input.turnoverMillions),
        employees: input.employees === '' ? null : Number(input.employees),
      }));
    } catch (err) {
      setResult(null);
      setError(apiErrorMessage(err));
    }
  };
  const field = (key, label) => (
    <input aria-label={`Simulator ${label}`} placeholder={label} type="number" min="0" value={input[key]} className={inputClass}
      onChange={(e) => setInput({ ...input, [key]: e.target.value })}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } }} />
  );
  return (
    <div data-testid="scale-simulator" className="rounded-xl border border-[color:var(--glass-border)] p-3 space-y-2">
      <h4 className="text-xs font-bold text-slate-900 dark:text-white">Simulator (saved limits)</h4>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {field('turnoverMillions', 'turnover (LKR Mn)')}
        {field('employees', 'employees')}
        <Button type="button" size="sm" variant="outline" className="text-xs" onClick={run}>Classify</Button>
      </div>
      {error && <p role="alert" className="text-[11px] text-rose-600">{error}</p>}
      {result && (
        <div data-testid="scale-simulator-result" className="text-xs space-y-0.5">
          <p><strong>{result.tier ?? NOT_CLASSIFIED}</strong></p>
          <p>From turnover: {result.turnoverTier ?? 'not given'}. From employees: {result.employeeTier ?? 'not given'}.</p>
          <p className="text-slate-600 dark:text-slate-400">{result.explanation}</p>
        </div>
      )}
    </div>
  );
}

export default function ScaleSettingsPanel() {
  const queryClient = useQueryClient();
  return (
    <SettingsSectionPanel
      section="Scale"
      title="Enterprise Scale"
      icon={BarChart3}
      description="One set of limits for every business. The system calculates Micro, Small, Medium, Large or Extra Large from the turnover and the employees; a manual size is never changed."
      fields={SCALE_FIELDS}
      confirmAfterPreview
      countLabels={{ businessesWillChange: 'Businesses that will change size' }}
      warning={(v) => (v?.toBeConfirmed ? 'These are the national SME framework values, to be confirmed by the chamber.' : null)}
      // The sizes were recalculated before the save answered: refresh every list and chart that shows a size.
      onSaved={() => queryClient.invalidateQueries()}
    >
      {({ draft, errors, change }) => (
        <div className="space-y-4">
          <Limits draft={draft} errors={errors} change={change} />
          <Simulator />
          <SectorManager />
        </div>
      )}
    </SettingsSectionPanel>
  );
}
