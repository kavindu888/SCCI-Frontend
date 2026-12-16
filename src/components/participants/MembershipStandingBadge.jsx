import React from 'react';
import { askedByStage } from '@/lib/approvalStages';
import { cn } from '@/lib/utils';
import { StatusPill } from '@/components/common/Chip';
import { humanize } from '@/lib/formatters';

/**
 * Resolves the precise membership standing of a participant.
 * Prevents club affiliates, applicants, and lapsed members from being lumped into a generic "Non-member".
 */
function resolveBaseStanding(p) {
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
    if (key === 'to_verify') {
      return {
        key: 'to_verify',
        label: memNo ? `Member #${memNo}` : 'Member',
        tag: 'To verify',
        subText: 'Existing member: the valid-until date is not on the old file',
        color: 'amber',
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

// P7d-2: board text format ("Application · In review") and the shared pill kind for each standing.
function pillFor(standing, p) {
  const application = p?.pendingApplication || p?.membershipApplications?.find((a) => a.status !== 'Approved' && a.status !== 'Rejected');
  const appStatus = application?.status;
  switch (standing.key) {
    case 'active_member': return { pillKind: 'member', pillText: standing.label };
    case 'renewal_overdue': return { pillKind: 'overdue', pillText: `${standing.label} · Overdue` };
    case 'to_verify': return { pillKind: 'overdue', pillText: `${standing.label} · To verify` };
    case 'club_affiliate': return { pillKind: 'affiliate', pillText: 'Club Affiliate' };
    case 'application_pending':
      if (standing.label === 'Application Not Submitted') return { pillKind: 'inReview', pillText: 'Application · Draft' };
      if (appStatus === 'CommitteeApproved') return { pillKind: 'recommended', pillText: 'Application · Recommended' };
      if (appStatus === 'NeedsMoreInformation') return { pillKind: 'pendingInfo', pillText: `Application · Pending info (${askedByStage(application)})` };
      return { pillKind: 'inReview', pillText: 'Application · In review' };
    default: return { pillKind: 'directory', pillText: 'Directory Contact' };
  }
}

export function resolveMembershipStanding(p) {
  const standing = resolveBaseStanding(p);
  return { ...standing, ...pillFor(standing, p) };
}

export default function MembershipStandingBadge({ participant, size = 'sm', showSubtext = false, className }) {
  const standing = resolveMembershipStanding(participant);
  return (
    <div className={cn('inline-flex flex-col items-start gap-0.5', className)}>
      <StatusPill kind={standing.pillKind} size={size === 'lg' ? 'lg' : 'md'} title={standing.subText} data-testid="standing-pill">
        {standing.pillText}
      </StatusPill>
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
    case 'to_verify':
      return { key: 'to_verify', text: 'Active member · to verify', detail: `Membership${suffix}: the valid-until date is not known. Enter it from the old file to set the standing.`, color: 'amber', standing };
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

const ACCOUNT_PILL = { rose: 'deactivated', emerald: 'member', amber: 'overdue', cyan: 'affiliate', yellow: 'inReview', slate: 'directory' };

export function AccountStateBadge({ participant, size = 'sm', testId = 'account-state', className }) {
  const state = resolveAccountState(participant);
  return (
    <StatusPill kind={ACCOUNT_PILL[state.color] || 'directory'} size={size === 'lg' ? 'lg' : 'md'} data-testid={testId} title={state.detail} className={className}>
      {state.text}
    </StatusPill>
  );
}
