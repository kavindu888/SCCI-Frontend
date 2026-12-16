import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';

// P6-7: small SVG charts for the Dashboard. They draw only the numbers they are given (no sample data, no
// decorative curves). P7a-4: brand colours, hover tooltip, dashed crosshair, click to filter (a click on a
// segment, bar, point or legend entry isolates it in the chart; a second click clears the filter).

export const CHART_COLORS = ['#2563EB', '#1BA3C6', '#2F9E44', '#D9A021', '#64748B', '#C2362F'];

const pct = (n, total) => (total > 0 ? Math.round((n / total) * 1000) / 10 : 0);

function Tooltip({ tip }) {
  if (!tip) return null;
  return (
    <div
      role="tooltip"
      data-testid="chart-tooltip"
      className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full rounded-lg glass-strong px-2.5 py-1.5 text-[11px] shadow-lg whitespace-nowrap"
      style={{ left: tip.x, top: tip.y - 8 }}
    >
      {tip.title && <p className="font-bold text-slate-900 dark:text-white">{tip.title}</p>}
      {tip.lines.map((l) => (
        <p key={l.label} className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          {l.color && <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />}
          <span>{l.label}:</span>
          <span className="font-bold tabular-nums text-slate-900 dark:text-white">{l.value}</span>
        </p>
      ))}
    </div>
  );
}

function FilterNote({ label, onClear }) {
  if (!label) return null;
  return (
    <button
      type="button"
      onClick={onClear}
      data-testid="chart-filter"
      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB] dark:text-[#7aa7ff] hover:bg-[#2563EB]/20 cursor-pointer"
    >
      Filtered: {label} <span aria-hidden>×</span>
    </button>
  );
}

/** Position of the pointer inside the wrapper, in CSS pixels. */
function pointerIn(e, wrap) {
  const r = wrap.current.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
}

/** Ring chart. segments: [{ label, count, color? }]. Shows the total (or the filtered segment) in the middle. */
export function Donut({ segments, size = 150, stroke = 22, centerLabel = 'Total', testId }) {
  const wrap = useRef(null);
  const [tip, setTip] = useState(null);
  const [hover, setHover] = useState(null);
  const [selected, setSelected] = useState(null);
  const total = segments.reduce((s, x) => s + (x.count || 0), 0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const colorOf = (s, i) => s.color ?? CHART_COLORS[i % CHART_COLORS.length];
  const sel = segments.find((s) => s.label === selected);
  const toggle = (label) => setSelected((cur) => (cur === label ? null : label));
  let offset = 0;

  return (
    <div className="relative flex flex-col sm:flex-row items-center gap-5" data-testid={testId} ref={wrap}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${centerLabel}: ${total}`}
        onMouseLeave={() => {
          setTip(null);
          setHover(null);
        }}
      >
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-slate-200/70 dark:stroke-white/[0.07]" />
        {total > 0 &&
          segments.map((s, i) => {
            const len = ((s.count || 0) / total) * c;
            const dim = (selected && selected !== s.label) || (hover && hover !== s.label && !selected);
            const el = (
              <circle
                key={s.label}
                data-testid="donut-segment"
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={colorOf(s, i)}
                strokeWidth={hover === s.label || selected === s.label ? stroke + 4 : stroke}
                strokeDasharray={`${Math.max(0, len - 1.5)} ${c - Math.max(0, len - 1.5)}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                opacity={dim ? 0.28 : 1}
                className="cursor-pointer transition-all duration-200"
                onMouseMove={(e) => {
                  const p = pointerIn(e, wrap);
                  setHover(s.label);
                  setTip({ x: p.x, y: p.y, title: s.label, lines: [{ label: 'Count', value: `${s.count} (${pct(s.count, total)}%)`, color: colorOf(s, i) }] });
                }}
                onClick={() => toggle(s.label)}
              />
            );
            offset += len;
            return el;
          })}
        <text x="50%" y="48%" textAnchor="middle" className="fill-slate-900 dark:fill-white text-[22px] font-extrabold" style={{ fontFamily: 'var(--font-heading)' }}>
          {sel ? sel.count : total}
        </text>
        <text x="50%" y="62%" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-semibold uppercase tracking-wider">
          {sel ? sel.label : centerLabel}
        </text>
      </svg>
      <div className="min-w-[160px]">
        <ul className="space-y-1 text-xs">
          {segments.map((s, i) => (
            <li key={s.label} data-testid="legend-item">
              <button
                type="button"
                onClick={() => toggle(s.label)}
                aria-pressed={selected === s.label}
                className={cn(
                  'flex w-full items-center justify-between gap-3 rounded-md px-1.5 py-0.5 text-left cursor-pointer hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.05]',
                  selected && selected !== s.label && 'opacity-45'
                )}
              >
                <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf(s, i) }} />
                  {s.label}
                </span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums" data-testid="legend-count">
                  {s.count}
                  {total > 0 && <span className="ml-1 font-medium text-slate-400">({pct(s.count, total)}%)</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <FilterNote label={selected} onClear={() => setSelected(null)} />
      </div>
      <Tooltip tip={tip} />
    </div>
  );
}

