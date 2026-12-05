import React from 'react';
import { Award, AlertCircle, Sparkles, Clock, User, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { humanize } from '@/lib/formatters';

/**
 * Resolves the precise membership standing of a participant.
 * Prevents club affiliates, applicants, and lapsed members from being lumped into a generic "Non-member".
 */
export function resolveMembershipStanding(p) {
  if (!p) return { key: 'directory_contact', label: 'Directory Contact', color: 'slate' };

  // 1. Backend calculated key if available
  if (p.membershipStandingKey) {
    const key = p.membershipStandingKey;
    const member = p.member || p.Member;
    const memNo = member?.membershipNo;
    const wingName = p.wingEnrollments?.[0]?.wingType ? humanize(p.wingEnrollments[0].wingType) : 'Specialized Club';

    if (key === 'active_member') {
      return {
        key: 'active_member',
        label: memNo ? `Member #${memNo}` : 'Active Member',
        tag: 'Active Member',
        subText: member?.category ? humanize(member.category) : 'Full Member',
        color: 'emerald',
        isMember: true,
      };
    }
    if (key === 'renewal_overdue') {
      return {
        key: 'renewal_overdue',
        label: memNo ? `Member #${memNo}` : 'Member',
        tag: 'Renewal Due',
        subText: 'Annual Subscription Renewal Overdue',
        color: 'amber',
        isMember: true,
        isOverdue: true,
      };
    }
    if (key === 'club_affiliate') {
      return {
        key: 'club_affiliate',
        label: 'Club Affiliate',
        tag: `${wingName} Affiliate`,
        subText: `${wingName} Affiliate Roster`,
        color: 'cyan',
        isAffiliate: true,
      };
    }
    if (key === 'application_pending') {
      const appStatus = p.pendingApplication?.status || 'Pending';
      // A draft has not been submitted yet, so it is not "in review".
      const isDraft = appStatus === 'Draft';
      return {
        key: 'application_pending',
        label: isDraft ? 'Application Not Submitted' : 'Application In Review',
        tag: isDraft ? 'Intake: Draft (not submitted)' : `Intake: ${humanize(appStatus)}`,
        subText: isDraft ? 'Application drafted, not submitted yet' : `Application Under Review (${humanize(appStatus)})`,
        color: 'yellow',
        isPendingApp: true,
      };
    }
    return {
      key: 'directory_contact',
      label: 'Directory Contact',
      tag: 'Directory Contact',
      subText: 'General Non-Member Directory Contact',
      color: 'slate',
      isDirectoryContact: true,
    };
  }

  // 2. Fallback heuristic for objects lacking membershipStandingKey
  const member = p.member || p.Member;
  const isMemberRole = Boolean(member && (member.role === 'Member' || (!member.role && p.isMember)));

  if (isMemberRole) {
    const now = new Date();
    const validUntil = member.validUntil ? new Date(member.validUntil) : null;
    const isExpired = validUntil && validUntil < now;
    const isOverdue = p.isOverdue || isExpired || member.status === 'Lapsed' || member.status === 'Suspended' || member.status === 'Overdue';

    if (isOverdue) {
      return {
        key: 'renewal_overdue',
        label: member.membershipNo ? `Member #${member.membershipNo}` : 'Member',
        tag: 'Renewal Due',
        subText: 'Annual Subscription Renewal Overdue',
        color: 'amber',
        isMember: true,
        isOverdue: true,
      };
    }

    return {
      key: 'active_member',
      label: member.membershipNo ? `Member #${member.membershipNo}` : 'Active Member',
      tag: 'Active Member',
      subText: member.category ? humanize(member.category) : 'Full Member',
      color: 'emerald',
      isMember: true,
    };
  }

  const isAffiliate = p.isAffiliate || (p.wingEnrollments?.length > 0);
  if (isAffiliate) {
    const wingName = p.wingEnrollments?.[0]?.wingType ? humanize(p.wingEnrollments[0].wingType) : 'Specialized Club';
    return {
      key: 'club_affiliate',
      label: 'Club Affiliate',
      tag: `${wingName} Affiliate`,
      subText: `${wingName} Affiliate Roster`,
      color: 'cyan',
      isAffiliate: true,
    };
  }

  const pendingApp = p.pendingApplication || p.membershipApplications?.find((a) => a.status !== 'Approved' && a.status !== 'Rejected');
  if (pendingApp) {
    const isDraft = pendingApp.status === 'Draft';
    return {
      key: 'application_pending',
      label: isDraft ? 'Application Not Submitted' : 'Application In Review',
      tag: isDraft ? 'Intake: Draft (not submitted)' : `Intake: ${humanize(pendingApp.status || 'Pending')}`,
      subText: isDraft ? 'Application drafted, not submitted yet' : `Application Under Review (${humanize(pendingApp.status || 'Pending')})`,
      color: 'yellow',
      isPendingApp: true,
    };
  }

  return {
    key: 'directory_contact',
    label: 'Directory Contact',
    tag: 'Directory Contact',
    subText: 'General Non-Member Directory Contact',
    color: 'slate',
    isDirectoryContact: true,
  };
}

export default function MembershipStandingBadge({ participant, size = 'sm', showSubtext = false, className }) {
  const standing = resolveMembershipStanding(participant);

  const sizeClasses = size === 'lg' ? 'px-3 py-1 text-xs gap-1.5' : 'px-2.5 py-0.5 text-xs gap-1';

  let colorClasses = '';
  let Icon = User;

  switch (standing.color) {
    case 'emerald':
      colorClasses = 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 shadow-xs';
      Icon = Award;
      break;
    case 'amber':
      colorClasses = 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 shadow-xs';
      Icon = AlertCircle;
      break;
    case 'cyan':
      colorClasses = 'border-cyan-300 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300 shadow-xs';
      Icon = Sparkles;
      break;
    case 'yellow':
      colorClasses = 'border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-950/40 text-yellow-800 dark:text-yellow-300 shadow-xs';
      Icon = Clock;
      break;
    default:
      colorClasses = 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400';
      Icon = User;
      break;
  }

  return (
    <div className={cn('inline-flex flex-col items-start gap-0.5', className)}>
      <span
        className={cn(
          'inline-flex items-center rounded-full border font-semibold tracking-wide shrink-0 transition-colors',
          sizeClasses,
          colorClasses
        )}
        title={standing.subText}
      >
        <Icon className={cn('shrink-0', size === 'lg' ? 'h-3.5 w-3.5' : 'h-3 w-3')} />
        <span>{standing.label}</span>
        {standing.isOverdue && (
          <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-200/80 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200">
            Overdue
          </span>
        )}
      </span>
      {showSubtext && (
        <span className="text-[10px] text-slate-500 dark:text-slate-400">
          {standing.subText}
        </span>
      )}
    </div>
  );
}

/**
 * P4c-6: one state for the account and its membership, so the header and the Membership tab always agree.
 * A deactivated account is "Deactivated" whatever its membership; an active member whose renewal is overdue is
 * "Active member · renewal overdue" (one state, not "Active" next to "Overdue").
 */
export function resolveAccountState(p) {
  const standing = resolveMembershipStanding(p);
  if (p?.isActive === false) {
    return { key: 'deactivated', text: 'Deactivated', detail: 'Account deactivated. Activate it to restore the membership standing.', color: 'rose', standing };
  }
  const memNo = (p?.member || p?.Member)?.membershipNo;
  const suffix = memNo ? ` (${memNo})` : '';
  switch (standing.key) {
    case 'active_member':
      return { key: 'active_member', text: 'Active member', detail: `Membership${suffix} in good standing.`, color: 'emerald', standing };
    case 'renewal_overdue': {
      // P5-3: the text follows the member status the lifecycle engine keeps (Grace, Arrears, Pending deactivation).
      const status = (p?.member || p?.Member)?.status;
      if (status === 'Grace')
        return { key: 'renewal_overdue', text: 'Active member · in grace period', detail: `Membership${suffix} has expired and is in the grace period.`, color: 'amber', standing };
      if (status === 'PendingDeactivation')
        return { key: 'renewal_overdue', text: 'Active member · pending deactivation', detail: `Membership${suffix} is unpaid and waits for an admin to confirm its deactivation.`, color: 'amber', standing };
      return { key: 'renewal_overdue', text: 'Active member · in arrears', detail: `Membership${suffix} renewal or subscription is overdue.`, color: 'amber', standing };
    }
    case 'club_affiliate':
      return { key: 'club_affiliate', text: 'Active · club affiliate', detail: standing.subText, color: 'cyan', standing };
    case 'application_pending':
      return {
        key: 'application_pending',
        text: standing.label === 'Application Not Submitted' ? 'Active · application not submitted' : 'Active · application in review',
        detail: standing.subText,
        color: 'yellow',
        standing,
      };
    default:
      return { key: 'directory_contact', text: 'Active · not a member', detail: standing.subText, color: 'slate', standing };
  }
}

const ACCOUNT_COLORS = {
  rose: 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300',
  emerald: 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
  amber: 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300',
  cyan: 'border-cyan-300 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300',
  yellow: 'border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-950/40 text-yellow-800 dark:text-yellow-300',
  slate: 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
};

export function AccountStateBadge({ participant, size = 'sm', testId = 'account-state', className }) {
  const state = resolveAccountState(participant);
  const Icon = { rose: AlertCircle, emerald: Award, amber: AlertCircle, cyan: Sparkles, yellow: Clock }[state.color] || ShieldCheck;
  return (
    <span
      data-testid={testId}
      title={state.detail}
      className={cn(
        'inline-flex items-center rounded-full border font-semibold tracking-wide shrink-0',
        size === 'lg' ? 'px-3 py-1 text-xs gap-1.5' : 'px-2.5 py-0.5 text-xs gap-1',
        ACCOUNT_COLORS[state.color],
        className,
      )}
    >
      <Icon className={cn('shrink-0', size === 'lg' ? 'h-3.5 w-3.5' : 'h-3 w-3')} aria-hidden />
      <span>{state.text}</span>
    </span>
  );
}
