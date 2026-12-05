import React, { useState } from 'react';
import {
  Factory,
  Briefcase,
  TrendingUp,
  Layers,
  Building2,
  ShieldCheck,
  Pickaxe,
  Store,
  Sparkles,
  ArrowUpRight,
  BarChart3,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import SectorDonutChart from './SectorDonutChart';
import { useSettings } from '@/hooks/useSettings';

export default function SectorScaleAnalytics({ sectorDistribution, matrix, scaleBreakdown }) {
  const [hoveredScaleTier, setHoveredScaleTier] = useState(null);
  const [hoveredCell, setHoveredCell] = useState(null); // { sector, scale, count }
  // P5-5: tier limits come from the Scale settings (default group); counts are the tiers the scale engine stored.
  const { value: scale } = useSettings('Scale');
  const limits = scale?.thresholds?.[scale?.defaultGroup];
  const range = (lower, upper, unit, fmt = (v) => v) =>
    !limits ? '…' : upper ? `${lower ? `${fmt(lower)} – ` : 'Up to '}${fmt(upper)} ${unit}` : `Above ${fmt(lower)} ${unit}`;
  const mn = (v) => `${v}M LKR`;
  const staffOf = (lo, hi) => range(lo && limits?.[lo]?.maxEmployees, hi && limits?.[hi]?.maxEmployees, 'Employees');
  const turnoverOf = (lo, hi) => range(lo && limits?.[lo]?.maxTurnoverMillions, hi && limits?.[hi]?.maxTurnoverMillions, 'Turnover', mn);

  const rows = matrix ?? [
    { sector: 'Manufacturing', small: 0, medium: 0, large: 0, extraLarge: 0, total: 0 },
    { sector: 'Service', small: 0, medium: 0, large: 0, extraLarge: 0, total: 0 },
    { sector: 'Trading', small: 0, medium: 0, large: 0, extraLarge: 0, total: 0 },
  ];

  const colSmallTotal = rows.reduce((acc, r) => acc + (r.small || 0), 0);
  const colMediumTotal = rows.reduce((acc, r) => acc + (r.medium || 0), 0);
  const colLargeTotal = rows.reduce((acc, r) => acc + (r.large || 0), 0);
  const colExtraLargeTotal = rows.reduce((acc, r) => acc + (r.extraLarge || 0), 0);
  const colMicroTotal = rows.reduce((acc, r) => acc + (r.micro || 0), 0);
  const grandTotal = colMicroTotal + colSmallTotal + colMediumTotal + colLargeTotal + colExtraLargeTotal;

  // Sector breakdown stats
  const mfg = sectorDistribution?.manufacturing?.count ?? 0;
  const srv = sectorDistribution?.service?.count ?? 0;
  const trd = sectorDistribution?.trading?.count ?? 0;
  const oth = sectorDistribution?.other?.count ?? 0;

  const mfgPct = grandTotal > 0 ? Math.round((mfg / grandTotal) * 100) : 0;
  const srvPct = grandTotal > 0 ? Math.round((srv / grandTotal) * 100) : 0;
  const trdPct = grandTotal > 0 ? Math.round((trd / grandTotal) * 100) : 0;
  const othPct = grandTotal > 0 ? Math.max(0, 100 - (mfgPct + srvPct + trdPct)) : 0;

  // Calculate Scale Tier Data dynamically
  const getCountForScale = (code) => {
    if (scaleBreakdown && scaleBreakdown.length > 0) {
      const match = scaleBreakdown.find((b) =>
        b.label?.toLowerCase().includes(code.toLowerCase())
      );
      if (match) return match.count || 0;
    }
    if (code === 'small') return colSmallTotal;
    if (code === 'medium') return colMediumTotal;
    if (code === 'large') return colLargeTotal;
    if (code === 'extra') return colExtraLargeTotal;
    if (code === 'micro') return colMicroTotal;
    return 0;
  };

  const microCount = getCountForScale('micro');
  const smallCount = getCountForScale('small');
  const mediumCount = getCountForScale('medium');
  const largeCount = getCountForScale('large');
  const extraLargeCount = getCountForScale('extra');
  const totalScaleCount = microCount + smallCount + mediumCount + largeCount + extraLargeCount;

  const getPct = (cnt) =>
    totalScaleCount > 0 ? Number(((cnt / totalScaleCount) * 100).toFixed(1)) : 0;

  // Scale Cards Bar Graph Data
  const scaleTiers = [
    {
      tier: 'Micro Scale',
      code: 'micro',
      count: microCount,
      pct: getPct(microCount),
      staff: staffOf(null, 'micro'),
      turnover: turnoverOf(null, 'micro'),
      barColor: 'bg-gradient-to-r from-sky-500 to-blue-500',
      badgeColor: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-800',
      dotColor: 'bg-sky-500',
    },
    {
      tier: 'Small Scale',
      code: 'small',
      count: smallCount,
      pct: getPct(smallCount),
      staff: staffOf('micro', 'small'),
      turnover: turnoverOf('micro', 'small'),
      barColor: 'bg-gradient-to-r from-blue-600 to-indigo-600',
      badgeColor: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-sky-300 border-blue-200 dark:border-blue-800',
      dotColor: 'bg-blue-600',
    },
    {
      tier: 'Medium Scale',
      code: 'medium',
      count: mediumCount,
      pct: getPct(mediumCount),
      staff: staffOf('small', 'medium'),
      turnover: turnoverOf('small', 'medium'),
      barColor: 'bg-gradient-to-r from-indigo-600 to-blue-700',
      badgeColor: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
      dotColor: 'bg-indigo-600',
    },
    {
      tier: 'Large Scale',
      code: 'large',
      count: largeCount,
      pct: getPct(largeCount),
      staff: staffOf('medium', 'large'),
      turnover: turnoverOf('medium', 'large'),
      barColor: 'bg-gradient-to-r from-slate-600 to-slate-800 dark:from-slate-500 dark:to-slate-700',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      dotColor: 'bg-slate-600 dark:bg-slate-400',
    },
    {
      tier: 'Extra Large',
      code: 'extra-large',
      count: extraLargeCount,
      pct: getPct(extraLargeCount),
      staff: staffOf('large', null),
      turnover: turnoverOf('large', null),
      barColor: 'bg-gradient-to-r from-emerald-600 to-teal-600',
      badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      dotColor: 'bg-emerald-600',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ── 1. TOP 4 EXECUTIVE SECTOR CARDS WITH LIVE HOVER STATS ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Manufacturing */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 border-t-2 border-t-blue-600 dark:border-t-blue-500 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md cursor-default">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">
                Manufacturing
              </span>
              <div className="h-8 w-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border border-blue-200 dark:border-blue-800/80 flex items-center justify-center shrink-0">
                <Factory className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
                {mfg}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-sky-300 border-blue-200 dark:border-blue-800/80">
                Enterprises ({mfgPct}%)
              </span>
            </div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">
              Tea, Rubber, Garments &amp; Food
            </h4>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
            Major contributor to export revenue
          </p>
        </div>

        {/* Services & Logistics */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 border-t-2 border-t-sky-600 dark:border-t-sky-500 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md cursor-default">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">
                Service &amp; IT
              </span>
              <div className="h-8 w-8 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800/80 flex items-center justify-center shrink-0">
                <Briefcase className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
                {srv}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200 dark:border-sky-800/80">
                Enterprises ({srvPct}%)
              </span>
            </div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">
              Hospitality, Logistics &amp; Tech
            </h4>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
            Fastest growing chamber segment
          </p>
        </div>

        {/* Trading & Retail */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 border-t-2 border-t-slate-700 dark:border-t-slate-400 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md cursor-default">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">
                Commerce &amp; Trade
              </span>
              <div className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
                {trd}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700">
                Enterprises ({trdPct}%)
              </span>
            </div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">
              Wholesale &amp; Retail Supply
            </h4>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
            Regional distribution network
          </p>
        </div>

        {/* Mining & Agro */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 border-t-2 border-t-emerald-500 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md cursor-default">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-roboto">
                Mining &amp; Gemmology
              </span>
              <div className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-center shrink-0">
                <Pickaxe className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold font-roboto tracking-tight text-slate-900 dark:text-white">
                {oth}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80">
                Enterprises ({othPct}%)
              </span>
            </div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1.5 font-roboto">
              Precious Gems &amp; Mineral Mining
            </h4>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 font-medium">
            World-renowned Ratnapura gem corridor
          </p>
        </div>
      </div>

      {/* ── 2. SECTOR DONUT VISUALIZATION & SCALE THRESHOLDS (WITH INTERACTIVE HOVER TOOLTIPS) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Modern Sector Composition Donut (5 cols) */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 font-roboto">
                  Trade Composition Breakdown
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Hover over any slice or card to inspect exact quantities &amp; percentages
                </p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                Hover Slices
              </span>
            </div>

            {/* Top Multi-Segment Proportional Distribution Bar (Matches Right Card) */}
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex my-3 shadow-inner">
              {mfgPct > 0 && (
                <div
                  style={{ width: `${mfgPct}%` }}
                  className="h-full bg-blue-600 transition-all duration-300"
                  title={`Manufacturing: ${mfg} (${mfgPct}%)`}
                />
              )}
              {srvPct > 0 && (
                <div
                  style={{ width: `${srvPct}%` }}
                  className="h-full bg-sky-500 transition-all duration-300"
                  title={`Service & IT: ${srv} (${srvPct}%)`}
                />
              )}
              {trdPct > 0 && (
                <div
                  style={{ width: `${trdPct}%` }}
                  className="h-full bg-slate-600 transition-all duration-300"
                  title={`Trading: ${trd} (${trdPct}%)`}
                />
              )}
              {othPct > 0 && (
                <div
                  style={{ width: `${othPct}%` }}
                  className="h-full bg-emerald-500 transition-all duration-300"
                  title={`Mining & Gemmology: ${oth} (${othPct}%)`}
                />
              )}
            </div>
          </div>

          <div className="my-auto py-2">
            <SectorDonutChart distribution={sectorDistribution} embedded />
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Regional economic trade representation</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Total {grandTotal} Enterprises
            </span>
          </div>
        </div>

        {/* Right: MSME Business Scale Visual Bar Graph (7 cols) */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl flex flex-col justify-between relative">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 font-roboto">
                  Ministry MSME Enterprise Scale Classification
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  National MSME employment and turnover distribution bar chart
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-sky-300 border border-blue-200 dark:border-blue-800">
                <BarChart3 className="h-3 w-3" />
                Scale Bar Graph
              </span>
            </div>

            {/* Top Multi-Segment Proportional Distribution Bar */}
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex my-3 shadow-inner">
              {scaleTiers.map((t) => (
                <div
                  key={t.code}
                  style={{ width: `${t.pct}%` }}
                  onMouseEnter={() => setHoveredScaleTier(t)}
                  onMouseLeave={() => setHoveredScaleTier(null)}
                  className={cn(
                    'h-full transition-all duration-300 cursor-pointer',
                    t.barColor,
                    hoveredScaleTier?.code === t.code ? 'brightness-125' : ''
                  )}
                  title={`${t.tier}: ${t.count} (${t.pct}%)`}
                />
              ))}
            </div>

            {/* Scale Tiers Individual Bar Graphs */}
            <div className="space-y-2.5">
              {scaleTiers.map((t) => {
                const isHovered = hoveredScaleTier?.code === t.code;
                return (
                  <div
                    key={t.code}
                    onMouseEnter={() => setHoveredScaleTier(t)}
                    onMouseLeave={() => setHoveredScaleTier(null)}
                    className={cn(
                      'p-3 rounded-xl border transition-all duration-200 cursor-pointer',
                      isHovered
                        ? 'bg-slate-50 dark:bg-slate-800/80 border-blue-400 dark:border-blue-500 shadow-sm scale-[1.01]'
                        : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={cn('h-2.5 w-2.5 rounded-full shrink-0 shadow-xs', t.dotColor)} />
                        <span className="text-xs font-bold text-slate-900 dark:text-white font-roboto">
                          {t.tier}
                        </span>
                        <span className={cn('px-2 py-0.5 rounded-md text-[10px] font-semibold border', t.badgeColor)}>
                          {t.staff} &bull; {t.turnover}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white font-mono">
                          {t.count} {t.count === 1 ? 'Enterprise' : 'Enterprises'}
                        </span>
                        <span className="text-[11px] font-bold text-blue-600 dark:text-sky-400 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/80 px-2 py-0.5 rounded-md font-mono">
                          {t.pct}%
                        </span>
                      </div>
                    </div>

                    {/* Proportional Bar Graph Track */}
                    <div className="w-full h-3 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden relative shadow-inner">
                      <div
                        style={{ width: `${Math.min(100, Math.max(t.pct > 0 ? t.pct : 0, t.count > 0 ? 6 : 0))}%` }}
                        className={cn(
                          'h-full rounded-full transition-all duration-500 ease-out shadow-xs',
                          t.barColor,
                          isHovered ? 'brightness-110 shadow-sm' : ''
                        )}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Sri Lanka National MSME Policy Framework standards</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Total {totalScaleCount} Enterprises classified
            </span>
          </div>
        </div>
      </div>

      {/* ── 3. FULL OFFICIAL MSME CROSS-TABULATION MATRIX (WITH CELL HOVER TOOLTIPS) ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-blue-600 dark:bg-sky-400" />
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2 font-roboto">
                <Layers className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                Cross-Tabulation Matrix (Sectors × Scale Tiers)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hover over any cell to see exact enterprise share and classification
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            {grandTotal} Registered Entities
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1423] overflow-hidden shadow-sm dark:shadow-xl transition-colors relative">
          {/* Hover Cell Tooltip */}
          {hoveredCell && (
            <div className="absolute top-2 right-4 z-30 pointer-events-none animate-in fade-in duration-150">
              <div className="px-3 py-1.5 rounded-xl bg-slate-900/95 dark:bg-[#12182b]/95 text-white shadow-xl border border-slate-700 dark:border-cyan-500/40 text-center">
                <p className="text-[10px] font-black uppercase text-cyan-300">
                  {hoveredCell.sector} &bull; {hoveredCell.scale}
                </p>
                <p className="text-xs font-bold text-white mt-0.5">
                  Count: {hoveredCell.count} Enterprise(s)
                </p>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 text-[11px]">
                <tr>
                  <th className="py-4 px-5 font-black text-slate-900 dark:text-sky-300">
                    Economic Sector / Trade
                  </th>
                  <th className="py-4 px-4 text-center">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 font-bold">
                      Micro &amp; Small
                    </span>
                  </th>
                  <th className="py-4 px-4 text-center">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 font-bold">
                      Medium Scale
                    </span>
                  </th>
                  <th className="py-4 px-4 text-center">
                    <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 font-bold">
                      Large Scale
                    </span>
                  </th>
                  <th className="py-4 px-4 text-center">
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 font-bold">
                      Extra Large
                    </span>
                  </th>
                  <th className="py-4 px-5 text-right font-black text-slate-900 dark:text-white">
                    Sector Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium text-slate-800 dark:text-slate-200">
                {rows.map((r) => (
                  <tr
                    key={r.sector}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-4 px-5 font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                      <span className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
                      <span>{r.sector}</span>
                    </td>

                    {/* Small Scale Cell with Hover */}
                    <td
                      onMouseEnter={() => setHoveredCell({ sector: r.sector, scale: 'Small Scale', count: r.small ?? 0 })}
                      onMouseLeave={() => setHoveredCell(null)}
                      className={cn(
                        'py-4 px-4 text-center font-mono font-bold cursor-pointer transition-colors',
                        hoveredCell?.sector === r.sector && hoveredCell?.scale === 'Small Scale'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 scale-105'
                          : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                      )}
                    >
                      {(r.micro ?? 0) + (r.small ?? 0)}
                    </td>

                    {/* Medium Scale Cell with Hover */}
                    <td
                      onMouseEnter={() => setHoveredCell({ sector: r.sector, scale: 'Medium Scale', count: r.medium ?? 0 })}
                      onMouseLeave={() => setHoveredCell(null)}
                      className={cn(
                        'py-4 px-4 text-center font-mono font-bold cursor-pointer transition-colors',
                        hoveredCell?.sector === r.sector && hoveredCell?.scale === 'Medium Scale'
                          ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 scale-105'
                          : 'text-blue-600 dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-blue-950/30'
                      )}
                    >
                      {r.medium ?? 0}
                    </td>

                    {/* Large Scale Cell with Hover */}
                    <td
                      onMouseEnter={() => setHoveredCell({ sector: r.sector, scale: 'Large Scale', count: r.large ?? 0 })}
                      onMouseLeave={() => setHoveredCell(null)}
                      className={cn(
                        'py-4 px-4 text-center font-mono font-bold cursor-pointer transition-colors',
                        hoveredCell?.sector === r.sector && hoveredCell?.scale === 'Large Scale'
                          ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 scale-105'
                          : 'text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/30'
                      )}
                    >
                      {r.large ?? 0}
                    </td>

                    {/* Extra Large Cell with Hover */}
                    <td
                      onMouseEnter={() => setHoveredCell({ sector: r.sector, scale: 'Extra Large', count: r.extraLarge ?? 0 })}
                      onMouseLeave={() => setHoveredCell(null)}
                      className={cn(
                        'py-4 px-4 text-center font-mono font-bold cursor-pointer transition-colors',
                        hoveredCell?.sector === r.sector && hoveredCell?.scale === 'Extra Large'
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 scale-105'
                          : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                      )}
                    >
                      {r.extraLarge ?? 0}
                    </td>

                    {/* Sector Total Cell */}
                    <td className="py-4 px-5 text-right font-mono font-black text-slate-900 dark:text-white">
                      {r.total ?? ((r.micro || 0) + (r.small || 0) + (r.medium || 0) + (r.large || 0) + (r.extraLarge || 0))}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50/90 dark:bg-slate-900/80 border-t-2 border-slate-200 dark:border-slate-700/80 font-black text-slate-900 dark:text-white">
                <tr>
                  <td className="py-4 px-5 uppercase text-[11px] tracking-wider text-slate-600 dark:text-slate-300">
                    Total Enterprise Count
                  </td>
                  <td className="py-4 px-4 text-center font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    {colMicroTotal + colSmallTotal}
                  </td>
                  <td className="py-4 px-4 text-center font-mono text-blue-600 dark:text-sky-400 font-bold">
                    {colMediumTotal}
                  </td>
                  <td className="py-4 px-4 text-center font-mono text-purple-600 dark:text-purple-400 font-bold">
                    {colLargeTotal}
                  </td>
                  <td className="py-4 px-4 text-center font-mono text-rose-600 dark:text-rose-400 font-bold">
                    {colExtraLargeTotal}
                  </td>
                  <td className="py-4 px-5 text-right font-mono text-sm font-extrabold text-blue-600 dark:text-sky-400">
                    {grandTotal}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
