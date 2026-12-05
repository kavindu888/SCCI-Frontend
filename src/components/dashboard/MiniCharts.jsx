// P6-7: small SVG charts for the Dashboard. They draw only the numbers they are given (no sample data, no
// decorative curves). Colours are the ones the Dashboard already used.

const CHART_COLORS = ['#2563eb', '#0ea5e9', '#f59e0b', '#64748b', '#10b981', '#a855f7'];

/** Ring chart. segments: [{ label, count, color? }]. Shows the total in the middle. */
export function Donut({ segments, size = 140, stroke = 20, centerLabel = 'Total', testId }) {
  const total = segments.reduce((s, x) => s + (x.count || 0), 0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col sm:flex-row items-center gap-4" data-testid={testId}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${centerLabel}: ${total}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-slate-100 dark:stroke-slate-800" />
        {total > 0 &&
          segments.map((s, i) => {
            const len = ((s.count || 0) / total) * c;
            const el = (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color ?? CHART_COLORS[i % CHART_COLORS.length]}
                strokeWidth={stroke}
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
            offset += len;
            return el;
          })}
        <text x="50%" y="47%" textAnchor="middle" className="fill-slate-900 dark:fill-white text-xl font-extrabold">
          {total}
        </text>
        <text x="50%" y="62%" textAnchor="middle" className="fill-slate-500 text-[10px] font-semibold uppercase">
          {centerLabel}
        </text>
      </svg>
      <ul className="space-y-1.5 text-xs min-w-[150px]">
        {segments.map((s, i) => (
          <li key={s.label} className="flex items-center justify-between gap-3" data-testid="legend-item">
            <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color ?? CHART_COLORS[i % CHART_COLORS.length] }} />
              {s.label}
            </span>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums" data-testid="legend-count">
              {s.count}
              {total > 0 && <span className="ml-1 font-medium text-slate-400">({Math.round((s.count / total) * 1000) / 10}%)</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Vertical bars. bars: [{ label, count, hint? }]. */
export function Bars({ bars, height = 150, testId }) {
  const max = Math.max(1, ...bars.map((b) => b.count || 0));
  return (
    <div data-testid={testId} className="flex items-end gap-3" style={{ height: height + 40 }}>
      {bars.map((b, i) => (
        <div key={b.label} className="flex-1 flex flex-col items-center justify-end h-full" data-testid="bar">
          <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums" data-testid="bar-count">
            {b.count}
          </span>
          <div
            className="w-full max-w-[44px] rounded-t-lg mt-1"
            style={{ height: Math.max(2, ((b.count || 0) / max) * height), background: CHART_COLORS[i % CHART_COLORS.length] }}
          />
          <span className="mt-1.5 text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400 text-center leading-tight" data-testid="bar-label">
            {b.label}
          </span>
          {b.hint && <span className="text-[9px] text-slate-400 text-center leading-tight">{b.hint}</span>}
        </div>
      ))}
    </div>
  );
}

/** Two-series line chart (straight segments between real points). points: [{ label, a, b }]. */
export function TwoLines({ points, aLabel, bLabel, height = 170, testId }) {
  const width = 560;
  const pad = 28;
  const max = Math.max(1, ...points.flatMap((p) => [p.a, p.b]));
  const x = (i) => pad + (points.length <= 1 ? 0 : (i * (width - 2 * pad)) / (points.length - 1));
  const y = (v) => height - pad - (v / max) * (height - 2 * pad);
  const path = (key) => points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p[key])}`).join(' ');
  return (
    <div data-testid={testId}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label={`${aLabel} and ${bLabel} by month`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad} x2={width - pad} y1={y(max * f)} y2={y(max * f)} className="stroke-slate-100 dark:stroke-slate-800" />
            <text x={4} y={y(max * f) + 3} className="fill-slate-400 text-[9px]">
              {Math.round(max * f)}
            </text>
          </g>
        ))}
        <path d={path('a')} fill="none" stroke="#2563eb" strokeWidth="2.5" />
        <path d={path('b')} fill="none" stroke="#10b981" strokeWidth="2.5" />
        {points.map((p, i) => (
          <g key={p.label + i}>
            <circle cx={x(i)} cy={y(p.a)} r="3" fill="#2563eb">
              <title>{`${p.label}: ${p.a} ${aLabel}`}</title>
            </circle>
            <circle cx={x(i)} cy={y(p.b)} r="3" fill="#10b981">
              <title>{`${p.label}: ${p.b} ${bLabel}`}</title>
            </circle>
            <text x={x(i)} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[9px] font-semibold">
              {p.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded bg-blue-600" />
          {aLabel} ({points.reduce((s, p) => s + p.a, 0)})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded bg-emerald-500" />
          {bLabel} ({points.reduce((s, p) => s + p.b, 0)})
        </span>
      </div>
    </div>
  );
}
