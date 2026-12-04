import React, { useState } from 'react';
import { cn } from '@/lib/utils';

export default function SectorDonutChart({
  distribution,
  size = 190,
  strokeWidth = 24,
  embedded = false,
  className = '',
}) {
  const [hoveredSector, setHoveredSector] = useState(null); // 'mfg' | 'srv' | 'trd' | 'oth' | null

  const mfg = distribution?.manufacturing?.count ?? 0;
  const srv = distribution?.service?.count ?? 0;
  const trd = distribution?.trading?.count ?? 0;
  const oth = distribution?.other?.count ?? 0;
  const total = distribution?.total || mfg + srv + trd + oth || 9;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const mfgPercent = total > 0 ? (mfg / total) * 100 : 0;
  const srvPercent = total > 0 ? (srv / total) * 100 : 0;
  const trdPercent = total > 0 ? (trd / total) * 100 : 0;
  const othPercent = total > 0 ? (oth / total) * 100 : 0;

  const mfgDash = (mfgPercent / 100) * circumference;
  const srvDash = (srvPercent / 100) * circumference;
  const trdDash = (trdPercent / 100) * circumference;
  const othDash = (othPercent / 100) * circumference;

  const srvOffset = -mfgDash;
  const trdOffset = -(mfgDash + srvDash);
  const othOffset = -(mfgDash + srvDash + trdDash);

  return (
    <div
      className={cn(
        'flex flex-col md:flex-row items-center justify-between gap-6 relative w-full',
        !embedded && 'p-6 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl transition-colors',
        className
      )}
    >
      {/* ── Interactive Floating Tooltip when hovering over a sector ── */}
      {hoveredSector && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-in fade-in duration-150">
          <div className="px-3.5 py-1.5 rounded-xl bg-slate-900/95 dark:bg-[#12182b]/95 text-white shadow-xl border border-slate-700 text-center min-w-[170px]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              {hoveredSector === 'mfg'
                ? 'Manufacturing Sector'
                : hoveredSector === 'srv'
                ? 'Service & Logistics'
                : hoveredSector === 'trd'
                ? 'Trade & Commerce'
                : 'Mining & Gemmology'}
            </p>
            <p className="text-xs font-bold text-white mt-0.5">
              {hoveredSector === 'mfg'
                ? `${mfg} Enterprises • ${mfgPercent.toFixed(1)}%`
                : hoveredSector === 'srv'
                ? `${srv} Enterprises • ${srvPercent.toFixed(1)}%`
                : hoveredSector === 'trd'
                ? `${trd} Enterprises • ${trdPercent.toFixed(1)}%`
                : `${oth} Enterprises • ${othPercent.toFixed(1)}%`}
            </p>
          </div>
          <div className="w-2 h-2 bg-slate-900 dark:bg-[#12182b] rotate-45 -mt-1 mx-auto border-r border-b border-slate-700" />
        </div>
      )}

      {/* SVG Donut with Interactive Slices */}
      <div
        className="relative flex items-center justify-center shrink-0 cursor-pointer"
        onMouseLeave={() => setHoveredSector(null)}
      >
        <svg width={size} height={size} className="transform -rotate-90 overflow-visible">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800/80"
          />

          {/* Manufacturing: Chamber Blue #2563eb */}
          {mfgPercent > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#2563eb"
              strokeWidth={hoveredSector === 'mfg' ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={`${mfgDash} ${circumference}`}
              strokeDashoffset="0"
              onMouseEnter={() => setHoveredSector('mfg')}
              className="transition-all duration-300 cursor-pointer"
            />
          )}

          {/* Service: Sky Blue #0284c7 */}
          {srvPercent > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#0284c7"
              strokeWidth={hoveredSector === 'srv' ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={`${srvDash} ${circumference}`}
              strokeDashoffset={srvOffset}
              onMouseEnter={() => setHoveredSector('srv')}
              className="transition-all duration-300 cursor-pointer"
            />
          )}

          {/* Trading: Executive Slate #475569 */}
          {trdPercent > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#475569"
              strokeWidth={hoveredSector === 'trd' ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={`${trdDash} ${circumference}`}
              strokeDashoffset={trdOffset}
              onMouseEnter={() => setHoveredSector('trd')}
              className="transition-all duration-300 cursor-pointer"
            />
          )}

          {/* Other / Mining: Emerald #059669 */}
          {othPercent > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#059669"
              strokeWidth={hoveredSector === 'oth' ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={`${othDash} ${circumference}`}
              strokeDashoffset={othOffset}
              onMouseEnter={() => setHoveredSector('oth')}
              className="transition-all duration-300 cursor-pointer"
            />
          )}
        </svg>

        {/* Dynamic Center Label changing on hover */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none p-1">
          {hoveredSector === 'mfg' ? (
            <>
              <span className="text-2xl font-bold text-blue-600 dark:text-sky-400 font-roboto animate-in zoom-in-95 duration-150">
                {mfg}
              </span>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Mfg ({mfgPercent.toFixed(1)}%)
              </span>
            </>
          ) : hoveredSector === 'srv' ? (
            <>
              <span className="text-2xl font-bold text-sky-600 dark:text-sky-400 font-roboto animate-in zoom-in-95 duration-150">
                {srv}
              </span>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Service ({srvPercent.toFixed(1)}%)
              </span>
            </>
          ) : hoveredSector === 'trd' ? (
            <>
              <span className="text-2xl font-bold text-slate-700 dark:text-slate-300 font-roboto animate-in zoom-in-95 duration-150">
                {trd}
              </span>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Trade ({trdPercent.toFixed(1)}%)
              </span>
            </>
          ) : hoveredSector === 'oth' ? (
            <>
              <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-roboto animate-in zoom-in-95 duration-150">
                {oth}
              </span>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Mining ({othPercent.toFixed(1)}%)
              </span>
            </>
          ) : (
            <>
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight font-roboto">
                {total}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Enterprises
              </span>
            </>
          )}
        </div>
      </div>

      {/* Interactive Legend Cards */}
      <div className="grid grid-cols-2 gap-3 w-full">
        <div
          onMouseEnter={() => setHoveredSector('mfg')}
          onMouseLeave={() => setHoveredSector(null)}
          className={cn(
            'p-3 rounded-xl border cursor-pointer transition-all duration-200',
            hoveredSector === 'mfg'
              ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-400 dark:border-blue-500 shadow-sm'
              : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          )}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600 shadow-xs" />
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Manufacturing
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-base font-extrabold text-slate-900 dark:text-white font-roboto">
              {mfg}
            </span>
            <span className="text-xs font-bold text-blue-600 dark:text-sky-400 font-roboto">
              {mfgPercent.toFixed(1)}%
            </span>
          </div>
        </div>

        <div
          onMouseEnter={() => setHoveredSector('srv')}
          onMouseLeave={() => setHoveredSector(null)}
          className={cn(
            'p-3 rounded-xl border cursor-pointer transition-all duration-200',
            hoveredSector === 'srv'
              ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-500 shadow-sm'
              : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          )}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-500 shadow-xs" />
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Service &amp; IT
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-base font-extrabold text-slate-900 dark:text-white font-roboto">
              {srv}
            </span>
            <span className="text-xs font-bold text-sky-600 dark:text-sky-400 font-roboto">
              {srvPercent.toFixed(1)}%
            </span>
          </div>
        </div>

        <div
          onMouseEnter={() => setHoveredSector('trd')}
          onMouseLeave={() => setHoveredSector(null)}
          className={cn(
            'p-3 rounded-xl border cursor-pointer transition-all duration-200',
            hoveredSector === 'trd'
              ? 'bg-slate-100 dark:bg-slate-800 border-slate-400 dark:border-slate-500 shadow-sm'
              : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          )}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-600 shadow-xs" />
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Trading &amp; Retail
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-base font-extrabold text-slate-900 dark:text-white font-roboto">
              {trd}
            </span>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 font-roboto">
              {trdPercent.toFixed(1)}%
            </span>
          </div>
        </div>

        <div
          onMouseEnter={() => setHoveredSector('oth')}
          onMouseLeave={() => setHoveredSector(null)}
          className={cn(
            'p-3 rounded-xl border cursor-pointer transition-all duration-200',
            hoveredSector === 'oth'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-500 shadow-sm'
              : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          )}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-xs" />
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Mining &amp; Gemmology
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-base font-extrabold text-slate-900 dark:text-white font-roboto">
              {oth}
            </span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-roboto">
              {othPercent.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
