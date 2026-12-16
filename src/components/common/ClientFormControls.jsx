import { LengthCounter } from '@/components/common/FormFields';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const NONE = '__none__';

// P4c-2 / P4c-3: small controls of the client registration form.

const inputClass =
  'w-full rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none';

/** A labelled group of checkboxes; value is an array of option values. */
export function CheckboxGroup({ label, options, value = [], onChange, testId }) {
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <fieldset data-testid={testId} className="space-y-1.5">
      <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {options.map((o) => (
          <label key={o.value} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={value.includes(o.value)} onChange={() => toggle(o.value)} className="h-3.5 w-3.5 accent-blue-600" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A labelled select bound to a value (not to react-hook-form). Same dropdown as SelectField. */
export function PlainSelect({ label, value, onChange, options, placeholder = 'Select...' }) {
  const items = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  return (
    <div className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
      <span>{label}</span>
      {/* Radix has no empty-string items, so clearing the answer goes through a sentinel. */}
      <Select value={value || ''} onValueChange={(v) => onChange(v === NONE ? '' : v)}>
        <SelectTrigger aria-label={label} className="mt-1 font-normal">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {value && <SelectItem value={NONE}>{placeholder}</SelectItem>}
          {items.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** A plain labelled text input bound to a value. */
export function PlainInput({ label, value, onChange, type = 'text', placeholder, required, maxLength }) {
  return (
    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
      {label}
      {required && <span className="text-red-500"> *</span>}
      <input type={type} value={value ?? ''} placeholder={placeholder} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} className={`mt-1 ${inputClass} py-2 text-sm`} />
      {maxLength ? <LengthCounter id={`plain-${String(label).replace(/\W+/g, '-').toLowerCase()}-count`} value={value} max={maxLength} /> : null}
    </label>
  );
}

/**
 * An editable table of people. columns: [{ key, label, type?, placeholder? }].
 * rows: array of objects; onChange gets the new array.
 */
export function PeopleTable({ title, columns, rows, onChange, addLabel, testId, footer }) {
  const set = (i, key, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [key]: v } : r)));
  return (
    <div data-testid={testId} className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide">{title}</span>
        <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onChange([...rows, {}])}>
          <Plus className="h-3 w-3" /> {addLabel}
        </Button>
      </div>
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className="px-2 py-1.5 text-left font-semibold">{c.label}</th>
                ))}
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t border-slate-200 dark:border-slate-800">
                  {columns.map((c) => (
                    <td key={c.key} className="px-1.5 py-1">
                      <input
                        aria-label={`${c.label} ${i + 1}`}
                        type={c.type ?? 'text'}
                        min={c.type === 'number' ? 0 : undefined}
                        max={c.type === 'number' ? 100 : undefined}
                        step={c.type === 'number' ? '0.01' : undefined}
                        placeholder={c.placeholder}
                        value={row[c.key] ?? ''}
                        onChange={(e) => set(i, c.key, e.target.value)}
                        className={inputClass}
                      />
                    </td>
                  ))}
                  <td className="px-1 text-center">
                    <button
                      type="button"
                      aria-label={`Remove row ${i + 1}`}
                      onClick={() => onChange(rows.filter((_, j) => j !== i))}
                      className="p-1 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {footer}
    </div>
  );
}
