// Review and approval of a membership application (BR-027): eligibility checks, submit, the Eligibility, Committee and
// Board decisions, the status track and the audit log. The server decides every rule; this screen shows them.
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
  SkipForward,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApplicationStatusBadge } from '@/components/common/Common';
import { LoadingButton } from '@/components/common/LoadingButton';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useRecordDecision, useReviseDecision, useSkipStages, useSubmitApplication } from '@/hooks/useMembershipApplications';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ChecklistItems } from './MissingDetails';
import { checklistFixTarget } from '@/lib/checklist';
import { applicationStatusLabel, formatDate, formatDateTime, todayDateOnly } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { eligibilityFailures, normalizeStatus } from '@/lib/applicationStatus';
import { STAGES, STAGE_TITLES, askedByStage, currentStage, effectiveStep, stageState, stageStep } from '@/lib/approvalStages';
import { Section } from './DecisionSections';
import { chipTone } from '@/components/common/Chip';
import DatePicker from '@/components/common/DatePicker';

const P = PERMISSIONS.Application;

/** Where "fix this" comes back to: the Review and approval step of the application. */
const decisionPath = (application) => `/applications/${application.id}?step=${normalizeStatus(application.status) === 'Draft' ? 2 : 3}`;

/** The missing documents as links to where each one is added. */
function MissingLinks({ items, application, returnTo }) {
  return (
    <ul className="list-disc pl-5">
      {items.map((i) => (
        <li key={`${i.key}-${i.label}`}>
          <Link className="font-semibold underline" data-testid={`fix-${i.key}`} to={checklistFixTarget(i.key, application.participantId, application.id, returnTo)}>
            {i.label} (add)
          </Link>
        </li>
      ))}
    </ul>
  );
}

