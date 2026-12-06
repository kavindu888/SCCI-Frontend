// Review and approval of a membership application (Phase 4, BR-027): eligibility checks, submit, the Committee and
// Board decisions, the status timeline and the audit log. The server decides every rule; this screen shows them.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  CircleAlert,
  CircleX,
  ClipboardCheck,
  FileClock,
  Gavel,
  Receipt,
  Send,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApplicationStatusBadge } from '@/components/common/Common';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useRecordDecision, useSubmitApplication } from '@/hooks/useMembershipApplications';
import { applicationStatusLabel, formatDate, formatDateTime, todayDateOnly } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { eligibilityFailures, normalizeStatus } from '@/lib/applicationStatus';
import { Section } from './DecisionSections';

const P = PERMISSIONS.Application;

const money = (n) => `LKR ${Number(n ?? 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ---- Status timeline ---------------------------------------------------------------------------------------------

const TRACK = [
  { status: 'Draft', label: 'Draft' },
  { status: 'UnderReview', label: 'Under review' },
  { status: 'CommitteeApproved', label: 'Committee approved' },
  { status: 'Approved', label: 'Board approved' },
];

export function StatusTimeline({ application }) {
  const status = normalizeStatus(application.status);
  const steps = application.approvalSteps ?? [];
  const offTrack = status === 'NeedsMoreInformation' || status === 'Rejected';
  // Where an off-track status happened: the last step that moved the application there.
  const offStep = offTrack ? [...steps].reverse().find((s) => s.toStatus === status) : null;
  const reachedIndex = offTrack
    ? Math.max(0, TRACK.findIndex((t) => t.status === normalizeStatus(offStep?.fromStatus)))
    : TRACK.findIndex((t) => t.status === status);

  return (
    <div data-testid="status-timeline" className="space-y-3">
      <ol className="flex flex-wrap items-center gap-2" aria-label="Application status">
        {TRACK.map((t, i) => {
          const done = i < reachedIndex || (!offTrack && i === reachedIndex && status === 'Approved');
          const current = i === reachedIndex && !done;
          return (
            <li key={t.status} className="flex items-center gap-2" aria-current={current ? 'step' : undefined}>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
                  done && 'border-[#2F9E44]/40 bg-[#2F9E44]/10 text-[#22753a] dark:text-[#7ddc95]',
                  current && !offTrack && 'border-transparent bg-gradient-to-r from-[#2563EB] to-[#1B3E9C] text-white shadow-[0_6px_14px_-6px_rgba(37,99,235,0.8)]',
                  current && offTrack && 'border-[color:var(--glass-border)] bg-white/60 text-slate-700 dark:bg-white/[0.05] dark:text-slate-300',
                  !done && !current && 'border-[color:var(--glass-border)] bg-white/40 text-slate-400 dark:bg-white/[0.02] dark:text-slate-500',
                )}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                {t.label}
              </span>
              {i < TRACK.length - 1 && <span className="h-px w-5 border-t border-dashed border-slate-400/70 dark:border-slate-600" aria-hidden />}
            </li>
          );
        })}
      </ol>
      {offTrack && (
        <div
          className={cn(
            'flex items-start gap-2 rounded-lg border p-3 text-sm',
            status === 'Rejected'
              ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
              : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
          )}
        >
          {status === 'Rejected' ? <CircleX className="mt-0.5 h-4 w-4 shrink-0" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />}
          <div>
            <p className="font-semibold">{applicationStatusLabel(status)}</p>
            {offStep?.comments && <p className="mt-0.5">Reason: {offStep.comments}</p>}
            {offStep && (
              <p className="mt-0.5 text-xs opacity-80">
                {offStep.recordedBy ? `${offStep.recordedBy}, ` : ''}
                {formatDateTime(offStep.createdAt)}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Audit log ---------------------------------------------------------------------------------------------------

const STEP_TITLES = {
  Submission: (s) => (s.decision === 'Resubmitted' ? 'Resubmitted for review' : 'Submitted for review'),
  MembershipDevelopmentCommittee: (s) => `Committee: ${decisionLabel(s.decision)}`,
  BoardOfDirectors: (s) => `Board: ${decisionLabel(s.decision)}`,
  EligibilityOverride: () => 'Eligibility override',
  AdminOverride: () => 'Activated by administrator (Committee and Board skipped)',
  Billing: (s) => (s.decision === 'FeeNotConfigured' ? 'Member created: fee not configured' : 'Member created and billed'),
  EligibilityScreening: (s) => `Eligibility screening: ${decisionLabel(s.decision)}`,
};

function decisionLabel(decision) {
  switch (decision) {
    case 'Approved':
      return 'approved';
    case 'NotApproved':
    case 'Rejected':
      return 'not approved';
    case 'NeedsMoreInformation':
    case 'Need More Information':
      return 'pending further information';
    default:
      return String(decision ?? '').toLowerCase();
  }
}

function stepTone(s) {
  if (s.stepType === 'EligibilityOverride' || s.stepType === 'AdminOverride' || s.decision === 'FeeNotConfigured' || s.decision === 'NeedsMoreInformation')
    return 'amber';
  if (s.decision === 'NotApproved' || s.decision === 'Rejected') return 'rose';
  if (s.decision === 'Approved' || s.decision === 'Billed') return 'emerald';
  return 'slate';
}

const TONE = {
  amber: 'border-amber-300 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10',
  rose: 'border-rose-300 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10',
  emerald: 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10',
  slate: 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
};

export function ActivityLog({ steps }) {
  const ordered = [...(steps ?? [])].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (ordered.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">No changes recorded yet. Submitting the application starts the log.</p>;
  }
  return (
    <ol data-testid="activity-log" className="space-y-2">
      {ordered.map((s) => {
        const title = (STEP_TITLES[s.stepType] ?? ((x) => `${x.stepType}: ${decisionLabel(x.decision)}`))(s);
        return (
          <li key={s.id} className={cn('rounded-lg border p-3 text-sm', TONE[stepTone(s)])}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-white">{title}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{formatDateTime(s.createdAt)}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              By {s.recordedBy || 'an earlier version of the system (user not recorded)'}
              {s.fromStatus && s.toStatus && s.fromStatus !== s.toStatus && (
                <> · {applicationStatusLabel(s.fromStatus)} → {applicationStatusLabel(s.toStatus)}</>
              )}
              {s.meetingNo && <> · Meeting {s.meetingNo}{s.meetingDate ? `, ${formatDate(s.meetingDate)}` : ''}</>}
            </p>
            {s.comments && <p className="mt-1 whitespace-pre-line text-slate-700 dark:text-slate-300">{s.comments}</p>}
          </li>
        );
      })}
    </ol>
  );
}

// ---- Audit log in three groups (participant page, Applications tab, "Logs (n)") ----------------------------------

const AUDIT_GROUPS = [
  {
    key: 'eligibility',
    title: 'Eligibility screening',
    types: ['Submission', 'EligibilityOverride', 'EligibilityScreening', 'Eligibility'],
    empty: 'Not submitted yet. Eligibility is checked on submit.',
  },
  {
    key: 'committee',
    title: 'Committee deliberations',
    types: ['MembershipDevelopmentCommittee', 'Committee'],
    empty: 'No Committee decision recorded yet.',
  },
  {
    key: 'board',
    title: 'Board governance',
    types: ['BoardOfDirectors', 'Board', 'Billing', 'AdminOverride'],
    empty: 'No Board decision recorded yet.',
  },
];

/** Splits an ApprovalStep's text into a label and the text a reader needs (override reason, billing result, reason). */
function auditDetail(s) {
  const text = s.comments ?? '';
  if (s.stepType === 'EligibilityOverride') {
    // Written by the API as "Override on <action>. Reason: <reason>. Rules not met: <rules>"
    const m = text.match(/^Override on ([\s\S]*?)\. Reason: ([\s\S]*?)\. Rules not met: ([\s\S]*)$/);
    return m
      ? [
          { label: 'Admin override reason', value: `${m[2]} (on ${m[1]})` },
          { label: 'Rules not met', value: m[3] },
        ]
      : [{ label: 'Admin override', value: text }];
  }
  if (s.stepType === 'AdminOverride') return [{ label: 'Admin override reason', value: text.replace(/^.*?Reason: /, '') }];
  if (s.stepType === 'Billing') return [{ label: 'Billing result', value: text }];
  if (!text) return [];
  const isReason = s.decision === 'NotApproved' || s.decision === 'Rejected' || s.decision === 'NeedsMoreInformation';
  return [{ label: isReason ? 'Reason' : 'Notes', value: text }];
}

export function AuditLogGroups({ steps }) {
  const all = [...(steps ?? [])].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const known = AUDIT_GROUPS.flatMap((g) => g.types);
  const groups = AUDIT_GROUPS.map((g) => ({ ...g, steps: all.filter((s) => g.types.includes(s.stepType)) }));
  const other = all.filter((s) => !known.includes(s.stepType));
  if (other.length) groups.push({ key: 'other', title: 'Other', steps: other, empty: '' });

  return (
    <div className="grid gap-3 lg:grid-cols-3" data-testid="audit-log-groups">
      {groups.map((g, i) => (
        <section
          key={g.key}
          data-testid={`audit-group-${g.key}`}
          aria-label={g.title}
          className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
              {i + 1}. {g.title}
            </h4>
            <span className="text-[10px] text-slate-500">
              {g.steps.length} {g.steps.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
          {g.steps.length === 0 ? (
            <p className="py-2 text-[11px] text-slate-500 dark:text-slate-400">{g.empty}</p>
          ) : (
            <ol className="space-y-1.5">
              {g.steps.map((s) => {
                const title = (STEP_TITLES[s.stepType] ?? ((x) => `${x.stepType}: ${decisionLabel(x.decision)}`))(s);
                return (
                  <li key={s.id} data-testid="audit-entry" className={cn('space-y-1 rounded border p-2 text-[11px]', TONE[stepTone(s)])}>
                    <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
                    <p className="text-slate-600 dark:text-slate-400">
                      By {s.recordedBy || 'an earlier version of the system (user not recorded)'} · {formatDateTime(s.createdAt)}
                    </p>
                    {s.fromStatus && s.toStatus && s.fromStatus !== s.toStatus && (
                      <p className="text-slate-600 dark:text-slate-400">
                        {applicationStatusLabel(s.fromStatus)} → {applicationStatusLabel(s.toStatus)}
                      </p>
                    )}
                    {s.meetingNo && (
                      <p className="text-slate-600 dark:text-slate-400">
                        Meeting {s.meetingNo}
                        {s.meetingDate ? `, ${formatDate(s.meetingDate)}` : ''}
                      </p>
                    )}
                    {auditDetail(s).map((d) => (
                      <p key={d.label} className="whitespace-pre-line text-slate-800 dark:text-slate-200">
                        <span className="font-semibold">{d.label}:</span> {d.value}
                      </p>
                    ))}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      ))}
    </div>
  );
}

// ---- Eligibility ------------------------------------------------------------------------------------------------

export function EligibilityChecklist({ checks, compact = false }) {
  if (!checks?.length) return null;
  const failing = checks.filter((c) => !c.passed).length;
  return (
    <div data-testid="eligibility-checks" className="space-y-2">
      <p className={cn('text-sm font-medium', failing ? 'text-amber-800 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300')}>
        {failing ? `${failing} of ${checks.length} eligibility rules not met.` : 'All eligibility rules are met.'}
      </p>
      <ul className={cn('grid gap-2', !compact && 'md:grid-cols-2')}>
        {checks.map((c) => (
          <li
            key={c.rule}
            className={cn(
              'flex items-start gap-2 rounded-lg border p-2.5 text-sm',
              c.passed
                ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/25 dark:bg-emerald-500/5'
                : 'border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10',
            )}
          >
            {c.passed ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            )}
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                {c.title} <span className="font-mono text-[11px] font-normal text-slate-500">{c.rule === 'DOCS' ? '' : c.rule}</span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OverrideField({ value, onChange, id }) {
  return (
    <div className="space-y-1.5 rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-500/30 dark:bg-amber-500/10">
      <Label htmlFor={id} className="flex items-center gap-1.5 text-amber-900 dark:text-amber-200">
        <ShieldAlert className="h-4 w-4" /> Administrator override reason (required to continue)
      </Label>
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        placeholder="Why the application may proceed although rules are not met. This is logged with your name."
      />
    </div>
  );
}

// ---- Submit -----------------------------------------------------------------------------------------------------

export function SubmitForReview({ application, onSubmitted }) {
  const { can, isAdmin } = useCurrentUser();
  const [overrideReason, setOverrideReason] = useState('');
  const [failures, setFailures] = useState(null);
  const submit = useSubmitApplication(application.id, {
    onSuccess: () => {
      setFailures(null);
      setOverrideReason('');
      onSubmitted?.();
    },
    onError: (error) => {
      const f = eligibilityFailures(error);
      if (f) setFailures(f);
      return Boolean(f);
    },
  });
  if (!can(P.Submit)) return null;

  const checks = application.eligibilityChecks ?? [];
  const failing = (failures ?? checks.filter((c) => !c.passed)).length > 0;
  const resubmit = normalizeStatus(application.status) === 'NeedsMoreInformation';
  const needsOverride = failing && isAdmin();
  const blocked = failing && !isAdmin();

  return (
    <div className="space-y-3">
      {needsOverride && <OverrideField id="submit-override" value={overrideReason} onChange={setOverrideReason} />}
      {blocked && (
        <p className="text-sm text-amber-800 dark:text-amber-300">
          Complete the rules above, or ask an administrator to override them.
        </p>
      )}
      <LoadingButton
        loading={submit.isPending}
        disabled={blocked || (needsOverride && !overrideReason.trim())}
        onClick={() => submit.mutate(needsOverride ? { overrideReason: overrideReason.trim() } : {})}
        className="gap-2"
      >
        <Send className="h-4 w-4" />
        {resubmit ? 'Resubmit for review' : 'Submit for review'}
        {needsOverride ? ' with override' : ''}
      </LoadingButton>
    </div>
  );
}

// ---- Committee / Board decision ---------------------------------------------------------------------------------

const DECISIONS = [
  { value: 'Approved', label: 'Approve', icon: CheckCircle2 },
  { value: 'NeedsMoreInformation', label: 'Pending further information', icon: FileClock },
  { value: 'NotApproved', label: 'Not approved', icon: CircleX },
];

export function DecisionForm({ application, stage, onDone }) {
  const { isAdmin } = useCurrentUser();
  const [decision, setDecision] = useState('Approved');
  const [reason, setReason] = useState('');
  const [meetingNo, setMeetingNo] = useState('');
  const [meetingDate, setMeetingDate] = useState(todayDateOnly());
  const [overrideReason, setOverrideReason] = useState('');
  const [failures, setFailures] = useState(null);
  const [result, setResult] = useState(null);

  const mutation = useRecordDecision(application.id, {
    onSuccess: (data) => {
      setFailures(null);
      setResult(data);
      onDone?.(data);
    },
    onError: (error) => {
      const f = eligibilityFailures(error);
      if (f) setFailures(f);
      return Boolean(f);
    },
  });

  const checksFailing = (failures ?? (application.eligibilityChecks ?? []).filter((c) => !c.passed)).length > 0;
  const showOverride = decision === 'Approved' && checksFailing && isAdmin();
  const reasonRequired = decision !== 'Approved';
  const canSave = (!reasonRequired || reason.trim()) && (!showOverride || overrideReason.trim());
  const stageLabel = stage === 'Committee' ? 'Membership Development Committee' : 'Board of Directors';
  const idp = `${stage.toLowerCase()}-decision`;

  if (result && stage === 'Board' && decision === 'Approved') return <ApprovedSummary result={result} />;

  return (
    <form
      data-testid={idp}
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSave) return;
        mutation.mutate({
          stage,
          decision,
          reason: reasonRequired ? reason.trim() : null,
          notes: !reasonRequired && reason.trim() ? reason.trim() : null,
          overrideReason: showOverride ? overrideReason.trim() : null,
          meetingNo: meetingNo.trim() || null,
          meetingDate: meetingDate || null,
        });
      }}
      noValidate
    >
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-slate-900 dark:text-white">{stageLabel} decision</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`${stageLabel} decision`}>
          {DECISIONS.map((d) => {
            const Icon = d.icon;
            const active = decision === d.value;
            return (
              <button
                key={d.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setDecision(d.value)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? d.value === 'Approved'
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:text-emerald-200'
                      : d.value === 'NotApproved'
                        ? 'border-rose-400 bg-rose-50 text-rose-800 dark:border-rose-500/50 dark:bg-rose-500/15 dark:text-rose-200'
                        : 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                <Icon className="h-4 w-4" />
                {d.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${idp}-meeting`}>Meeting reference</Label>
          {/* a reference code: kept exactly as typed (no automatic title case, which turned "MDC" into "Mdc") */}
          <Input id={`${idp}-meeting`} autoCase={false} value={meetingNo} onChange={(e) => setMeetingNo(e.target.value)} placeholder="e.g. MDC 12/2026" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idp}-date`}>Meeting date</Label>
          <Input id={`${idp}-date`} type="date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idp}-reason`}>
          {reasonRequired ? 'Reason (required)' : 'Comments (optional)'}
        </Label>
        <Textarea
          id={`${idp}-reason`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          aria-invalid={reasonRequired && !reason.trim() ? true : undefined}
          placeholder={
            decision === 'NotApproved'
              ? 'Why the application is not approved. The applicant record keeps this reason.'
              : decision === 'NeedsMoreInformation'
                ? 'What the applicant must provide before the application can continue.'
                : 'Optional notes for the record.'
          }
        />
      </div>

      {failures && <EligibilityChecklist checks={failures.map((f) => ({ ...f, passed: false }))} />}
      {showOverride && <OverrideField id={`${idp}-override`} value={overrideReason} onChange={setOverrideReason} />}

      <LoadingButton type="submit" loading={mutation.isPending} disabled={!canSave} className="gap-2">
        <Gavel className="h-4 w-4" />
        Record {stage === 'Committee' ? 'Committee' : 'Board'} decision
      </LoadingButton>
    </form>
  );
}

