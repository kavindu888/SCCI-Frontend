import React, { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * DualToneDonutChart
 * Clean, executive SVG-based dual-tone donut chart with interactive hover tooltips.
 * Chamber Blue (#2563eb) for Male representation, Refined Rose (#e11d48) for Female representation.
 */
export default function DualToneDonutChart({
  title,
  subtitle,
  maleCount = 0,
  femaleCount = 0,
  total = 0,
  size = 180,
  strokeWidth = 22,
}) {
  const [hoveredGender, setHoveredGender] = useState(null); // 'male' | 'female' | null

  const effectiveTotal = total || maleCount + femaleCount;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const malePercent = effectiveTotal > 0 ? (maleCount / effectiveTotal) * 100 : 0;
  const femalePercent = effectiveTotal > 0 ? (femaleCount / effectiveTotal) * 100 : 0;

  const maleStrokeDash = (malePercent / 100) * circumference;
  const femaleStrokeDash = (femalePercent / 100) * circumference;
  const femaleStrokeOffset = -maleStrokeDash;

  return (
    <div className="flex flex-col items-center justify-between p-5 rounded-2xl bg-white dark:bg-[#0f1423] border border-slate-200/90 dark:border-slate-800 shadow-xs dark:shadow-xl transition-colors relative">
      {/* ── Interactive Floating Tooltip on Hover ── */}
      {hoveredGender && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-in fade-in duration-150">
          <div className="px-3 py-1.5 rounded-xl bg-slate-900/95 dark:bg-[#12182b]/95 text-white shadow-xl border border-slate-700 text-center min-w-[150px]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              {hoveredGender === 'male' ? 'Male Representation ♂' : 'Female Representation ♀'}
            </p>
            <p className="text-xs font-bold text-white mt-0.5">
              {hoveredGender === 'male'
                ? `${maleCount} Members (${malePercent.toFixed(1)}%)`
                : `${femaleCount} Members (${femalePercent.toFixed(1)}%)`}
            </p>
          </div>
          <div className="w-2 h-2 bg-slate-900 dark:bg-[#12182b] rotate-45 -mt-1 mx-auto border-r border-b border-slate-700" />
        </div>
      )}

      <div className="text-center mb-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 font-roboto">
          {title}
        </h4>
        {subtitle && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {subtitle}
          </p>
        )}
      </div>

      {/* SVG Donut */}
      <div
        className="relative flex items-center justify-center my-1 cursor-pointer"
        onMouseLeave={() => setHoveredGender(null)}
      >
        <svg width={size} height={size} className="transform -rotate-90 overflow-visible">
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800/80"
          />

          {/* Male Arc (Chamber Royal Blue) */}
          {malePercent > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#2563eb"
              strokeWidth={hoveredGender === 'male' ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={`${maleStrokeDash} ${circumference}`}
              strokeDashoffset="0"
              strokeLinecap="round"
              onMouseEnter={() => setHoveredGender('male')}
              className="transition-all duration-300 cursor-pointer"
            />
          )}

          {/* Female Arc (Chamber Muted Rose) */}
          {femalePercent > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#e11d48"
              strokeWidth={hoveredGender === 'female' ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={`${femaleStrokeDash} ${circumference}`}
              strokeDashoffset={femaleStrokeOffset}
              strokeLinecap="round"
              onMouseEnter={() => setHoveredGender('female')}
              className="transition-all duration-300 cursor-pointer"
            />
          )}
        </svg>

        {/* Center Total Display changing dynamically */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none p-1">
          {hoveredGender === 'male' ? (
            <>
              <span className="text-xl font-bold text-blue-600 dark:text-sky-400 font-roboto animate-in zoom-in-95 duration-150">
                {maleCount}
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase">
                ♂ ({malePercent.toFixed(1)}%)
              </span>
            </>
          ) : hoveredGender === 'female' ? (
            <>
              <span className="text-xl font-bold text-rose-600 dark:text-rose-400 font-roboto animate-in zoom-in-95 duration-150">
                {femaleCount}
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase">
                ♀ ({femalePercent.toFixed(1)}%)
              </span>
            </>
          ) : (
            <>
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight font-roboto">
                {effectiveTotal}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Enrolled
              </span>
            </>
          )}
        </div>
      </div>

      {/* Dual-Tone Legend matching circular open-ring aesthetic with hover triggers */}
      <div className="grid grid-cols-2 gap-3 w-full mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
        <div
          onMouseEnter={() => setHoveredGender('male')}
          onMouseLeave={() => setHoveredGender(null)}
          className={cn(
            'flex items-center gap-2.5 p-2 rounded-xl cursor-pointer transition-all duration-200',
            hoveredGender === 'male'
              ? 'bg-blue-50 dark:bg-blue-950/50'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
          )}
        >
          <span className="h-3 w-3 rounded-full border-2 border-blue-600 bg-transparent shrink-0 shadow-xs" />
          <div>
            <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-none">
              Male ♂
            </p>
            <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 font-roboto">
              {maleCount} ({malePercent.toFixed(1)}%)
            </p>
          </div>
        </div>

        <div
          onMouseEnter={() => setHoveredGender('female')}
          onMouseLeave={() => setHoveredGender(null)}
          className={cn(
            'flex items-center gap-2.5 p-2 rounded-xl cursor-pointer transition-all duration-200',
            hoveredGender === 'female'
              ? 'bg-rose-50 dark:bg-rose-950/50'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
          )}
        >
          <span className="h-3 w-3 rounded-full border-2 border-rose-600 bg-transparent shrink-0 shadow-xs" />
          <div>
            <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-none">
              Female ♀
            </p>
            <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 font-roboto">
              {femaleCount} ({femalePercent.toFixed(1)}%)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