/** Vertical bars. bars: [{ label, count, hint? }]. */
export function Bars({ bars, height = 150, testId }) {
  const wrap = useRef(null);
  const [tip, setTip] = useState(null);
  const [hover, setHover] = useState(null);
  const [selected, setSelected] = useState(null);
  const max = Math.max(1, ...bars.map((b) => b.count || 0));
  const total = bars.reduce((s, b) => s + (b.count || 0), 0);
  const focus = hover ?? selected;
  const focusBar = bars.find((b) => b.label === focus);
  const crossY = focusBar ? height - Math.max(2, ((focusBar.count || 0) / max) * height) : null;

  return (
    <div ref={wrap} className="relative" onMouseLeave={() => { setTip(null); setHover(null); }}>
      <div data-testid={testId} className="relative flex items-end gap-3" style={{ height: height + 40 }}>
        {crossY !== null && (
          <div
            data-testid="chart-crosshair"
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-400/70 dark:border-slate-500/70"
            style={{ top: crossY + 18 }}
          />
        )}
        {bars.map((b, i) => {
          const color = CHART_COLORS[i % CHART_COLORS.length];
          const dim = selected && selected !== b.label;
          return (
            <button
              type="button"
              key={b.label}
              className="flex-1 flex flex-col items-center justify-end h-full cursor-pointer group"
              data-testid="bar"
              aria-pressed={selected === b.label}
              onClick={() => setSelected((cur) => (cur === b.label ? null : b.label))}
              onMouseMove={(e) => {
                const p = pointerIn(e, wrap);
                setHover(b.label);
                setTip({ x: p.x, y: p.y, title: b.label, lines: [{ label: 'Count', value: `${b.count} (${pct(b.count, total)}%)`, color }] });
              }}
            >
              <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums" data-testid="bar-count">
                {b.count}
              </span>
              <div
                className="w-full max-w-[44px] rounded-t-lg mt-1 transition-all duration-200"
                style={{
                  height: Math.max(2, ((b.count || 0) / max) * height),
                  background: `linear-gradient(180deg, ${color}, ${color}B3)`,
                  opacity: dim ? 0.3 : 1,
                  boxShadow: hover === b.label ? `0 6px 16px -6px ${color}` : 'none',
                }}
              />
              <span className="mt-1.5 text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 text-center leading-tight" data-testid="bar-label">
                {b.label}
              </span>
              {b.hint && <span className="text-[9px] text-slate-400 text-center leading-tight">{b.hint}</span>}
            </button>
          );
        })}
      </div>
      <FilterNote label={selected} onClear={() => setSelected(null)} />
      <Tooltip tip={tip} />
    </div>
  );
}

