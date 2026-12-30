import { useState } from 'react';

const selectClass = 'h-8 rounded-lg border border-[color:var(--glass-border)] bg-transparent px-2 text-xs font-medium text-slate-700 dark:text-slate-200';

/**
 * Filter state for a dashboard list that is already in memory: a search text plus named dropdowns.
 * `fields` is { key: { label, get(row) } }; options are built from the rows, so a choice always matches something.
 * `searchOf(row)` returns the text the search looks at.
 */
export function useListFilters(rows, fields, searchOf) {
  const empty = { search: '', ...Object.fromEntries(Object.keys(fields).map((k) => [k, ''])) };
  const [values, setValues] = useState(empty);
  const q = values.search.trim().toLowerCase();
  const filtered = rows.filter((r) =>
    (!q || searchOf(r).toLowerCase().includes(q))
    && Object.entries(fields).every(([k, f]) => !values[k] || f.get(r) === values[k]));
  const selects = Object.entries(fields).map(([k, f]) => ({
    key: k,
    label: f.label,
    value: values[k],
    options: [...new Set(rows.map(f.get).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b))),
  }));
  const active = Object.values(values).some(Boolean);
  return {
    rows: filtered,
    active,
    bar: { values, selects, active, onChange: (patch) => setValues({ ...values, ...patch }), onClear: () => setValues(empty) },
  };
}

export default function ListFilterBar({ bar, testId, placeholder = 'Search name or number', onChange: afterChange }) {
  const change = (patch) => { bar.onChange(patch); afterChange?.(); };
  return (
    <div data-testid={testId} className="mb-3 flex flex-wrap items-center gap-2">
      <input aria-label="Search" placeholder={placeholder} value={bar.values.search} onChange={(e) => change({ search: e.target.value })}
        className="h-8 w-full min-w-[10rem] flex-1 rounded-lg border border-[color:var(--glass-border)] bg-transparent px-2.5 text-xs placeholder:text-slate-400 sm:w-auto" />
      {bar.selects.map((s) => (
        <select key={s.key} aria-label={s.label} className={selectClass} value={s.value} onChange={(e) => change({ [s.key]: e.target.value })}>
          <option value="">All {s.label.toLowerCase()}</option>
          {s.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ))}
      {bar.active && (
        <button type="button" onClick={() => { bar.onClear(); afterChange?.(); }}
          className="h-8 rounded-lg px-2 text-xs font-bold text-[#1B3E9C] hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800">
          Clear
        </button>
      )}
    </div>
  );
}
