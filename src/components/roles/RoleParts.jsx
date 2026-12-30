import { useQuery } from '@tanstack/react-query';
import DatePicker from '@/components/common/DatePicker';
import { Field, inputClass } from '@/components/services/ServiceDialogs';
import { getRoleOptions } from '@/api/stage3.api';
import { APPROVED_BY } from '@/lib/stage3';

export const emptyRole = {
  position: '', committee: '', fromDate: '', toDate: '', approvedBy: '', approvedByOther: '', approverName: '', approverPosition: '',
  approvalDate: '', approvalRef: '', note: '',
};

export const roleFromRow = (r) => Object.fromEntries(Object.keys(emptyRole).map((k) => [k, r?.[k] ?? '']));

/** The body the API takes: empty text becomes null. */
export const roleBody = (v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'string' && x.trim() === '' ? null : x]));

export const useRoleOptions = () => useQuery({ queryKey: ['chamber-role-options'], queryFn: getRoleOptions, staleTime: 60_000 });

function DateBox({ label, value, onChange }) {
  return (
    <div className="space-y-1">
      <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">{label}</span>
      <DatePicker aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/** Role fields (all optional except one of position / committee). `value` is an emptyRole-shaped object. */
export function RoleFields({ value, onChange, idPrefix = 'role', fromRequired = false }) {
  const { data } = useRoleOptions();
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  const positions = (data?.positions ?? []).filter((o) => o.isActive);
  const committees = (data?.committees ?? []).filter((o) => o.isActive);
  return (
    <div className="space-y-3" data-testid="role-fields">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Position">
          <input aria-label="Position" className={inputClass} maxLength={150} list={`${idPrefix}-positions`} placeholder="Choose or type" value={value.position} onChange={set('position')} />
          <datalist id={`${idPrefix}-positions`}>{positions.map((o) => <option key={o.id} value={o.name} />)}</datalist>
        </Field>
        <Field label="Committee / body">
          <input aria-label="Committee / body" className={inputClass} maxLength={150} list={`${idPrefix}-committees`} placeholder="Choose or type" value={value.committee} onChange={set('committee')} />
          <datalist id={`${idPrefix}-committees`}>{committees.map((o) => <option key={o.id} value={o.name} />)}</datalist>
        </Field>
        <DateBox label={fromRequired ? 'From (required)' : 'From'} value={value.fromDate} onChange={(v) => onChange({ ...value, fromDate: v })} />
        <DateBox label="To (leave empty if still current)" value={value.toDate} onChange={(v) => onChange({ ...value, toDate: v })} />
      </div>
      <p className="text-[11px] text-slate-500">{fromRequired ? 'Enter a position or a committee, and the From date. Nothing else is mandatory.' : 'Enter a position or a committee. Dates are optional. Nothing else is mandatory.'}</p>
      <fieldset className="space-y-3 rounded-xl border border-[color:var(--glass-border)] p-3">
        <legend className="px-1 text-xs font-bold text-slate-700 dark:text-slate-200">Approval (optional)</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Appointed / approved by">
            <select aria-label="Appointed / approved by" className={inputClass} value={value.approvedBy} onChange={set('approvedBy')}>
              <option value="">Not recorded</option>
              {APPROVED_BY.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </Field>
          {value.approvedBy === 'Other' && (
            <Field label="Other (describe)">
              <input aria-label="Other approval" className={inputClass} maxLength={200} value={value.approvedByOther} onChange={set('approvedByOther')} />
            </Field>
          )}
          <Field label="Approver name">
            <input aria-label="Approver name" className={inputClass} maxLength={200} value={value.approverName} onChange={set('approverName')} />
          </Field>
          <Field label="Approver position">
            <input aria-label="Approver position" className={inputClass} maxLength={200} value={value.approverPosition} onChange={set('approverPosition')} />
          </Field>
          <DateBox label="Approval / meeting date" value={value.approvalDate} onChange={(v) => onChange({ ...value, approvalDate: v })} />
          <Field label="Meeting / reference no.">
            <input aria-label="Meeting / reference no." className={inputClass} maxLength={100} value={value.approvalRef} onChange={set('approvalRef')} />
          </Field>
        </div>
      </fieldset>
      <Field label="Note">
        <textarea aria-label="Role note" className={`${inputClass} h-auto py-2`} rows={2} maxLength={2000} value={value.note} onChange={set('note')} />
      </Field>
    </div>
  );
}