/** Smooth path through points (Catmull-Rom as cubic Béziers); it passes through every real point. */
function smoothPath(pts) {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/**
 * Line / area chart with any number of series over the same x labels.
 * labels: string[]; series: [{ key, label, color, values: number[] }]. variant 'line' | 'wave' (filled area).
 */
export function SeriesChart({ labels, series, height = 180, variant = 'line', testId, ariaLabel }) {
  const width = 560;
  const pad = { l: 30, r: 14, t: 14, b: 26 };
  const wrap = useRef(null);
  const [idx, setIdx] = useState(null);
  const [tip, setTip] = useState(null);
  const [only, setOnly] = useState(null);
  const shown = only ? series.filter((s) => s.key === only) : series;
  const max = Math.max(1, ...shown.flatMap((s) => s.values));
  const n = labels.length;
  const x = (i) => pad.l + (n <= 1 ? (width - pad.l - pad.r) / 2 : (i * (width - pad.l - pad.r)) / (n - 1));
  const y = (v) => height - pad.b - (v / max) * (height - pad.t - pad.b);
  const paths = shown.map((s) => ({ ...s, pts: s.values.map((v, i) => [x(i), y(v)]) }));

  const onMove = (e) => {
    const p = pointerIn(e, wrap);
    const vx = (p.x / p.w) * width;
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(x(i) - vx) < Math.abs(x(best) - vx)) best = i;
    setIdx(best);
    setTip({
      x: (x(best) / width) * p.w,
      y: (Math.min(...shown.map((s) => y(s.values[best] ?? 0))) / height) * p.h,
      title: labels[best],
      lines: shown.map((s) => ({ label: s.label, value: s.values[best] ?? 0, color: s.color })),
    });
  };

  return (
    <div data-testid={testId} className="relative" ref={wrap}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto cursor-crosshair"
        role="img"
        aria-label={ariaLabel}
        onMouseMove={n > 0 ? onMove : undefined}
        onMouseLeave={() => {
          setIdx(null);
          setTip(null);
        }}
      >
        <defs>
          {shown.map((s) => (
            <linearGradient key={s.key} id={`fill-${testId ?? 'c'}-${s.key}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={variant === 'wave' ? 0.38 : 0.18} />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={width - pad.r} y1={y(max * f)} y2={y(max * f)} className="stroke-slate-200 dark:stroke-white/[0.07]" />
            <text x={4} y={y(max * f) + 3} className="fill-slate-400 text-[9px]">
              {Math.round(max * f)}
            </text>
          </g>
        ))}
        {paths.map((s) => {
          const line = smoothPath(s.pts);
          const area = s.pts.length
            ? `${line} L ${s.pts[s.pts.length - 1][0]} ${height - pad.b} L ${s.pts[0][0]} ${height - pad.b} Z`
            : '';
          return (
            <g key={s.key}>
              <path d={area} fill={`url(#fill-${testId ?? 'c'}-${s.key})`} />
              <path d={line} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" />
            </g>
          );
        })}
        {idx !== null && (
          <line
            data-testid="chart-crosshair"
            x1={x(idx)}
            x2={x(idx)}
            y1={pad.t}
            y2={height - pad.b}
            strokeDasharray="4 4"
            className="stroke-slate-400 dark:stroke-slate-500"
          />
        )}
        {paths.map((s) =>
          s.pts.map(([px, py], i) => (
            <circle
              key={`${s.key}-${i}`}
              cx={px}
              cy={py}
              r={idx === i ? 5 : 3}
              fill={idx === i ? s.color : 'var(--app-bg)'}
              stroke={s.color}
              strokeWidth="2"
            >
              <title>{`${labels[i]}: ${s.values[i]} ${s.label}`}</title>
            </circle>
          ))
        )}
        {labels.map((l, i) => (
          <text key={l + i} x={x(i)} y={height - 8} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-semibold">
            {l}
          </text>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
        {series.map((s) => (
          <button
            type="button"
            key={s.key}
            data-testid="series-toggle"
            aria-pressed={only === s.key}
            onClick={() => setOnly((cur) => (cur === s.key ? null : s.key))}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-2.5 py-0.5 cursor-pointer text-slate-600 dark:text-slate-300 hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06]',
              only && only !== s.key && 'opacity-40'
            )}
          >
            <span className="h-2 w-4 rounded" style={{ background: s.color }} />
            {s.label} ({s.values.reduce((t, v) => t + v, 0)})
          </button>
        ))}
      </div>
      <FilterNote label={only ? series.find((s) => s.key === only)?.label : null} onClear={() => setOnly(null)} />
      <Tooltip tip={tip} />
    </div>
  );
}

/** Two-series line chart. points: [{ label, a, b }]. */
export function TwoLines({ points, aLabel, bLabel, height = 180, testId }) {
  return (
    <SeriesChart
      testId={testId}
      height={height}
      labels={points.map((p) => p.label)}
      ariaLabel={`${aLabel} and ${bLabel} by month`}
      series={[
        { key: 'a', label: aLabel, color: '#2563EB', values: points.map((p) => p.a) },
        { key: 'b', label: bLabel, color: '#2F9E44', values: points.map((p) => p.b) },
      ]}
    />
  );
}

/** Retention wave: one filled smooth area over named buckets. buckets: [{ label, count }]. */
export function Wave({ buckets, height = 170, testId, color = '#1BA3C6', seriesLabel = 'Members' }) {
  return (
    <SeriesChart
      testId={testId}
      height={height}
      variant="wave"
      labels={buckets.map((b) => b.label)}
      ariaLabel={`${seriesLabel} by status`}
      series={[{ key: 'members', label: seriesLabel, color, values: buckets.map((b) => b.count || 0) }]}
    />
  );
}
