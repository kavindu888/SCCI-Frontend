// Release 1.1: the nominee of an individual. One section for New registration, Existing member entry and Edit Profile,
// plus the free-text fields kept on a member record.
import { NOMINEE_FIELDS } from '@/lib/nominee';

const control = 'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white';
const caption = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1';

export function NomineeFields({ value, onChange, required = false, idPrefix = 'nominee', hint }) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800" data-testid="nominee-section">
      <legend className="px-1 text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Nominee details</legend>
      {hint && <p className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {NOMINEE_FIELDS.map((f) => (
          <div key={f.key} className={f.wide ? 'sm:col-span-2' : undefined}>
            <label htmlFor={`${idPrefix}-${f.key}`} className={caption}>
              {f.label} {f.required ? required && <span className="text-rose-500">*</span> : <span className="font-normal text-slate-500">(optional)</span>}
            </label>
            <input id={`${idPrefix}-${f.key}`} type="text" className={control} maxLength={f.max}
              value={value[f.key] ?? ''} onChange={(e) => onChange({ ...value, [f.key]: e.target.value })} />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export function RecordNoteFields({ value, onChange, idPrefix = 'record' }) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800" data-testid="record-notes-section">
      <legend className="px-1 text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Additional information</legend>
      <div>
        <label htmlFor={`${idPrefix}-additionalDetails`} className={caption}>Additional details <span className="font-normal text-slate-500">(optional)</span></label>
        <textarea id={`${idPrefix}-additionalDetails`} className={control} rows={4} maxLength={10000}
          value={value.additionalDetails ?? ''} onChange={(e) => onChange({ ...value, additionalDetails: e.target.value })} />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-numberHistory`} className={caption}>Membership number history (record only) <span className="font-normal text-slate-500">(optional)</span></label>
        <input id={`${idPrefix}-numberHistory`} type="text" className={control} maxLength={1000} placeholder="e.g. Number previously held by X until 2015"
          value={value.numberHistory ?? ''} onChange={(e) => onChange({ ...value, numberHistory: e.target.value })} />
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">A note only. It does not change how member numbers are given, and numbers are never reused.</p>
      </div>
    </fieldset>
  );
}

/** Nominee and member notes as shown on the details page, exactly as entered. */
export function RecordDetailsCard({ participant }) {
  const ind = participant.individualProfile;
  const member = participant.member;
  const rows = [
    ...(ind ? NOMINEE_FIELDS.map((f) => [f.key === 'nomineeName' ? 'Nominee' : `Nominee ${f.label.toLowerCase().replace('nic', 'NIC')}`, ind[f.key]]) : []),
    ...(member ? [['Additional details', member.additionalDetails], ['Membership number history (record only)', member.numberHistory]] : []),
  ].filter(([, v]) => v);
  if (!rows.length) return null;
  return (
    <section data-testid="record-details-card" aria-label="Nominee and additional details" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ind ? 'Nominee and additional details' : 'Additional details'}</h3>
      <dl className="grid gap-3 text-xs sm:grid-cols-2">
        {rows.map(([label, v]) => (
          <div key={label} className={label === 'Additional details' ? 'sm:col-span-2' : undefined}>
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="mt-0.5 whitespace-pre-wrap break-words font-medium text-slate-900 dark:text-white">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
