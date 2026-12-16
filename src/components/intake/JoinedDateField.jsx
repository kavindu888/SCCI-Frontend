import { Label } from '@/components/ui/label';
import { todayDateOnly } from '@/lib/formatters';
import DatePicker from '@/components/common/DatePicker';

/** Existing-member mode, Step 1: the date the member joined (from the paper file). The single source for "Member since". */
export const joinedDateError = (value) => {
  if (!value) return 'Enter the member since date (the date joined, from the paper file).';
  if (value > todayDateOnly()) return 'Member since cannot be in the future.';
  if (value < '1900-01-01') return 'Enter a valid member since date.';
  return null;
};

export function JoinedDateField({ value, onChange, error }) {
  return (
    <div className="space-y-1.5 rounded-xl border border-blue-200/70 bg-blue-50/60 p-3 dark:border-blue-500/30 dark:bg-blue-500/10" data-testid="existing-joined-field">
      <Label htmlFor="existing-joined-date">Member since (date joined) *</Label>
      <DatePicker id="existing-joined-date" max={todayDateOnly()} value={value} onChange={(e) => onChange(e.target.value)} className="max-w-xs" />
      <p className="text-[11px] text-slate-600 dark:text-slate-400">From the paper file. It pre-fills "Member since" in Step 4, where you can still change it. Not in the future.</p>
      {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
    </div>
  );
}