const money = (n) => `LKR ${Number(n ?? 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ---- Status timeline ---------------------------------------------------------------------------------------------

const TRACK = [{ key: 'Draft', label: 'Draft' }, ...STAGES.map((key) => ({ key, label: key })), { key: 'Approved', label: 'Approved' }];

export function StatusTimeline({ application }) {
  const status = normalizeStatus(application.status);
  const asked = askedByStage(application);
  const offTrack = status === 'NeedsMoreInformation' || status === 'Rejected';
  // Where an off-track status happened: the last step that moved the application there, or kept it there.
  const offStep = offTrack ? [...(application.approvalSteps ?? [])].reverse().find((x) => x.toStatus === status && x.stepType !== 'StageRestored') : null;

  const stateOf = (key) => {
    if (key === 'Draft') return status === 'Draft' ? 'current' : 'approved';
    if (key === 'Approved') return status === 'Approved' ? 'approved' : 'upcoming';
    return stageState(application, key);
  };
  const dateOf = (key) => {
    if (key === 'Draft') return status === 'Draft' ? null : application.submittedDate;
    const step = stageStep(application, key === 'Approved' ? 'Board' : key);
    return step ? (step.meetingDate ?? step.createdAt) : null;
  };

  return (
    <div data-testid="status-timeline" className="space-y-3">
      <ol className="flex flex-wrap items-start gap-2" aria-label="Application status">
        {TRACK.map((t, i) => {
          const state = stateOf(t.key);
          const done = state === 'approved';
          const current = state === 'current';
          const skip = state === 'skipped' ? stageStep(application, t.key, 'Skipped') : null;
          const date = done ? dateOf(t.key) : null;
          return (
            <li key={t.key} className="flex items-start gap-2" data-testid={`track-${t.key}`} data-state={state} aria-current={current ? 'step' : undefined}>
              <span className="flex flex-col items-center gap-1">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
                    done && 'border-[#2F9E44]/40 bg-[#2F9E44]/10 text-[#22753a] dark:text-[#7ddc95]',
                    current && !asked && 'border-transparent bg-[#2563EB] text-white shadow-sm',
                    current && asked && chipTone('amber'),
                    state === 'refused' && chipTone('red'),
                    state === 'returned' && chipTone('amber'),
                    state === 'skipped' && chipTone('amber'),
                    state === 'upcoming' && 'border-[color:var(--glass-border)] bg-white/40 text-slate-400 dark:bg-white/[0.02] dark:text-slate-500',
                  )}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : state === 'refused' ? <CircleX className="h-3.5 w-3.5" /> : state === 'skipped' ? <SkipForward className="h-3.5 w-3.5" /> : state === 'returned' ? <CircleAlert className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                  {t.label}
                </span>
                {skip && (
                  <span data-testid="track-skipped" className="max-w-[14rem] text-center text-[11px] text-amber-800 dark:text-amber-300">
                    Skipped {formatDate(skip.meetingDate ?? skip.createdAt)}{skip.recordedBy ? ` by ${skip.recordedBy}` : ''}
                    {skip.comments && <span className="block break-words">Reason: {skip.comments}</span>}
                  </span>
                )}
                {date && <span className="text-[11px] text-slate-500 dark:text-slate-400">{formatDate(date)}</span>}
                {current && asked && (
                  <span data-testid="asked-badge" className={cn('rounded border px-1.5 py-0.5 text-center text-[10px] font-semibold', chipTone('amber'))}>
                    Pending further information (asked by {asked})
                  </span>
                )}
              </span>
              {i < TRACK.length - 1 && <span className="mt-3 h-px w-5 border-t border-dashed border-slate-400/70 dark:border-slate-600" aria-hidden />}
            </li>
          );
        })}
      </ol>
      {offTrack && (
        <div
          className={cn(
            'flex items-start gap-2 rounded-lg border p-3 text-sm',
            status === 'Rejected'
              ? chipTone('red')
              : chipTone('amber'),
          )}
        >
          {status === 'Rejected' ? <CircleX className="mt-0.5 h-4 w-4 shrink-0" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />}
          <div>
            <p className="font-semibold">
              {applicationStatusLabel(status)}
              {asked && ` (asked by ${asked})`}
            </p>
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

const RETURNED_TO = { EligibilityReview: 'Eligibility', UnderReview: 'Committee', CommitteeApproved: 'Board' };
const ELIGIBILITY_LABELS = { Approved: 'eligible', NotApproved: 'not eligible', Waiting: 'waiting for a decision' };

const STEP_TITLES = {
  Submission: (s) => {
    if (s.decision !== 'Resubmitted') return 'Submitted for review';
    const to = RETURNED_TO[s.toStatus];
    return to ? `Resubmitted for review, returned to ${to}` : 'Resubmitted for review';
  },
  StageRestored: (s) => (s.decision === 'Restored' ? 'Committee approval kept' : 'Asking stage assumed'),
  MembershipDevelopmentCommittee: (s) => `Committee: ${decisionLabel(s.decision)}`,
  BoardOfDirectors: (s) => `Board: ${decisionLabel(s.decision)}`,
  EligibilityOverride: () => 'Eligibility override',
  BlacklistWarning: () => 'Blacklist warning (for review, nothing was blocked)',
  AdminOverride: () => 'Activated by administrator (Committee and Board skipped)',
  Billing: (s) => ({ MemberCreated: 'Member created', FeeNotConfigured: 'Member created: fee not configured' }[s.decision] ?? 'Member created and billed'),
  EligibilityScreening: (s) => `Eligibility: ${ELIGIBILITY_LABELS[s.decision] ?? decisionLabel(s.decision)}`,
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
  if (s.stepType === 'EligibilityOverride' || s.stepType === 'AdminOverride' || s.decision === 'FeeNotConfigured' || s.decision === 'NeedsMoreInformation' || s.decision === 'Skipped')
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
    <ol data-testid="activity-log" id="activity-log" className="space-y-2">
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
    types: ['MembershipDevelopmentCommittee', 'Committee', 'StageRestored'],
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
  if (s.stepType === 'Billing') return [{ label: s.decision === 'MemberCreated' ? 'Result' : 'Billing result', value: text }];
  if (!text) return [];
  const isReason = s.decision === 'NotApproved' || s.decision === 'Rejected' || s.decision === 'NeedsMoreInformation' || s.decision === 'Skipped';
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

const blocks = (c) => !c.passed && c.blocking !== false;

export function EligibilityChecklist({ checks, compact = false }) {
  if (!checks?.length) return null;
  // A rule with blocking = false is a warning: it is shown, and nothing is blocked.
  const rules = checks.filter((c) => c.blocking !== false).length;
  const failing = checks.filter(blocks).length;
  const warnings = checks.filter((c) => !c.passed && c.blocking === false).length;
  return (
    <div data-testid="eligibility-checks" className="space-y-2">
      <p className={cn('text-sm font-medium', failing ? 'text-amber-800 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300')}>
        {failing ? `${failing} of ${rules} eligibility rules not met.` : 'All eligibility rules are met.'}
        {warnings > 0 && <span className="text-amber-800 dark:text-amber-300"> {warnings} warning (nothing is blocked).</span>}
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
  const { can } = useCurrentUser();
  const submit = useSubmitApplication(application.id, { onSuccess: () => onSubmitted?.() });
  if (!can(P.Submit)) return null;

  const failing = (application.eligibilityChecks ?? []).some(blocks);
  const asked = askedByStage(application);

  return (
    <div className="space-y-2">
      {asked && (
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Optional, when the applicant has supplied the information. It returns the application to the{' '}
          {asked === 'Eligibility' ? 'Eligibility screening' : asked}, which asked for it.
        </p>
      )}
      {failing && (
        <p className="text-sm text-amber-800 dark:text-amber-300">
          Some rules are not met. You can still submit; marking the application Eligible or approving it needs an
          administrator override reason.
        </p>
      )}
      <LoadingButton loading={submit.isPending} onClick={() => submit.mutate({})} className="gap-2">
        <Send className="h-4 w-4" />
        {asked ? 'Resubmit for review' : 'Submit for review'}
      </LoadingButton>
    </div>
  );
}

// ---- Eligibility / Committee / Board decision ---------------------------------------------------------------------------------

const decisionsFor = (stage) => [
  { value: 'Approved', label: stage === 'Eligibility' ? 'Eligible' : 'Approve', icon: CheckCircle2 },
  { value: 'NeedsMoreInformation', label: 'Pending further information', icon: FileClock },
  { value: 'NotApproved', label: stage === 'Eligibility' ? 'Not eligible' : 'Not approved', icon: CircleX },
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

  // Eligible needs every mandatory document; there is no override for that (the API refuses it too).
  const missingDocuments = stage === 'Eligibility' ? (application.checklist ?? []).filter((i) => !i.ok && i.level === 'Mandatory') : [];
  const documentsBlock = decision === 'Approved' && missingDocuments.length > 0;
  const checksFailing = (failures ?? (application.eligibilityChecks ?? []).filter(blocks)).length > 0;
  const showOverride = decision === 'Approved' && checksFailing && !documentsBlock && isAdmin();
  const reasonRequired = decision !== 'Approved';
  const canSave = !documentsBlock && (!reasonRequired || reason.trim()) && (!showOverride || overrideReason.trim());
  const stageLabel = STAGE_TITLES[stage];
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
        <legend className="text-sm font-semibold text-slate-900 dark:text-white">{stage === 'Eligibility' ? 'Eligibility' : stageLabel} decision</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`${stage === 'Eligibility' ? 'Eligibility' : stageLabel} decision`}>
          {decisionsFor(stage).map((d) => {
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
                      ? chipTone('green')
                      : d.value === 'NotApproved'
                        ? chipTone('red')
                        : chipTone('amber')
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
          <DatePicker id={`${idp}-date`} value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} />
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

      {documentsBlock && (
        <div role="alert" data-testid="mandatory-documents-block" className="space-y-1 rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          <p className="font-semibold">This application cannot be marked Eligible while mandatory documents are missing:</p>
          <MissingLinks items={missingDocuments} application={application} returnTo={decisionPath(application)} />
        </div>
      )}
      {failures && <EligibilityChecklist checks={failures.map((f) => ({ ...f, passed: false }))} />}
      {showOverride && <OverrideField id={`${idp}-override`} value={overrideReason} onChange={setOverrideReason} />}

      <LoadingButton type="submit" loading={mutation.isPending} disabled={!canSave} className="gap-2">
        <Gavel className="h-4 w-4" />
        Record {stage} decision
      </LoadingButton>
    </form>
  );
}

function ApprovedSummary({ result, application }) {
  const memberId = result?.memberId ?? application?.resultingMemberId;
  const membershipNo = result?.membershipNo ?? application?.resultingMembershipNo;
  // Only approvals from before manual billing have a billed amount.
  const billed = application?.billedAmount;
  return (
    <div data-testid="approved-summary" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
        <div className="flex items-start gap-3">
          <UserCheck className="mt-0.5 h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-semibold text-emerald-950 dark:text-white">Board approved. Member {membershipNo || 'record'} created.</p>
            {billed > 0 ? (
              <p className="text-sm text-emerald-900 dark:text-emerald-200">
                <Receipt className="mr-1 inline h-4 w-4" />
                Billed at approval (earlier system): {money(billed)}
              </p>
            ) : (
              <p className="text-sm text-emerald-900 dark:text-emerald-200">
                <Receipt className="mr-1 inline h-4 w-4" />
                No bill is created automatically. Add each fee from the member&apos;s Billing &amp; Ledger.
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

const STAGE_ICONS = { Eligibility: ShieldCheck, Committee: Users, Board: Gavel };

function Stage({ stage, state, children }) {
  const Icon = STAGE_ICONS[stage];
  return (
    <div id={`stage-${stage}`} data-testid={`stage-${stage}`} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Icon className="h-4 w-4 text-blue-600 dark:text-sky-400" /> {STAGE_TITLES[stage]}
        </h3>
        {state && <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{state}</span>}
      </div>
      {children}
    </div>
  );
}

/** "Skip to Committee" / "Skip to Board", with a mandatory reason. Shown only while the setting is on. */
function SkipActions({ application, stage }) {
  const { isAdmin } = useCurrentUser();
  const [to, setTo] = useState(null);
  const [reason, setReason] = useState('');
  const close = () => {
    setTo(null);
    setReason('');
  };
  const skip = useSkipStages(application.id, { onSuccess: close });
  if (!application.allowSkip || !isAdmin() || stage === 'Board') return null;
  const missing = stage === 'Eligibility' ? (application.checklist ?? []).filter((i) => !i.ok && i.level !== 'Optional') : [];
  const targets = stage === 'Eligibility' ? ['Committee', 'Board'] : ['Board'];
  return (
    <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-800" data-testid="skip-actions">
      {targets.map((t) => (
        <Button key={t} type="button" variant="outline" size="sm" className="gap-1.5" data-testid={`skip-to-${t}`} onClick={() => setTo(t)}>
          <SkipForward className="h-4 w-4" /> Skip to {t}
        </Button>
      ))}
      {to && (
        <Dialog open onOpenChange={(open) => !open && close()}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" data-testid="skip-dialog">
            <DialogHeader>
              <DialogTitle>Skip to {to}</DialogTitle>
              <DialogDescription>
                {stage === 'Eligibility' && to === 'Board'
                  ? 'Eligibility and the Committee stage are recorded as skipped. The Board decides next.'
                  : `${stage === 'Eligibility' ? 'Eligibility' : 'The Committee stage'} is recorded as skipped. ${to === 'Board' ? 'The Board' : 'The Committee'} decides next.`}
              </DialogDescription>
            </DialogHeader>
            {missing.length > 0 && (
              <div role="alert" data-testid="skip-missing" className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                <p className="flex items-center gap-1.5 font-semibold"><AlertTriangle className="h-4 w-4" /> Warning: these items are missing</p>
                <ul className="list-disc pl-5">
                  {missing.map((i) => <li key={`${i.key}-${i.label}`}>{i.label}: {i.detail}</li>)}
                </ul>
                <p>You can still continue with a reason.</p>
              </div>
            )}
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (reason.trim()) skip.mutate({ to, reason: reason.trim() });
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="skip-reason">Reason (required)</Label>
                <Textarea id="skip-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="Why this stage is skipped. It is kept on the timeline with your name." />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={close}>Cancel</Button>
                <LoadingButton type="submit" loading={skip.isPending} disabled={!reason.trim()} data-testid="skip-confirm">Skip to {to}</LoadingButton>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

/** A stage that was skipped: who, when and why. */
function SkippedCard({ application, stage }) {
  const step = stageStep(application, stage, 'Skipped');
  return (
    <div data-testid={`${stage.toLowerCase()}-skipped`} className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
      <p className="flex items-start gap-2 font-semibold">
        <SkipForward className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Skipped{step ? ` on ${formatDate(step.meetingDate ?? step.createdAt)}${step.recordedBy ? ` by ${step.recordedBy}` : ''}` : ''}</span>
      </p>
      {step?.comments && <p className="whitespace-pre-line">Reason: {step.comments}</p>}
    </div>
  );
}

/** A stage that has approved: final, read only, with the record behind it. */
function ApprovedCard({ application, stage, onShowLog }) {
  const step = stageStep(application, stage);
  return (
    <div data-testid={`${stage.toLowerCase()}-approved`} className="space-y-1 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-500/30 dark:bg-emerald-500/10">
      <p className="flex items-start gap-2 font-semibold text-emerald-900 dark:text-emerald-200">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          {step
            ? `Approved on ${formatDate(step.meetingDate ?? step.createdAt)}${step.recordedBy ? ` by ${step.recordedBy}` : ''}${step.meetingNo ? ` (meeting ${step.meetingNo})` : ''}`
            : 'Approved'}
        </span>
      </p>
      {step?.comments && <p className="whitespace-pre-line text-slate-700 dark:text-slate-300">{step.comments}</p>}
      <button type="button" onClick={onShowLog} className="text-xs font-semibold text-emerald-800 underline dark:text-emerald-300">
        See the log
      </button>
    </div>
  );
}

const REVISE_LABELS = { approved: 'Change (given by mistake)', skipped: 'Record decision', refused: 'Change decision', returned: 'Change decision' };

/** A passed stage, changed afterwards: skipped gets its decision, a refusal is changed, an approval given by mistake is taken back. */
function ReviseAction({ application, stage, state }) {
  const { isAdmin, can } = useCurrentUser();
  // ?revise=Eligibility opens the dialog again after the missing details were added.
  const [params, setParams] = useSearchParams();
  const [opened, setOpened] = useState(false);
  const open = opened || params.get('revise') === stage;
  const setOpen = (value) => {
    setOpened(value);
    if (!value && params.has('revise')) {
      const next = new URLSearchParams(params);
      next.delete('revise');
      setParams(next, { replace: true });
    }
  };
  if (!isAdmin() || !can(P.Approve)) return null;
  return (
    <div className="mt-3">
      <Button type="button" variant="outline" size="sm" data-testid={`revise-${stage}`} onClick={() => setOpen(true)}>
        {REVISE_LABELS[state]}
      </Button>
      {open && (
        <Dialog open onOpenChange={(o) => !o && setOpen(false)}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" data-testid="revise-dialog">
            <ReviseForm application={application} stage={stage} state={state} onClose={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function ReviseForm({ application, stage, state, onClose }) {
  const approvedNow = state === 'approved';
  const options = decisionsFor(stage).filter((d) => {
    if (d.value === 'Approved') return !approvedNow;
    if (d.value === 'NotApproved') return state !== 'refused';
    return state !== 'returned';
  });
  const [decision, setDecision] = useState(options[0].value);
  const [reason, setReason] = useState('');
  const [mistake, setMistake] = useState(false);
  const [meetingNo, setMeetingNo] = useState('');
  const [meetingDate, setMeetingDate] = useState(todayDateOnly());
  const [overrideReason, setOverrideReason] = useState('');
  const revise = useReviseDecision(application.id, { onSuccess: onClose });

  const approving = decision === 'Approved';
  const isMember = normalizeStatus(application.status) === 'Approved';
  const missingDocuments = stage === 'Eligibility' && approving ? (application.checklist ?? []).filter((i) => !i.ok && i.level === 'Mandatory') : [];
  const showOverride = approving && (application.eligibilityChecks ?? []).some(blocks) && missingDocuments.length === 0;
  const canSave = reason.trim() && (!approvedNow || mistake) && missingDocuments.length === 0 && (!showOverride || overrideReason.trim());

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSave) return;
        revise.mutate({
          stage,
          decision,
          reason: reason.trim(),
          byMistake: mistake,
          overrideReason: showOverride ? overrideReason.trim() : null,
          meetingNo: meetingNo.trim() || null,
          meetingDate: meetingDate || null,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{STAGE_TITLES[stage]}: change the decision</DialogTitle>
        <DialogDescription>A new line is added to the activity log with your name. Nothing is removed.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="New decision">
        {options.map((d) => (
          <Button key={d.value} type="button" role="radio" aria-checked={decision === d.value} size="sm" variant={decision === d.value ? 'default' : 'outline'} className="gap-1.5" onClick={() => setDecision(d.value)}>
            <d.icon className="h-4 w-4" /> {d.label}
          </Button>
        ))}
      </div>
      {!approving && (
        <p className={cn('rounded-lg border p-3 text-sm', chipTone('amber'))}>
          {isMember
            ? 'The member stays a member. A warning is shown on the member and on the dashboard until this stage is approved.'
            : 'The application follows this decision: it is closed (not approved) or waits at this stage for information.'}
        </p>
      )}
      {missingDocuments.length > 0 && (
        <div role="alert" className={cn('rounded-lg border p-3 text-sm', chipTone('red'))}>
          <p className="font-semibold">Eligible cannot be recorded while mandatory documents are missing:</p>
          <MissingLinks items={missingDocuments} application={application} returnTo={`${decisionPath(application)}&revise=${stage}`} />
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="revise-meeting">Meeting reference</Label>
          <Input id="revise-meeting" autoCase={false} value={meetingNo} onChange={(e) => setMeetingNo(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="revise-date">Meeting date</Label>
          <DatePicker id="revise-date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="revise-reason">Reason (required)</Label>
        <Textarea id="revise-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      {showOverride && <OverrideField id="revise-override" value={overrideReason} onChange={setOverrideReason} />}
      {approvedNow && (
        <label className="flex items-start gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
          <input type="checkbox" className="mt-1" data-testid="revise-mistake" checked={mistake} onChange={(e) => setMistake(e.target.checked)} />
          This approval was given by mistake.
        </label>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <LoadingButton type="submit" loading={revise.isPending} disabled={!canSave} data-testid="revise-save">Save change</LoadingButton>
      </div>
    </form>
  );
}

/** A passed stage whose decision was changed to something other than an approval. */
function ChangedCard({ application, stage, state }) {
  const step = effectiveStep(application, stage);
  return (
    <div data-testid={`${stage.toLowerCase()}-changed`} className={cn('space-y-1 rounded-lg border p-3 text-sm', chipTone(state === 'refused' ? 'red' : 'amber'))}>
      <p className="font-semibold">
        {state === 'refused' ? 'Not approved' : 'Pending further information'}
        {step ? ` · ${formatDate(step.meetingDate ?? step.createdAt)}${step.recordedBy ? ` by ${step.recordedBy}` : ''}` : ''}
      </p>
      {step?.comments && <p className="whitespace-pre-line">{step.comments}</p>}
    </div>
  );
}

/** One stage: the decision form while it is the current one, else what happened or what it waits for. */
function StageCard({ application, stage, onShowLog }) {
  const { can } = useCurrentUser();
  const status = normalizeStatus(application.status);
  const state = stageState(application, stage);
  const asked = askedByStage(application) === stage;
  const heading = {
    approved: 'Approved',
    skipped: 'Skipped',
    current: asked ? 'Pending further information' : 'Waiting for decision',
    refused: 'Not approved',
    returned: 'Pending further information',
    upcoming: '',
  }[state];

  let body;
  if (state === 'current') {
    body = can(P.Approve) ? (
      <div className="space-y-3">
        {asked && (
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Waiting for further information asked at this stage. A decision can be recorded at any time.
          </p>
        )}
        {stage === 'Eligibility' && application.checklist?.length > 0 && (
          <ChecklistItems items={application.checklist} participantId={application.participantId} applicationId={application.id} testId="eligibility-checklist" returnTo={decisionPath(application)} />
        )}
        {/* key: a saved decision starts the form afresh */}
        <DecisionForm key={(application.approvalSteps ?? []).length} application={application} stage={stage} />
        <SkipActions application={application} stage={stage} />
      </div>
    ) : (
      <Note>Only an administrator records decisions.</Note>
    );
  } else if (state === 'approved') {
    body =
      stage === 'Board' ? (
        <ApprovedSummary application={application} />
      ) : (
        <ApprovedCard application={application} stage={stage} onShowLog={onShowLog} />
      );
  } else if (state === 'skipped') {
    body = <SkippedCard application={application} stage={stage} />;
  } else if (state === 'refused' || state === 'returned') {
    body = effectiveStep(application, stage)
      ? <ChangedCard application={application} stage={stage} state={state} />
      : <Note>The application was not approved. See the reason above.</Note>;
  } else if (status === 'Rejected') {
    body = <Note>The application is closed.</Note>;
  } else if (status === 'Draft') {
    body = <Note>Opens after the application is submitted.</Note>;
  } else if (currentStage(application) === 'Eligibility') {
    body = (
      <Note>
        Waiting for eligibility.{' '}
        <button type="button" onClick={onShowLog} className="underline">
          See the log
        </button>
      </Note>
    );
  } else {
    body = <Note>The Board decides after the Committee has approved.</Note>;
  }

  return (
    <Stage stage={stage} state={heading}>
      {body}
      {REVISE_LABELS[state] && status !== 'Draft' && <ReviseAction application={application} stage={stage} state={state} />}
    </Stage>
  );
}

function Note({ children }) {
  return <p className="text-sm text-slate-600 dark:text-slate-400">{children}</p>;
}

const showLog = () => document.getElementById('activity-log')?.scrollIntoView({ behavior: 'smooth' });

function LogSection({ application }) {
  return (
    <div>
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <ClipboardCheck className="h-4 w-4 text-blue-600 dark:text-sky-400" /> Activity log
      </h3>
      <ActivityLog steps={application.approvalSteps} />
    </div>
  );
}

/** Eligibility checks (advice), the submit action and the Eligibility decision. */
export function EligibilityPanel({ application }) {
  const status = normalizeStatus(application.status);
  const canSubmit = status === 'Draft' || status === 'NeedsMoreInformation';
  return (
    <Section
      title="Eligibility"
      description="Eligible needs every mandatory document. The other items can be overridden by an administrator with a reason; one year in Sabaragamuwa is a warning only. A missing item links to where it is entered."
    >
      <div className="space-y-4">
        <EligibilityChecklist checks={application.eligibilityChecks} />
        {application.checklist?.length > 0 && !(currentStage(application) === 'Eligibility' && status !== 'Draft') && (
          <ChecklistItems items={application.checklist} participantId={application.participantId} applicationId={application.id} testId="eligibility-checklist" returnTo={decisionPath(application)} />
        )}
        {canSubmit && <SubmitForReview application={application} />}
        {status !== 'Draft' && (
          <>
            <StageCard application={application} stage="Eligibility" onShowLog={showLog} />
            <LogSection application={application} />
          </>
        )}
      </div>
    </Section>
  );
}

/** Status track, the three stages (the current one with its decision form) and the audit log. */
export function ApprovalPanel({ application, showTimeline = true }) {
  const pending = normalizeStatus(application.status) === 'NeedsMoreInformation';
  return (
    <Section title="Review and approval" description="Eligibility is decided first, then the Membership Development Committee, then the Board of Directors.">
      <div className="space-y-5">
        {showTimeline && <ApplicationStatusHeader application={application} />}
        {application.decisionWarnings?.length > 0 && (
          <div role="alert" data-testid="decision-warning" className={cn('flex items-start gap-2 rounded-lg border p-3 text-sm font-medium', chipTone('red'))}>
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Changed after the Board approval: {application.decisionWarnings.join(', ')}. The member stays a member until you act.
          </div>
        )}
        <div className="space-y-4">
          {STAGES.map((stage) => (
            <StageCard key={stage} application={application} stage={stage} onShowLog={showLog} />
          ))}
        </div>
        {pending && <SubmitForReview application={application} />}
        <LogSection application={application} />
      </div>
    </Section>
  );
}