function ApprovedSummary({ result, application }) {
  const memberId = result?.memberId ?? application?.resultingMemberId;
  const membershipNo = result?.membershipNo ?? application?.resultingMembershipNo;
  const billed = result?.billedAmount ?? application?.billedAmount;
  const feeNotConfigured = result?.feeNotConfigured ?? application?.feeNotConfigured;
  return (
    <div data-testid="approved-summary" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
        <div className="flex items-start gap-3">
          <UserCheck className="mt-0.5 h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-semibold text-emerald-950 dark:text-white">Board approved. Member {membershipNo || 'record'} created.</p>
            {billed != null && (
              <p className="text-sm text-emerald-900 dark:text-emerald-200">
                <Receipt className="mr-1 inline h-4 w-4" />
                First bill: {money(billed)} (entrance and annual fee)
              </p>
            )}
          </div>
        </div>
        {memberId && (
          <Link to={`/members/${memberId}`} className="text-sm font-semibold text-emerald-800 underline dark:text-emerald-300">
            Open member record
          </Link>
        )}
      </div>
      {feeNotConfigured && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Fee not configured.</strong> No fee was set for this category and year, so the bill is 0. Set the fee in{' '}
            <Link to="/admin/settings" className="underline">
              Admin Settings
            </Link>{' '}
            and bill the member from the member record.
          </span>
        </div>
      )}
    </div>
  );
}

