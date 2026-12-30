import { AlertTriangle, ArrowRightCircle, BadgeCheck, Coins, ListChecks } from 'lucide-react';
import { EligibilityChecklist, SubmitForReview } from '@/components/applications/ApplicationWorkflow';
import { ChecklistItems } from '@/components/applications/MissingDetails';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useFeeSettings } from '@/hooks/useAdminSettings';
import { normalizeStatus } from '@/lib/applicationStatus';
import { CATEGORY_LABELS, categoryOptionsFor } from '@/lib/enums';
import { findFee } from '@/lib/fees';
import { formatCurrency } from '@/lib/formatters';
import { PERMISSIONS } from '@/lib/permissions';

// P7a-6: the New Intake right column. Eligibility checks (with the Admin override + reason and Submit on step 5),
// the current fees (from the fee matrix; added by an administrator after approval), and what
// happens after submit. Display only: the same components, data and rules as before.

function RailCard({ icon: Icon, color, title, children, testId }) {
  return (
    <section data-testid={testId} className="glass rounded-2xl p-4">
      <div className="mb-3 flex items-center gap-2.5">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
          style={{ background: color, boxShadow: `0 8px 16px -8px ${color}` }}
        >
          <Icon className="h-4 w-4" />
        </span>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
      </div>
      {children}
    </section>
  );
}

// A participant type with a single possible category has it preselected (Corporate for an organisation).
const soleCategory = (type) => {
  const opts = categoryOptionsFor(type);
  return opts.length === 1 ? opts[0].value : '';
};

function FeesOnApproval({ category }) {
  const { isAdmin } = useCurrentUser();
  const admin = isAdmin();
  const { data, isLoading } = useFeeSettings({ enabled: admin && Boolean(category) });

  if (!category) {
    return <p className="text-xs text-slate-500 dark:text-slate-400">Select a membership category to see the fees.</p>;
  }
  if (!admin) {
    return (
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {CATEGORY_LABELS[category] ?? category}: fees are added from Billing &amp; Ledger after approval.
      </p>
    );
  }
  if (isLoading || !data) return <p className="text-xs text-slate-500">Loading the fees…</p>;
  const fee = findFee(data.lines, category);
  return (
    <div className="space-y-2 text-xs">
      <p className="text-slate-600 dark:text-slate-300">
        {CATEGORY_LABELS[category] ?? category}. Not billed automatically: add them from Billing &amp; Ledger after approval.
      </p>
      {!fee.entranceActive && !fee.yearlyActive ? (
        <p data-testid="fee-switched-off" className="text-slate-600 dark:text-slate-300">Fee not charged: switched off in Settings.</p>
      ) : fee.configured ? (
        <dl className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-white/60 dark:bg-white/[0.04] border border-[color:var(--glass-border)] p-2">
            <dt className="text-[10px] uppercase font-semibold text-slate-500">Entrance fee</dt>
            <dd className="font-bold text-slate-900 dark:text-white tabular-nums" data-testid="fee-entrance">
              {fee.entranceActive ? formatCurrency(fee.entranceFee) : 'Fee not charged'}
            </dd>
          </div>
          <div className="rounded-lg bg-white/60 dark:bg-white/[0.04] border border-[color:var(--glass-border)] p-2">
            <dt className="text-[10px] uppercase font-semibold text-slate-500">Annual fee</dt>
            <dd className="font-bold text-slate-900 dark:text-white tabular-nums" data-testid="fee-annual">
              {fee.yearlyActive ? formatCurrency(fee.annualFee) : 'Fee not charged'}
            </dd>
          </div>
        </dl>
      ) : (
        <div
          data-testid="fee-not-configured"
          role="note"
          className="flex items-start gap-2 rounded-lg border border-[#D9A021]/40 bg-[#D9A021]/10 p-2.5 text-[#8a6410] dark:text-[#f0c766]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Fee not configured.</strong> {fee.message}. Set it in Admin Settings → Fees before adding the fee.
          </span>
        </div>
      )}
    </div>
  );
}

export default function IntakeSideRail({ step, application, existingMode, selectedCategory, participantType }) {
  const { can } = useCurrentUser();
  const status = application ? normalizeStatus(application.status) : null;
  const open = status === 'Draft' || status === 'NeedsMoreInformation';
  const submitHere = step === 4 && open && can(PERMISSIONS.Application.Submit);

  if (existingMode) {
    return (
      <aside className="space-y-4" data-testid="intake-rail" aria-label="Intake summary">
        <RailCard icon={ListChecks} color="#2563EB" title="Eligibility checks" testId="rail-eligibility">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Existing member mode: the eligibility rules are shown as information only when the member is saved.
          </p>
        </RailCard>
        <RailCard icon={Coins} color="#D9A021" title="Fees on approval" testId="rail-fees">
          <p className="text-xs text-slate-600 dark:text-slate-300">No fee invoice: historical payments are added on the Billing tab.</p>
        </RailCard>
        <RailCard icon={ArrowRightCircle} color="#2F9E44" title="Next after save" testId="rail-next">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Saved directly as a member with a member number SCCI-M-&lt;member since year&gt;-NNNN. No Committee or Board.
          </p>
        </RailCard>
      </aside>
    );
  }

  return (
    <aside className="space-y-4" data-testid="intake-rail" aria-label="Intake summary">
      <RailCard icon={ListChecks} color="#2563EB" title="Eligibility checks" testId="rail-eligibility">
        {application?.eligibilityChecks?.length ? (
          <div className="space-y-3">
            {/* The documents rule only knows the BR certificate; the full list below names every document. */}
            <EligibilityChecklist checks={application.eligibilityChecks.filter((c) => !application.checklist?.length || c.rule !== 'DOCS')} compact />
            {application.checklist?.length > 0 && (
              <ChecklistItems
                items={application.checklist.filter((i) => !['proposer', 'reasons', 'residence'].includes(i.key))}
                participantId={application.participantId}
                applicationId={application.id}
                testId="rail-checklist"
                // New Intake keeps a draft only; a submitted application is reopened on its own page.
                returnTo={status === 'Draft' ? '/intake/new' : `/applications/${application.id}?step=3`}
                idPrefix="rail-"
                compact
              />
            )}
            {submitHere && <SubmitForReview application={application} />}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            The rules are checked once the application is drafted in step 4. They are advice until the Eligibility decision,
            where an administrator can override a rule with a reason.
          </p>
        )}
      </RailCard>

      <RailCard icon={Coins} color="#D9A021" title="Fees on approval" testId="rail-fees">
        <FeesOnApproval category={application?.categoryApplied || selectedCategory || soleCategory(participantType)} />
      </RailCard>

      <RailCard icon={ArrowRightCircle} color="#2F9E44" title="Next after submit" testId="rail-next">
        <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
          {[
            'Eligibility is screened.',
            'The Membership Development Committee reviews the application.',
            'After the Committee approves, the Board of Directors decides.',
            'On Board approval the member number (SCCI-M) is assigned. No bill is created automatically.',
          ].map((t, i) => (
            <li key={t} className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2F9E44]/15 text-[10px] font-bold text-[#2F9E44]">
                {i + 1}
              </span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <BadgeCheck className="h-3.5 w-3.5 text-[#2563EB]" /> Until then the request number is the SCCI-A code.
        </p>
      </RailCard>
    </aside>
  );
}
