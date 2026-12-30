import { BlacklistCheck } from '@/components/ratings/Blacklist';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, CheckCircle2, FileArchive, Info, User, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Section } from '@/components/applications/DecisionSections';
import MemberSheetCard, { MemberSheetReview } from '@/components/intake/MemberSheetCard';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useSaveExistingMember } from '@/hooks/useParticipants';
import { CATEGORY_LABELS, categoryOptionsFor } from '@/lib/enums';
import { formatDate, todayDateOnly } from '@/lib/formatters';
import DatePicker from '@/components/common/DatePicker';
import { RecordNoteFields } from '@/components/participants/NomineeFields';
import MemberProposerFields, { describeProposer } from '@/components/intake/MemberProposerFields';
import ParticipantDocumentsTab from '@/components/participants/ParticipantDocumentsTab';
import { RoleFields, emptyRole, roleBody } from '@/components/roles/RoleParts';
import { Plus, Trash2 } from 'lucide-react';

// P6b-1: steps 4 and 5 of New Intake in "Existing member" mode. A member from a paper file is saved directly as a
// member: no Committee, no Board, no fee invoice. The member number SCCI-M-YYYY-NNNN (year = member since) is
// generated at save; the paper number is kept only as "Old number".

export const EMPTY_EXISTING = { memberSince: '', category: '', validUntil: '', oldMembershipNo: '', paperFileReference: '', proposer: null, additionalDetails: '', numberHistory: '', chamberRoles: [] };

/** Null when the details can be saved, else the message. */
export function existingDetailsError(d, participant) {
  if (!d.memberSince) return 'Enter the member since date.';
  if (d.memberSince > todayDateOnly()) return 'Member since cannot be in the future.';
  if (!d.category) return 'Choose the membership category.';
  // Valid until may stay empty when the old file does not show it: the member is saved as "Unknown / To verify".
  if (d.validUntil && d.validUntil < d.memberSince) return 'Valid until cannot be before member since.';
  if ((d.chamberRoles ?? []).some((r) => !r.fromDate && Object.values(r).some(Boolean))) return 'Enter the From date of every Chamber role.';
  // The nominee (Step 1) and the proposer (this step) are optional: a missing one is a warning, never a block.
  return null;
}

const field = (id, label, input, hint) => (
  <div className="space-y-1.5">
    <Label htmlFor={id}>{label}</Label>
    {input}
    {hint && <p className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>}
  </div>
);

// Release 1.1 Stage 3: optional Chamber roles of the person (a NEW registration has no such section).
function ExistingRoles({ value, onChange }) {
  const update = (i, role) => onChange(value.map((r, at) => (at === i ? role : r)));
  return (
    <section className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800" data-testid="existing-roles" aria-label="Chamber roles (optional)">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Chamber roles (optional)</h4>
        <Button type="button" size="sm" variant="outline" className="gap-1.5" data-testid="existing-role-add" onClick={() => onChange([...value, { ...emptyRole }])}>
          <Plus className="h-3.5 w-3.5" /> Add a role
        </Button>
      </div>
      {!value.length && <p className="text-[11px] text-slate-500">Positions this person holds or held in the chamber. Each role needs its From date.</p>}
      {value.map((role, i) => (
        <div key={i} data-testid="existing-role" className="space-y-2 rounded-xl border border-[color:var(--glass-border)] p-3">
          <RoleFields value={role} onChange={(r) => update(i, r)} idPrefix={`existing-role-${i}`} fromRequired />
          <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => onChange(value.filter((_, at) => at !== i))}>
            <Trash2 className="h-3.5 w-3.5" /> Remove this role
          </Button>
        </div>
      ))}
    </section>
  );
}

