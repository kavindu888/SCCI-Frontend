import { cn } from '@/lib/utils';

/** Multi-select as a row of toggle buttons. `value` is an array. */
export function MultiToggle({ label, options, value, onChange, testId }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o]);
  return (
    <div role="group" aria-label={label} data-testid={testId} className="space-y-1">
      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = value.includes(o);
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => toggle(o)}
              className={cn('rounded-full border px-2.5 py-1 text-[11px] font-bold', on
                ? 'border-[#2563EB] bg-[#2563EB]/15 text-[#1B3E9C] dark:text-sky-300'
                : 'border-[color:var(--glass-border)] text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800')}>
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const thClass = 'px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500';
export const tdClass = 'px-3 py-2 align-top text-xs text-slate-700 dark:text-slate-200';
export const linkClass = 'font-semibold text-[#1B3E9C] hover:underline dark:text-sky-400';
