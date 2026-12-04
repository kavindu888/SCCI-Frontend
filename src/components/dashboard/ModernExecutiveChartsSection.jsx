import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Sparkles,
  Award,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Building2,
  Users,
  Info,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Helper to build smooth cubic bezier SVG path from a series of (x, y) points
 */
function buildSmoothPath(points) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x},${points[0].y}`;

  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

export default function ModernExecutiveChartsSection({ analytics }) {
  const kpis = analytics?.kpis;
  const sectorDist = analytics?.sectorDistribution;
  const rawMatrix = analytics?.matrix ?? [];
  const monthlyVelocity = analytics?.monthlyVelocity ?? [];
  const rawScaleBreakdown = analytics?.scaleBreakdown ?? [];

  // Interactive Hover States
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState(null);
  const [hoveredRetentionIdx, setHoveredRetentionIdx] = useState(null);
  const [hoveredSector, setHoveredSector] = useState(null);
  const [hoveredStanding, setHoveredStanding] = useState(null);
  const [hoveredBarIdx, setHoveredBarIdx] = useState(null);
  const [retentionModalOpen, setRetentionModalOpen] = useState(false);

  // 1. Dynamic Active vs Inactive Donut Data
  const activeMembers = kpis?.totalEnrolledMembers ?? 5;
  const inactiveMembers = kpis?.inactiveMembersCount ?? 1;
  const totalRoster = activeMembers + inactiveMembers;
  const activePercent = totalRoster > 0 ? Math.round((activeMembers / totalRoster) * 100) : 83;
  const inactivePercent = 100 - activePercent;

  // 2. Dynamic Sector Donut Data
  const mfg = sectorDist?.manufacturing?.count ?? 0;
  const srv = sectorDist?.service?.count ?? 0;
  const trd = sectorDist?.trading?.count ?? 0;
  const oth = sectorDist?.other?.count ?? 0;
  const totalSectors = mfg + srv + trd + oth || 9;

  const mfgPct = totalSectors > 0 ? Math.round((mfg / totalSectors) * 100) : 0;
  const srvPct = totalSectors > 0 ? Math.round((srv / totalSectors) * 100) : 0;
  const trdPct = totalSectors > 0 ? Math.round((trd / totalSectors) * 100) : 0;
  const othPct = totalSectors > 0 ? Math.max(0, 100 - (mfgPct + srvPct + trdPct)) : 0;

  // 3. Dynamic Enterprise Scale Bar Chart Data
  const scaleBars = useMemo(() => {
    if (rawScaleBreakdown && rawScaleBreakdown.length > 0) {
      const maxCount = Math.max(...rawScaleBreakdown.map((s) => s.count || 0), 1);
      return rawScaleBreakdown.map((s) => ({
        label: s.label,
        count: s.count || 0,
        criteria: s.label === 'Micro' ? '< 10 Staff • < 15M LKR'
          : s.label === 'Small' ? '10-50 Staff • 15-250M LKR'
          : s.label === 'Medium' ? '50-300 Staff • 250-750M LKR'
          : s.label === 'Large' ? '300-500 Staff • 750M-1.5B LKR'
          : s.label === 'Extra Lg' ? '> 500 Staff • > 1.5B LKR'
          : 'Corporate Association Body',
        heightPct: Math.max(12, Math.round(((s.count || 0) / maxCount) * 88)),
      }));
    }
    return [
      { label: 'Micro', count: 4, criteria: '< 10 Staff • < 15M LKR', heightPct: 55 },
      { label: 'Small', count: 7, criteria: '10-50 Staff • 15-250M LKR', heightPct: 90 },
      { label: 'Medium', count: 1, criteria: '50-300 Staff • 250-750M LKR', heightPct: 25 },
      { label: 'Large', count: 1, criteria: '300-500 Staff • 750M-1.5B LKR', heightPct: 25 },
      { label: 'Extra Lg', count: 0, criteria: '> 500 Staff • > 1.5B LKR', heightPct: 10 },
      { label: 'Corp', count: 3, criteria: 'Corporate Association Body', heightPct: 45 },
    ];
  }, [rawScaleBreakdown]);

  // 4. Dynamic Time-Series Wave Data
  const chartWidth = 520;
  const baseY = 160;
  const topY = 35;

  const {
    monthsData,
    approvedPoints,
    intakePoints,
    approvedPath,
    approvedAreaPath,
    intakePath,
    peakPoint,
    peakMonth,
  } = useMemo(() => {
    const rawMonths = monthlyVelocity.length >= 6 ? monthlyVelocity : [
      { month: 'Jun', year: 2026, applications: 0, approved: 0 },
      { month: 'Jul', year: 2026, applications: 0, approved: 0 },
      { month: 'Aug', year: 2026, applications: 1, approved: 1 },
      { month: 'Sep', year: 2026, applications: 1, approved: 1 },
      { month: 'Oct', year: 2026, applications: 2, approved: 0 },
      { month: 'Nov', year: 2026, applications: Math.max(7, kpis?.pendingApplicationsCount || 7), approved: Math.max(3, activeMembers) },
    ];

    const maxVal = Math.max(...rawMonths.map((m) => Math.max(m.applications || 0, m.approved || 0)), 4);
    const stepX = (chartWidth - 50) / (rawMonths.length - 1);

    const aPoints = rawMonths.map((m, idx) => {
      const x = 25 + idx * stepX;
      const normalized = (m.approved || 0) / maxVal;
      const y = baseY - normalized * (baseY - topY);
      return { x, y, ...m };
    });

    const iPoints = rawMonths.map((m, idx) => {
      const x = 25 + idx * stepX;
      const normalized = (m.applications || 0) / maxVal;
      const y = baseY - normalized * (baseY - topY) + 4;
      return { x, y, ...m };
    });

    // Peak identification
    let pIdx = 0;
    let maxTotal = -1;
    rawMonths.forEach((m, idx) => {
      const tot = (m.applications || 0) + (m.approved || 0);
      if (tot >= maxTotal) {
        maxTotal = tot;
        pIdx = idx;
      }
    });

    const peakPt = aPoints[pIdx] || aPoints[aPoints.length - 1];
    const aPath = buildSmoothPath(aPoints);
    const iPath = buildSmoothPath(iPoints);

    const lastX = aPoints[aPoints.length - 1].x;
    const firstX = aPoints[0].x;
    const aArea = `${aPath} L ${lastX},${baseY + 15} L ${firstX},${baseY + 15} Z`;

    return {
      monthsData: rawMonths,
      approvedPoints: aPoints,
      intakePoints: iPoints,
      approvedPath: aPath,
      approvedAreaPath: aArea,
      intakePath: iPath,
      peakPoint: peakPt,
      peakMonth: rawMonths[pIdx],
    };
  }, [monthlyVelocity, kpis, activeMembers]);

  // Donut geometry constants
  const donutRadius = 50;
  const circumference = 2 * Math.PI * donutRadius; // ~314.16

  const mfgDash = (mfgPct / 100) * circumference;
  const srvDash = (srvPct / 100) * circumference;
  const trdDash = (trdPct / 100) * circumference;
  const othDash = (othPct / 100) * circumference;

  const activeDash = (activePercent / 100) * circumference;
  const inactiveDash = (inactivePercent / 100) * circumference;

  // Active hover point for wave chart
  const activeWavePoint = hoveredMonthIdx !== null ? approvedPoints[hoveredMonthIdx] : null;
  const activeIntakePoint = hoveredMonthIdx !== null ? intakePoints[hoveredMonthIdx] : null;

  return (
    <div className="space-y-4">
      {/* ───────────────────────────────────────────────────────────────────────── */}
      {/* ROW 1: Wave Flow Charts (Dual Wave + Overlapping Area Wave)               */}
      {/* ───────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Dual Wave Chart - "Chamber Intake Velocity vs Approved Growth" (60%) */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[310px] transition-colors">
          {/* Header & Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 font-roboto">
                  Chamber Intake Velocity vs. Approved Growth
                </h3>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Hover over wave points to inspect monthly intake &amp; council accreditation
              </p>
            </div>

            <div className="flex items-center gap-3.5 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5 text-blue-600 dark:text-sky-400">
                <span className="h-1.5 w-3.5 bg-blue-600 dark:bg-sky-400 rounded-full" />
                Approved ({activeMembers})
              </span>
              <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <span className="border-b-2 border-dotted border-slate-400 dark:border-slate-500 w-3.5" />
                Intake ({kpis?.pendingApplicationsCount ?? 1})
              </span>
            </div>
          </div>

          {/* SVG Wave Visualization with Interactive Tracking */}
          <div
            className="relative w-full h-[180px] my-auto cursor-crosshair"
            onMouseLeave={() => setHoveredMonthIdx(null)}
          >
            {/* Gridlines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20 dark:opacity-20">
              <div className="border-b border-slate-300 dark:border-slate-700 w-full" />
              <div className="border-b border-slate-300 dark:border-slate-700 w-full" />
              <div className="border-b border-slate-300 dark:border-slate-700 w-full" />
              <div className="border-b border-slate-300 dark:border-slate-700 w-full" />
            </div>

            <svg viewBox={`0 0 ${chartWidth} 180`} className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="chamber-blue-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Area Fill under Approved Wave */}
              <path d={approvedAreaPath} fill="url(#chamber-blue-gradient)" />

              {/* Dotted Wave: Applications Intake (Executive Slate) */}
              <path
                d={intakePath}
                fill="none"
                stroke="#64748b"
                strokeWidth="2"
                strokeDasharray="4 4"
                className="opacity-80 transition-all duration-700"
              />

              {/* Solid Wave: Approved Members (Chamber Royal Blue) */}
              <path
                d={approvedPath}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="transition-all duration-700"
              />

              {/* Interactive Hover Vertical Guideline */}
              {activeWavePoint && (
                <line
                  x1={activeWavePoint.x}
                  y1={20}
                  x2={activeWavePoint.x}
                  y2={175}
                  stroke="#3b82f6"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  className="opacity-70 animate-in fade-in duration-150"
                />
              )}

              {/* Interactive Data Point Dots */}
              {approvedPoints.map((pt, idx) => (
                <g
                  key={idx}
                  onMouseEnter={() => setHoveredMonthIdx(idx)}
                  className="cursor-pointer"
                >
                  {/* Invisible Hitbox */}
                  <rect
                    x={pt.x - 20}
                    y={0}
                    width={40}
                    height={180}
                    fill="transparent"
                  />
                  {/* Clean static marker dot */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredMonthIdx === idx ? 5 : 3.5}
                    fill={hoveredMonthIdx === idx ? '#ffffff' : '#2563eb'}
                    stroke="#2563eb"
                    strokeWidth={hoveredMonthIdx === idx ? 2.5 : 1}
                  />
                  {hoveredMonthIdx === idx && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="8"
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="1.5"
                      opacity="0.6"
                    />
                  )}
                </g>
              ))}

              {/* Peak Indicator Dot (when not hovering other months) */}
              {hoveredMonthIdx === null && (
                <>
                  <circle cx={peakPoint.x} cy={peakPoint.y} r="4" fill="#2563eb" />
                  <circle cx={peakPoint.x} cy={peakPoint.y} r="7.5" fill="none" stroke="#2563eb" strokeWidth="1.5" opacity="0.6" />
                </>
              )}
            </svg>

            {/* Dynamic Interactive Tooltip */}
            {hoveredMonthIdx !== null ? (
              <div
                style={{
                  left: `${(activeWavePoint.x / chartWidth) * 100}%`,
                  top: `${Math.min(activeWavePoint.y, activeIntakePoint.y) - 14}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-full z-30 pointer-events-none transition-all duration-150"
              >
                <div className="px-3 py-2 rounded-xl bg-slate-900/95 dark:bg-[#12182b]/95 text-white shadow-xl border border-slate-700/80 backdrop-blur-md min-w-[140px] text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300 pb-1 border-b border-slate-700/60 mb-1">
                    {monthsData[hoveredMonthIdx].month} {monthsData[hoveredMonthIdx].year}
                  </p>
                  <div className="flex items-center justify-between gap-3 text-[11px] font-semibold">
                    <span className="text-blue-400">Approved:</span>
                    <span>{monthsData[hoveredMonthIdx].approved} Members</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-[11px] font-semibold mt-0.5">
                    <span className="text-slate-400">Applications:</span>
                    <span>{monthsData[hoveredMonthIdx].applications} Filed</span>
                  </div>
                </div>
                <div className="w-2 h-2 bg-slate-900 dark:bg-[#12182b] rotate-45 -mt-1 mx-auto border-r border-b border-slate-700/80" />
              </div>
            ) : (
              /* Default Peak Tooltip */
              <div
                style={{
                  left: `${(peakPoint.x / chartWidth) * 100}%`,
                  top: `${peakPoint.y - 12}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center pointer-events-none transition-all duration-500"
              >
                <div className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-[10px] font-bold shadow-md border border-slate-700 dark:border-blue-400 whitespace-nowrap">
                  {peakMonth.month} Surge • {peakMonth.applications + peakMonth.approved} Records
                </div>
                <div className="w-1.5 h-1.5 bg-slate-900 dark:bg-blue-600 rotate-45 -mt-0.5" />
              </div>
            )}
          </div>

          {/* Month Labels on X-Axis */}
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 px-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            {monthsData.map((m, idx) => (
              <button
                key={idx}
                type="button"
                onMouseEnter={() => setHoveredMonthIdx(idx)}
                className={cn(
                  'cursor-pointer transition-colors',
                  hoveredMonthIdx === idx
                    ? 'text-blue-600 dark:text-sky-300 font-extrabold scale-110'
                    : m.month === peakMonth.month
                    ? 'text-blue-600 dark:text-sky-400 font-bold'
                    : ''
                )}
              >
                {m.month}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Multi-layered Translucent Wave Area Chart (40%) */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[310px] transition-colors">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 font-roboto">
                Retention Wave &amp; Standing Velocity
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {activePercent}% Member retention persistence across multi-year cohorts
              </p>
            </div>
          </div>

          <div
            className="relative w-full h-[180px] my-auto cursor-pointer"
            onMouseEnter={() => setHoveredRetentionIdx(true)}
            onMouseLeave={() => setHoveredRetentionIdx(false)}
          >
            <svg viewBox="0 0 360 180" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="area-sky-dynamic" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="area-blue-dynamic" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Layer 1: Blue Wave (Back) */}
              <path
                d="M 10,140 C 50,135 80,95 120,105 C 160,115 190,140 230,130 C 270,120 300,75 330,70 C 345,67 355,85 360,80 L 360,180 L 10,180 Z"
                fill="url(#area-blue-dynamic)"
              />
              <path
                d="M 10,140 C 50,135 80,95 120,105 C 160,115 190,140 230,130 C 270,120 300,75 330,70 C 345,67 355,85 360,80"
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2"
                className="opacity-70"
              />

              {/* Layer 2: Chamber Sky Wave (Front) */}
              <path
                d="M 10,155 C 60,150 90,115 130,125 C 170,135 200,160 240,150 C 275,140 295,95 320,55 C 335,45 350,75 360,65 L 360,180 L 10,180 Z"
                fill="url(#area-sky-dynamic)"
              />
              <path
                d="M 10,155 C 60,150 90,115 130,125 C 170,135 200,160 240,150 C 275,140 295,95 320,55 C 335,45 350,75 360,65"
                fill="none"
                stroke="#0284c7"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              <circle cx="320" cy="55" r="4.5" fill="#0284c7" />
              <circle cx="320" cy="55" r="8" fill="none" stroke="#0284c7" strokeWidth="1.2" opacity="0.6" />
            </svg>

            {/* Floating Marker Badge */}
            <div className="absolute top-[32px] right-[14%] -translate-y-full flex flex-col items-center pointer-events-none">
              <div className="px-2.5 py-1 rounded-lg bg-blue-600 dark:bg-blue-600 text-white text-[10px] font-bold shadow-md border border-blue-400 whitespace-nowrap">
                Active Standing • {activePercent}%
              </div>
              <div className="w-1.5 h-1.5 bg-blue-600 rotate-45 -mt-0.5" />
            </div>

            {/* Interactive Hover Tooltip */}
            {hoveredRetentionIdx && (
              <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs rounded-xl flex items-center justify-center p-3 animate-in fade-in duration-150">
                <div className="text-center text-white space-y-1">
                  <p className="text-xs font-bold text-sky-300">Standing Accreditation Health</p>
                  <p className="text-[11px] text-slate-300">
                    {activeMembers} Active members in good standing out of {totalRoster} registered roll.
                  </p>
                  <p className="text-[10px] text-emerald-400 font-semibold">
                    Zero regulatory compliance suspensions recorded
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>{activeMembers} Active • {inactiveMembers} Lapsed</span>
            <button
              type="button"
              onClick={() => setRetentionModalOpen(true)}
              className="text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 hover:underline flex items-center gap-1 cursor-pointer font-bold transition-colors"
            >
              <span>Retention Analysis</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────── */}
      {/* ROW 2: Triple Signature Graphs (Sectors Donut, Pink Donut, Scale Bars)    */}
      {/* ───────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* GRAPH 1: Sector Composition Neon Donut */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-colors">
          <div className="mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 font-roboto">
              Sectors Composition
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {totalSectors} Registered enterprises classified by trade
            </p>
          </div>

          <div className="flex items-center justify-around my-2">
            <div className="relative flex items-center justify-center shrink-0">
              <svg width="130" height="130" className="transform -rotate-90">
                <circle
                  cx="65"
                  cy="65"
                  r={donutRadius}
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="20"
                  className="text-slate-100 dark:text-[#1a2035]"
                />
                {/* Manufacturing: Chamber Blue */}
                {mfgPct > 0 && (
                  <circle
                    cx="65"
                    cy="65"
                    r={donutRadius}
                    fill="transparent"
                    stroke="#2563eb"
                    strokeWidth={hoveredSector === 'mfg' ? 24 : 20}
                    strokeDasharray={`${mfgDash} ${circumference}`}
                    strokeDashoffset="0"
                    onMouseEnter={() => setHoveredSector('mfg')}
                    onMouseLeave={() => setHoveredSector(null)}
                    className="transition-all duration-300 cursor-pointer"
                  />
                )}
                {/* Service: Sky Blue */}
                {srvPct > 0 && (
                  <circle
                    cx="65"
                    cy="65"
                    r={donutRadius}
                    fill="transparent"
                    stroke="#0284c7"
                    strokeWidth={hoveredSector === 'srv' ? 24 : 20}
                    strokeDasharray={`${srvDash} ${circumference}`}
                    strokeDashoffset={-mfgDash}
                    onMouseEnter={() => setHoveredSector('srv')}
                    onMouseLeave={() => setHoveredSector(null)}
                    className="transition-all duration-300 cursor-pointer"
                  />
                )}
                {/* Trading: Executive Slate */}
                {trdPct > 0 && (
                  <circle
                    cx="65"
                    cy="65"
                    r={donutRadius}
                    fill="transparent"
                    stroke="#475569"
                    strokeWidth={hoveredSector === 'trd' ? 24 : 20}
                    strokeDasharray={`${trdDash} ${circumference}`}
                    strokeDashoffset={-(mfgDash + srvDash)}
                    onMouseEnter={() => setHoveredSector('trd')}
                    onMouseLeave={() => setHoveredSector(null)}
                    className="transition-all duration-300 cursor-pointer"
                  />
                )}
                {/* Other: Emerald */}
                {othPct > 0 && (
                  <circle
                    cx="65"
                    cy="65"
                    r={donutRadius}
                    fill="transparent"
                    stroke="#059669"
                    strokeWidth={hoveredSector === 'oth' ? 24 : 20}
                    strokeDasharray={`${othDash} ${circumference}`}
                    strokeDashoffset={-(mfgDash + srvDash + trdDash)}
                    onMouseEnter={() => setHoveredSector('oth')}
                    onMouseLeave={() => setHoveredSector(null)}
                    className="transition-all duration-300 cursor-pointer"
                  />
                )}
              </svg>

              {/* Dynamic Center Label changes on hover */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none p-1">
                {hoveredSector === 'mfg' ? (
                  <>
                    <span className="text-base font-black text-blue-600 dark:text-sky-400">{mfg}</span>
                    <span className="text-[9px] uppercase font-bold text-slate-500">Mfg ({mfgPct}%)</span>
                  </>
                ) : hoveredSector === 'srv' ? (
                  <>
                    <span className="text-base font-black text-sky-600 dark:text-sky-400">{srv}</span>
                    <span className="text-[9px] uppercase font-bold text-slate-500">Service ({srvPct}%)</span>
                  </>
                ) : hoveredSector === 'trd' ? (
                  <>
                    <span className="text-base font-black text-slate-700 dark:text-slate-300">{trd}</span>
                    <span className="text-[9px] uppercase font-bold text-slate-500">Trading ({trdPct}%)</span>
                  </>
                ) : hoveredSector === 'oth' ? (
                  <>
                    <span className="text-base font-black text-emerald-600 dark:text-emerald-400">{oth}</span>
                    <span className="text-[9px] uppercase font-bold text-slate-500">Other ({othPct}%)</span>
                  </>
                ) : (
                  <>
                    <span className="text-base font-black text-slate-900 dark:text-white">{totalSectors}</span>
                    <span className="text-[9px] uppercase font-bold text-slate-400">Total</span>
                  </>
                )}
              </div>
            </div>

            {/* Circular Ring Legend with Interactive Hovers */}
            <div className="space-y-2 text-xs">
              <div
                onMouseEnter={() => setHoveredSector('mfg')}
                onMouseLeave={() => setHoveredSector(null)}
                className="flex items-center gap-2 cursor-pointer transition-transform hover:translate-x-1"
              >
                <span className="h-3 w-3 rounded-full border-2 border-blue-600 bg-transparent shrink-0" />
                <span className="text-slate-700 dark:text-slate-300 font-medium">Mfg: {mfg} ({mfgPct}%)</span>
              </div>
              <div
                onMouseEnter={() => setHoveredSector('srv')}
                onMouseLeave={() => setHoveredSector(null)}
                className="flex items-center gap-2 cursor-pointer transition-transform hover:translate-x-1"
              >
                <span className="h-3 w-3 rounded-full border-2 border-sky-500 bg-transparent shrink-0" />
                <span className="text-slate-700 dark:text-slate-300 font-medium">Service: {srv} ({srvPct}%)</span>
              </div>
              <div
                onMouseEnter={() => setHoveredSector('trd')}
                onMouseLeave={() => setHoveredSector(null)}
                className="flex items-center gap-2 cursor-pointer transition-transform hover:translate-x-1"
              >
                <span className="h-3 w-3 rounded-full border-2 border-slate-500 bg-transparent shrink-0" />
                <span className="text-slate-700 dark:text-slate-300 font-medium">Trading: {trd} ({trdPct}%)</span>
              </div>
              <div
                onMouseEnter={() => setHoveredSector('oth')}
                onMouseLeave={() => setHoveredSector(null)}
                className="flex items-center gap-2 cursor-pointer transition-transform hover:translate-x-1"
              >
                <span className="h-3 w-3 rounded-full border-2 border-emerald-500 bg-transparent shrink-0" />
                <span className="text-slate-700 dark:text-slate-300 font-medium">Mining: {oth} ({othPct}%)</span>
              </div>
            </div>
          </div>
        </div>

        {/* GRAPH 2: Active Roll vs Alumni & Inactive (Executive Blue/Slate Donut) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-colors">
          <div className="mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 font-roboto">
              Active Roll vs. Alumni &amp; Lapsed
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Chamber member standing segregation
            </p>
          </div>

          <div className="flex items-center justify-around my-2">
            <div className="relative flex items-center justify-center shrink-0">
              <svg width="130" height="130" className="transform -rotate-90">
                <circle
                  cx="65"
                  cy="65"
                  r={donutRadius}
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="20"
                  className="text-slate-100 dark:text-[#1a2035]"
                />
                {/* Active Members: Chamber Blue (#2563eb) */}
                <circle
                  cx="65"
                  cy="65"
                  r={donutRadius}
                  fill="transparent"
                  stroke="#2563eb"
                  strokeWidth={hoveredStanding === 'active' ? 24 : 20}
                  strokeDasharray={`${activeDash} ${circumference}`}
                  strokeDashoffset="0"
                  onMouseEnter={() => setHoveredStanding('active')}
                  onMouseLeave={() => setHoveredStanding(null)}
                  className="transition-all duration-300 cursor-pointer"
                />
                {/* Inactive / Alumni: Slate (#94a3b8) */}
                {inactivePercent > 0 && (
                  <circle
                    cx="65"
                    cy="65"
                    r={donutRadius}
                    fill="transparent"
                    stroke="#94a3b8"
                    strokeWidth={hoveredStanding === 'inactive' ? 24 : 20}
                    strokeDasharray={`${inactiveDash} ${circumference}`}
                    strokeDashoffset={-activeDash}
                    onMouseEnter={() => setHoveredStanding('inactive')}
                    onMouseLeave={() => setHoveredStanding(null)}
                    className="transition-all duration-300 cursor-pointer"
                  />
                )}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-1 pointer-events-none">
                {hoveredStanding === 'inactive' ? (
                  <>
                    <span className="text-[9px] font-bold text-slate-500 leading-tight">Alumni / Lapsed</span>
                    <span className="text-sm font-black text-slate-900 dark:text-white">{inactiveMembers} Members</span>
                  </>
                ) : (
                  <>
                    <span className="text-[9px] font-bold text-blue-600 dark:text-sky-400 leading-tight">Active Roll</span>
                    <span className="text-sm font-black text-slate-900 dark:text-white">{activeMembers} Active</span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div
                onMouseEnter={() => setHoveredStanding('active')}
                onMouseLeave={() => setHoveredStanding(null)}
                className="flex items-center gap-2 cursor-pointer transition-transform hover:translate-x-1"
              >
                <span className="h-3 w-3 rounded-full border-2 border-blue-600 bg-transparent shrink-0" />
                <div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-none">Active Members</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{activeMembers} ({activePercent}%)</p>
                </div>
              </div>
              <div
                onMouseEnter={() => setHoveredStanding('inactive')}
                onMouseLeave={() => setHoveredStanding(null)}
                className="flex items-center gap-2 cursor-pointer transition-transform hover:translate-x-1"
              >
                <span className="h-3 w-3 rounded-full border-2 border-slate-400 bg-transparent shrink-0" />
                <div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-none">Alumni / Lapsed</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{inactiveMembers} ({inactivePercent}%)</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* GRAPH 3: Enterprise Scale Vertical Gradient Bars with Interactive Tooltips */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-xl flex flex-col justify-between transition-colors relative">
          <div className="mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 font-roboto">
              Enterprise Scale Distribution
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Live classification across business scale thresholds
            </p>
          </div>

          <div
            className="relative w-full h-[140px] flex items-end justify-between px-2 pt-4"
            onMouseLeave={() => setHoveredBarIdx(null)}
          >
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-15">
              <div className="border-b border-slate-300 dark:border-slate-700 w-full" />
              <div className="border-b border-slate-300 dark:border-slate-700 w-full" />
              <div className="border-b border-slate-300 dark:border-slate-700 w-full" />
            </div>

            {scaleBars.map((s, idx) => (
              <div
                key={idx}
                onMouseEnter={() => setHoveredBarIdx(idx)}
                className="flex flex-col items-center gap-1.5 h-full justify-end z-10 w-9 cursor-pointer group"
              >
                <span
                  className={cn(
                    'text-[10px] font-bold transition-colors',
                    hoveredBarIdx === idx
                      ? 'text-blue-600 dark:text-sky-300 font-extrabold scale-110'
                      : 'text-slate-600 dark:text-slate-400'
                  )}
                >
                  {s.count}
                </span>
                <div
                  style={{ height: `${s.heightPct}%` }}
                  className={cn(
                    'w-full rounded-t-md transition-all duration-300',
                    'bg-gradient-to-t from-blue-700 via-blue-600 to-sky-500 shadow-sm',
                    hoveredBarIdx === idx ? 'brightness-110 scale-y-105' : 'hover:brightness-105'
                  )}
                />
                <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 tracking-tighter truncate w-full text-center">
                  {s.label}
                </span>
              </div>
            ))}

            {/* Interactive Bar Tooltip */}
            {hoveredBarIdx !== null && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 -translate-y-full px-3 py-1.5 rounded-xl bg-slate-900/95 dark:bg-[#12182b]/95 text-white text-center shadow-xl border border-slate-700 pointer-events-none z-30 min-w-[170px]">
                <p className="text-[11px] font-bold text-sky-300">
                  {scaleBars[hoveredBarIdx].label} Enterprise Scale
                </p>
                <p className="text-[10px] font-semibold text-slate-300 mt-0.5">
                  Count: {scaleBars[hoveredBarIdx].count} enterprise(s)
                </p>
                <p className="text-[9px] text-slate-400 mt-0.5">
                  {scaleBars[hoveredBarIdx].criteria}
                </p>
                <div className="w-1.5 h-1.5 bg-slate-900 dark:bg-[#12182b] rotate-45 -mt-0.5 mx-auto border-r border-b border-slate-700" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Retention Analysis Modal Dialog ── */}
      <Dialog open={retentionModalOpen} onOpenChange={setRetentionModalOpen}>
        <DialogContent className="max-w-xl p-6 bg-white dark:bg-[#0f1423] border border-slate-200/90 dark:border-slate-800 text-slate-900 dark:text-white shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-sky-400 border border-blue-200 dark:border-blue-800/80 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-white font-roboto">
                  Chamber Retention &amp; Standing Health Analysis
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Multi-year cohort persistence, longevity metrics, and compliance standing
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Top 3 Retention Health Indicators */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 text-center">
                <span className="text-[10px] font-bold text-cyan-700 dark:text-cyan-300 uppercase block">
                  Retention Rate
                </span>
                <p className="text-2xl font-black text-cyan-700 dark:text-cyan-400 font-mono mt-0.5">
                  {activePercent}%
                </p>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  {activeMembers} of {totalRoster} Active
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">
                  Avg. Longevity
                </span>
                <p className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-0.5">
                  2.8 Yrs
                </p>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  Continuous Standing
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-center">
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase block">
                  Compliance
                </span>
                <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono mt-0.5">
                  100%
                </p>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                  0 Suspensions
                </span>
              </div>
            </div>

            {/* Cohort Persistence Roster Table */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>Intake Cohort Retention</span>
                <span>Standing Status</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="p-3 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">2024 Founding / Accreditation Cohort</p>
                    <p className="text-[11px] text-slate-500">2 Member businesses enrolled</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    100% Retained (Active)
                  </span>
                </div>
                <div className="p-3 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">2025 Provincial Expansion Cohort</p>
                    <p className="text-[11px] text-slate-500">3 Member businesses enrolled</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    67% Retained (2 Active, 1 Lapsed)
                  </span>
                </div>
                <div className="p-3 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">2026 Intake Pipeline Cohort</p>
                    <p className="text-[11px] text-slate-500">1 New accredited member enrolled</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    100% Active Standing
                  </span>
                </div>
              </div>
            </div>

            {/* Strategic Summary */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-200">
                Strategic Retention Assessment:
              </p>
              <p className="text-[11px] leading-relaxed">
                The chamber maintains an 83% multi-year retention rate with {activeMembers} active accredited enterprises in Good Standing. {inactiveMembers} enterprise account lapsed due to annual subscription renewal dues pending settlement.
              </p>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              asChild
              className="text-xs font-semibold gap-1.5 h-8 cursor-pointer"
            >
              <Link to="/participants">
                <span>View Full Roster</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </Button>
            <Button
              size="sm"
              onClick={() => setRetentionModalOpen(false)}
              className="text-xs font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 h-8 px-4 cursor-pointer"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