// Step 4: only the membership details from the paper file.
export function StepExistingMembership({ participant, value, onChange, onNext, onBack }) {
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  const options = categoryOptionsFor(participant?.type);

  const next = () => {
    const problem = existingDetailsError(value, participant);
    setError(problem ?? '');
    if (!problem) onNext();
  };

  return (
    <Section
      title="Step 4: Membership from the paper file"
      description="Enter the membership as recorded in the paper file. Past dates are allowed. No Committee, Board or fee bill."
    >
      <div className="space-y-5" data-testid="existing-membership-step">
        <BlacklistCheck participantId={participant?.id} onCancel={onBack} />
        <div className="grid gap-4 sm:grid-cols-2">
          {field('existing-since', 'Member since (required)',
            <DatePicker id="existing-since" max={todayDateOnly()} value={value.memberSince} onChange={set('memberSince')} />,
            'Filled in from Step 1 (the date joined). You can change it here. Not in the future.')}
          {field('existing-category', 'Membership category (required)',
            <select
              id="existing-category"
              value={value.category}
              onChange={set('category')}
              className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">Select...</option>
              {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>)}
          {field('existing-valid', 'Valid until (optional)',
            <DatePicker id="existing-valid" value={value.validUntil} onChange={set('validUntil')} />,
            'Decides Active, Grace or Arrears. A past date is allowed. Leave it empty if the old file does not show it: the member is saved as "Unknown / To verify".')}
          {field('existing-old-no', 'Old paper member number (optional)',
            <Input id="existing-old-no" autoCase={false} value={value.oldMembershipNo} onChange={set('oldMembershipNo')} placeholder="e.g. 1234/R" />,
            'Kept as "Old number". The system gives a new SCCI-M number.')}
          {field('existing-paper', 'Paper file reference (optional)',
            <Input id="existing-paper" autoCase={false} value={value.paperFileReference} onChange={set('paperFileReference')} placeholder="e.g. Cabinet 3 / File 12" />)}
        </div>
        <MemberProposerFields idPrefix="existing-proposer" value={value.proposer} onChange={(proposer) => onChange({ ...value, proposer })} />
        <RecordNoteFields idPrefix="existing" value={value} onChange={onChange} />
        <ExistingRoles value={value.chamberRoles ?? []} onChange={(chamberRoles) => onChange({ ...value, chamberRoles })} />
        <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-800" data-testid="existing-documents" onToggle={(e) => setDocumentsOpen(e.currentTarget.open)}>
          <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Documents (optional): photo, NIC copy, BR certificate, up to 3 others</summary>
          <div className="pt-3">
            {documentsOpen && <ParticipantDocumentsTab participant={{ ...participant, entryMode: 'Historical' }} />}
          </div>
        </details>
        {/* Association and Corporate only (renders nothing for an individual) */}
        <MemberSheetCard participant={participant} />
        {error && <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>}
        <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800/60">
          <Button type="button" variant="outline" onClick={onBack} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Button type="button" onClick={next} className="gap-2">
            Continue to Save <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Section>
  );
}

function Information({ checks }) {
  if (!checks?.length) return null;
  const notMet = checks.filter((c) => !c.passed);
  if (!notMet.length) return null;
  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm dark:border-sky-500/30 dark:bg-sky-500/10" data-testid="existing-information">
      <p className="flex items-center gap-2 font-semibold text-sky-900 dark:text-sky-200">
        <Info className="h-4 w-4" /> For information only (does not block an existing member)
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
        {notMet.map((c) => <li key={c.rule}>{c.title}: {c.detail}</li>)}
      </ul>
    </div>
  );
}

// Step 5: save as an existing member, or save and start the next one.
export function StepExistingSave({ participant, details, onBack, onAddAnother, onSaved }) {
  const [saved, setSaved] = useState(null);
  const save = useSaveExistingMember(participant.id);
  const problem = existingDetailsError(details, participant);

  const submit = (another) => {
    const payload = Object.fromEntries(Object.entries(details).map(([k, v]) => [k, v === '' ? null : v]));
    // A role row with nothing in it is ignored; the others are sent with empty text as null.
    payload.chamberRoles = (details.chamberRoles ?? []).map(roleBody).filter((r) => Object.values(r).some(Boolean));
    save.mutate(payload, {
      onSuccess: (result) => {
        toast.success(`Saved ${participant.displayName} ${result.membershipNo}`, { id: `saved-${result.memberId}` });
        if (another) onAddAnother();
        else {
          setSaved(result);
          onSaved?.(); // a reload now starts a fresh intake
        }
      },
    });
  };

  if (saved) {
    return (
      <div className="space-y-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-center dark:border-emerald-500/40 dark:bg-emerald-500/10" data-testid="existing-saved">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Existing member saved</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {participant.displayName}: member number <strong data-testid="existing-member-no">{saved.membershipNo}</strong>, status{' '}
            <strong data-testid="existing-member-status">{saved.status === 'ToVerify' ? 'Unknown / To verify' : saved.status}</strong>.
          </p>
        </div>
        <Information checks={saved.information} />
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button onClick={onAddAnother} className="gap-2"><UserPlus className="h-4 w-4" /> Enter next existing member</Button>
          <Button variant="outline" asChild className="gap-2">
            <Link to={`/participants/${participant.id}`}><User className="h-4 w-4" /> View participant</Link>
          </Button>
        </div>
      </div>
    );
  }

  const rows = [
    ['Member', `${participant.displayName} (${participant.scciCode ?? participant.identifier})`],
    ['Member since', formatDate(details.memberSince)],
    ['Membership category', CATEGORY_LABELS[details.category] ?? details.category],
    ['Valid until', formatDate(details.validUntil)],
    ['Old paper member number', details.oldMembershipNo || '—'],
    ['Paper file reference', details.paperFileReference || '—'],
    ['Proposer', describeProposer(details.proposer)],
    ['Additional details', details.additionalDetails || '—'],
    ['Membership number history (record only)', details.numberHistory || '—'],
  ];

  return (
    <Section title="Step 5: Save existing member" description="Check the details. The member number is generated when you save.">
      <div className="space-y-5">
        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">{k}</dt>
              <dd className="text-sm font-semibold text-slate-900 dark:text-white">{v}</dd>
            </div>
          ))}
        </dl>
        <MemberSheetReview participant={participant} />
        <p className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <FileArchive className="h-4 w-4" /> Saved directly as a member with a "Historical entry" mark. No Committee, Board or fee bill.
        </p>
        {problem && <p role="alert" className="text-sm font-medium text-rose-600">{problem} Go back to step 4.</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800/60">
          <Button type="button" variant="outline" onClick={onBack} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to membership
          </Button>
          <div className="flex flex-wrap gap-2">
            <LoadingButton type="button" variant="outline" loading={save.isPending} disabled={Boolean(problem)} onClick={() => submit(true)}>
              Save and add another
            </LoadingButton>
            <LoadingButton type="button" loading={save.isPending} disabled={Boolean(problem)} onClick={() => submit(false)}>
              Save as existing member
            </LoadingButton>
          </div>
        </div>
      </div>
    </Section>
  );
}
