import { Link } from 'react-router-dom';
import { Factory, Briefcase, Store, HelpCircle } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import { cn } from '@/lib/utils';
import { DashCard, DashboardEmpty } from './DashboardStates';
import { Donut, Bars } from './MiniCharts';

// P6-8: Sectors & Enterprise Scale. Every number is the chamber roll's businesses from the metrics service
// (GET /api/dashboard/analytics): sector total = scale total = cross-tab total. Tiers come from the Scale settings
// through the one classify engine; Corporate is a membership category, not a size, so it is not a column.

const SECTOR_ICONS = { Manufacturing: Factory, Services: Briefcase, Trading: Store, Unclassified: HelpCircle };
const TIERS = ['Micro', 'Small', 'Medium', 'Large'];

const cellLink = (sector, scale) => {
  const q = new URLSearchParams();
  if (sector) q.set('rollSector', sector);
  if (scale) q.set('rollScale', scale);
  return `/participants?${q.toString()}`;
};

function ScaleBands() {
  const { value: scale, isLoading, isError } = useSettings('Scale');
  if (isLoading) return <p className="text-xs text-slate-500">Loading the scale bands…</p>;
  if (isError || !scale?.thresholds) return <p className="text-xs text-rose-600">The scale bands could not be loaded from the settings.</p>;
  const groups = Object.keys(scale.thresholds);
  return (
    <div className="overflow-x-auto" data-testid="scale-bands">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-slate-500 dark:text-slate-400">
            <th className="py-1.5 pr-3 font-bold uppercase">Group</th>
            {TIERS.map((t) => (
              <th key={t} className="py-1.5 pr-3 font-bold uppercase">{t} (up to)</th>
            ))}
            <th className="py-1.5 font-bold uppercase">Extra Large</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => {
            const t = scale.thresholds[g];
            const key = (tier) => tier.charAt(0).toLowerCase() + tier.slice(1);
            return (
              <tr key={g} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-1.5 pr-3 font-semibold text-slate-800 dark:text-slate-200">{g}</td>
                {TIERS.map((tier) => (
                  <td key={tier} className="py-1.5 pr-3 text-slate-600 dark:text-slate-300 tabular-nums">
                    {t?.[key(tier)]?.maxEmployees ?? '…'} staff / {t?.[key(tier)]?.maxTurnoverMillions ?? '…'} Mn
                  </td>
                ))}
                <td className="py-1.5 text-slate-600 dark:text-slate-300">Above Large</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
        Rule: {scale.criteriaRule === 'LowerOf' ? 'the lower of the two tiers counts' : scale.criteriaRule === 'TurnoverPrevails' ? 'the turnover decides' : 'the higher of the two tiers counts'}.
        Turnover in LKR millions. From Admin Settings, Scale.
      </p>
    </div>
  );
}

export default function SectorScaleAnalytics({ analytics }) {
  const sectors = analytics.sectors ?? [];
  const scales = analytics.scales ?? [];
  const cross = analytics.crossTab ?? { columns: [], rows: [], columnTotals: [], total: 0 };
  const total = cross.total ?? 0;
  const withoutBusiness = analytics.kpis?.rollWithoutBusiness ?? 0;

  return (
    <div className="space-y-6" data-testid="sectors-tab">
      <p className="text-xs text-slate-500 dark:text-slate-400" data-testid="roll-business-note">
        <strong className="text-slate-800 dark:text-slate-200">{total}</strong> businesses of the{' '}
        <strong className="text-slate-800 dark:text-slate-200">{analytics.kpis?.chamberRoll ?? 0}</strong> chamber-roll members
        (one primary business each).{' '}
        {withoutBusiness > 0 && `${withoutBusiness} member(s) without a business profile are not in these charts.`}
      </p>

      {/* Sector cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="sector-cards">
        {sectors.map((s) => {
          const Icon = SECTOR_ICONS[s.label] ?? HelpCircle;
          return (
            <Link
              key={s.label}
              to={cellLink(s.label, null)}
              data-testid={`sector-card-${s.label}`}
              className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{s.label}</span>
                <Icon className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white" data-testid="count">{s.count}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{s.percent}% of roll businesses</p>
            </Link>
          );
        })}
      </div>

      {total === 0 ? (
        <DashCard title="Sector and scale">
          <DashboardEmpty
            title="No chamber-roll member has a business profile yet"
            hint="The sector and scale charts count the primary business of each Active or Grace member."
          />
        </DashCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DashCard title="Trade composition" subtitle="Roll businesses by sector group (Scale settings sector map)">
            <Donut testId="trade-composition" segments={sectors.map((s) => ({ label: s.label, count: s.count }))} centerLabel="Businesses" />
          </DashCard>
          <DashCard title="Enterprise scale distribution" subtitle="Micro to Extra Large from the scale engine; Unclassified = no turnover or staff count">
            <Bars testId="scale-bars" bars={scales.map((s) => ({ label: s.label, count: s.count }))} />
          </DashCard>
        </div>
      )}

      <DashCard title="Scale bands" subtitle="Tier limits per sector group, read from the Scale settings">
        <ScaleBands />
      </DashCard>

      <DashCard title="Sector x scale cross-tab" subtitle="Click a number to open those members in the Applications list" testId="cross-tab">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400">
                <th className="py-2 px-3 text-left font-bold uppercase">Sector</th>
                {cross.columns.map((c) => (
                  <th key={c} className="py-2 px-3 text-right font-bold uppercase">{c}</th>
                ))}
                <th className="py-2 px-3 text-right font-bold uppercase">Total</th>
              </tr>
            </thead>
            <tbody>
              {cross.rows.map((r) => (
                <tr key={r.sector} className="border-t border-slate-100 dark:border-slate-800" data-testid={`cross-row-${r.sector}`}>
                  <td className="py-2 px-3 font-semibold text-slate-800 dark:text-slate-200">{r.sector}</td>
                  {cross.columns.map((c, i) => (
                    <td key={c} className="py-2 px-3 text-right tabular-nums">
                      {r.cells[i] > 0 ? (
                        <Link
                          to={cellLink(r.sector, c)}
                          data-testid={`cell-${r.sector}-${c}`}
                          className="font-bold text-blue-600 dark:text-sky-400 hover:underline"
                          title={`Open the ${r.cells[i]} ${r.sector} / ${c} member(s)`}
                        >
                          {r.cells[i]}
                        </Link>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                  ))}
                  <td className="py-2 px-3 text-right font-extrabold text-slate-900 dark:text-white tabular-nums" data-testid="row-total">
                    {r.total}
                  </td>
                </tr>
              ))}
              <tr className={cn('border-t-2 border-slate-200 dark:border-slate-700 font-extrabold text-slate-900 dark:text-white')}>
                <td className="py-2 px-3">Total</td>
                {cross.columns.map((c, i) => (
                  <td key={c} className="py-2 px-3 text-right tabular-nums" data-testid={`column-total-${c}`}>
                    {cross.columnTotals?.[i] ?? 0}
                  </td>
                ))}
                <td className="py-2 px-3 text-right tabular-nums" data-testid="cross-total">{total}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </DashCard>
    </div>
  );
}