/** Current status and the timeline; the application page shows it above every step. */
export function ApplicationStatusHeader({ application }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
        Current status: <ApplicationStatusBadge status={application.status} />
      </div>
      <StatusTimeline application={application} />
    </div>
  );
}

// ---- Panel ------------------------------------------------------------------------------------------------------

function Stage({ icon: Icon, title, state, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Icon className="h-4 w-4 text-blue-600 dark:text-sky-400" /> {title}
        </h3>
        {state && <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{state}</span>}
      </div>
      {children}
    </div>
  );
}

/** Eligibility checks and, when the application is open, the submit action. */
export function EligibilityPanel({ application }) {
  const status = normalizeStatus(application.status);
  const canSubmit = status === 'Draft' || status === 'NeedsMoreInformation';
  return (
    <Section
      title="Eligibility"
      description="Checked on submit and before each approval: proposer, three reasons, one year in Sabaragamuwa, compliance documents, bank statements and required documents."
    >
      <div className="space-y-4">
        <EligibilityChecklist checks={application.eligibilityChecks} />
        {canSubmit && <SubmitForReview application={application} />}
      </div>
    </Section>
  );
}

/** Status timeline, the decision for the current stage, and the audit log. */
export function ApprovalPanel({ application, showTimeline = true }) {
  const { can } = useCurrentUser();
  const status = normalizeStatus(application.status);
  const mayDecide = can(P.Approve);
  return (
    <Section title="Review and approval" description="The Membership Development Committee decides first, then the Board of Directors.">
      <div className="space-y-5">
        {showTimeline && <ApplicationStatusHeader application={application} />}

        <div className="grid gap-4 lg:grid-cols-2">
          <Stage
            icon={Users}
            title="Membership Development Committee"
            state={
              status === 'UnderReview'
                ? 'Waiting for decision'
                : ['CommitteeApproved', 'Approved'].includes(status)
                  ? 'Approved'
                  : status === 'Draft'
                    ? 'Opens after submit'
                    : applicationStatusLabel(status)
            }
          >
            {status === 'UnderReview' && mayDecide ? (
              <DecisionForm application={application} stage="Committee" />
            ) : (
              <StageNote status={status} stage="Committee" mayDecide={mayDecide} />
            )}
          </Stage>
          <Stage
            icon={Gavel}
            title="Board of Directors"
            state={status === 'CommitteeApproved' ? 'Waiting for decision' : status === 'Approved' ? 'Approved' : 'After Committee approval'}
          >
            {status === 'CommitteeApproved' && mayDecide ? (
              <DecisionForm application={application} stage="Board" />
            ) : status === 'Approved' ? (
              <ApprovedSummary application={application} />
            ) : (
              <StageNote status={status} stage="Board" mayDecide={mayDecide} />
            )}
          </Stage>
        </div>

        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <ClipboardCheck className="h-4 w-4 text-blue-600 dark:text-sky-400" /> Activity log
          </h3>
          <ActivityLog steps={application.approvalSteps} />
        </div>
      </div>
    </Section>
  );
}

function StageNote({ status, stage, mayDecide }) {
  let text;
  if (status === 'Rejected') text = 'The application was not approved. See the reason above.';
  else if (status === 'NeedsMoreInformation') text = 'Waiting for further information. Resubmit the application to continue the review.';
  else if (status === 'Draft') text = 'The application has not been submitted yet.';
  else if (stage === 'Committee') text = 'The Committee has approved this application.';
  else if (status === 'UnderReview') text = 'The Board decides after the Committee has approved.';
  else if (!mayDecide) text = 'Only an administrator records decisions.';
  else text = '';
  return text ? <p className="text-sm text-slate-600 dark:text-slate-400">{text}</p> : null;
}
