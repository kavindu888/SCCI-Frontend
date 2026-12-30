// The proposer of an existing (paper-file) member: pick an active member, or enter a non-member by hand with a justification.
// Controlled and never blocking: nothing here stops a save. A missing proposer shows as a warning (checklist, Missing details).
import { useState } from 'react';
import { Search, UserCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useParticipantList } from '@/hooks/useParticipants';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';

const control = 'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white';
const caption = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1';

/** What the API takes as `proposer` (null when nothing is chosen). */
export const emptyProposer = null;

export const hasProposer = (p) => Boolean(p && (p.isNonMemberProposer
  ? (p.nonMemberJustification || p.nonMemberProposerDetails)
  : (p.proposerName || p.proposerMembershipNo)));

/** The proposer as the API returns it on a member record. */
export const proposerOf = (member) => (member && (member.proposerName || member.proposerMembershipNo || member.isNonMemberProposer
  ? {
    proposerName: member.proposerName ?? '', proposerMembershipNo: member.proposerMembershipNo ?? '', isNonMemberProposer: Boolean(member.isNonMemberProposer),
    nonMemberProposerDetails: member.nonMemberProposerDetails ?? '', nonMemberJustification: member.nonMemberJustification ?? '',
  }
  : null));

export const describeProposer = (p) => {
  if (!hasProposer(p)) return '—';
  const who = [p.proposerName, p.proposerMembershipNo].filter(Boolean).join(' · ');
  return p.isNonMemberProposer ? `Non-member: ${who}${p.nonMemberJustification ? `. Reason: ${p.nonMemberJustification}` : ''}` : who;
};

export default function MemberProposerFields({ value, onChange, idPrefix = 'proposer' }) {
  const [mode, setMode] = useState(value?.isNonMemberProposer ? 'nonMember' : 'search');
  const [term, setTerm] = useState('');
  const [changing, setChanging] = useState(false);
  const [manual, setManual] = useState({ name: '', nic: '', phone: '', designation: '', justification: '' });
  const search = useDebounce(term.trim(), 300);
  const { data } = useParticipantList({ page: 1, pageSize: 8, search: search || undefined }, { enabled: mode === 'search' && (changing || !hasProposer(value)) });
  const candidates = (data?.items ?? (Array.isArray(data) ? data : [])).filter((p) => p.member?.membershipNo).slice(0, 8);

  const pick = (p) => {
    onChange({ proposerName: p.displayName, proposerMembershipNo: p.member?.membershipNo ?? p.identifier, isNonMemberProposer: false });
    setChanging(false);
    setTerm('');
  };
  const saveManual = (next) => {
    setManual(next);
    onChange({
      proposerName: next.designation ? `${next.name.trim()} (${next.designation.trim()})` : next.name.trim(),
      proposerMembershipNo: null,
      isNonMemberProposer: true,
      nonMemberProposerDetails: JSON.stringify({ fullName: next.name.trim(), nicPassport: next.nic.trim(), contactNumber: next.phone.trim(), designation: next.designation.trim() }),
      nonMemberJustification: next.justification.trim(),
    });
  };
  const setField = (key) => (e) => saveManual({ ...manual, [key]: e.target.value });
  const missingReason = mode === 'nonMember' && manual.name.trim() && !manual.justification.trim();

  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800" data-testid="member-proposer-section">
      <legend className="px-1 text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Proposer</legend>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        The chamber member who introduced this person, or a non-member with a special reason. You can save without it; it then shows as a warning until it is added.
      </p>

      {hasProposer(value) && !changing ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-3 dark:border-blue-900 dark:bg-blue-950/40" data-testid="member-proposer-chosen">
          <div className="flex items-center gap-2 text-xs">
            <UserCheck className="h-4 w-4 text-blue-600" />
            <span className="font-semibold text-slate-900 dark:text-white">{describeProposer(value)}</span>
          </div>
          <div className="flex gap-1">
            <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setChanging(true)}>Change</Button>
            <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-rose-500" title="Remove the proposer" onClick={() => { onChange(null); setChanging(false); }}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div role="tablist" className="inline-flex rounded-lg border border-slate-200 p-0.5 text-xs dark:border-slate-700">
            {[['search', 'Search active members'], ['nonMember', 'Non-member special case']].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={mode === key} onClick={() => setMode(key)}
                className={cn('rounded-md px-3 py-1.5 font-semibold', mode === key ? 'bg-[#2563EB] text-white' : 'text-slate-600 dark:text-slate-300')}>
                {label}
              </button>
            ))}
          </div>

          {mode === 'search' ? (
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input id={`${idPrefix}-search`} type="text" className={cn(control, 'pl-9')} placeholder="Search an active member by name, NIC or member number..."
                  value={term} onChange={(e) => setTerm(e.target.value)} />
              </div>
              <div className="max-h-44 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {candidates.length ? candidates.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 p-2.5">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">{p.displayName}</p>
                      <p className="text-[11px] text-slate-500">{p.member?.membershipNo} · {p.identifier}</p>
                    </div>
                    <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => pick(p)}>Select</Button>
                  </div>
                )) : <p className="p-3 text-center text-xs text-slate-400">{search ? 'No matching member found.' : 'Type to search the members.'}</p>}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2" data-testid="member-proposer-manual">
              {[['name', 'Full name'], ['nic', 'NIC / passport'], ['phone', 'Contact number'], ['designation', 'Designation']].map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={`${idPrefix}-${key}`} className={caption}>{label}</label>
                  <input id={`${idPrefix}-${key}`} type="text" className={control} maxLength={key === 'name' ? 150 : 100} value={manual[key]} onChange={setField(key)} />
                </div>
              ))}
              <div className="sm:col-span-2">
                <label htmlFor={`${idPrefix}-justification`} className={caption}>Special reason / justification <span className="text-rose-500">*</span></label>
                <textarea id={`${idPrefix}-justification`} rows={2} maxLength={1000} className={control} value={manual.justification} onChange={setField('justification')} />
                {missingReason && <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">A reason is needed for a non-member proposer. You can still save; it will show as a warning.</p>}
              </div>
            </div>
          )}
        </div>
      )}
    </fieldset>
  );
}
