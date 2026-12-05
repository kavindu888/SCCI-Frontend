import { format } from 'date-fns';

// "IndividualNormal" / "Ordinary" -> "General Membership", "Corporate" -> "Corporate / Corporation Membership"
export const humanize = (value) => {
  if (!value) return '';
  if (value === 'IndividualNormal' || value === 'Ordinary' || value === 'General') return 'General Membership';
  if (value === 'Corporate') return 'Corporate Enterprise';
  if (value === 'IndividualWomen') return 'Women Entrepreneur (General)';
  if (value === 'Individual') return 'Individual Profile';
  if (value === 'Organisation' || value === 'Organization') return 'Organisation';
  if (value === 'EntranceFee') return 'Chamber Membership Entrance Fee';
  if (value === 'AnnualFee') return 'Chamber Membership Annual Subscription';
  if (value === 'YouthBusinessClubEntranceFee') return 'Youth Business Club Entrance Fee';
  if (value === 'YouthBusinessClubSubscription') return 'Youth Business Club Annual Subscription';
  if (value === 'WomensWingEntranceFee') return "Women Entrepreneurs' Wing Entrance Fee";
  if (value === 'WomensWingSubscription') return "Women Entrepreneurs' Wing Annual Subscription";
  if (value === 'DifferentlyAbledNetworkEntranceFee') return 'Differently-Abled Network Entrance Fee';
  if (value === 'DifferentlyAbledNetworkSubscription') return 'Differently-Abled Network Annual Subscription';
  if (value === 'LifeMemberEntranceFee') return 'Life Members Wing Enrolment Fee';
  if (value === 'LifeMemberSubscription') return 'Life Members Wing Annual Subscription';
  return value.replace(/([a-z])([A-Z])/g, '$1 $2');
};

export const formatCategory = (category) => {
  if (!category) return '';
  if (category === 'Individual' || category === 'IndividualNormal' || category === 'Ordinary' || category === 'General') return 'General Membership';
  if (category === 'Corporate' || category === 'Organisation' || category === 'Organization') return 'Corporate / Corporation Membership';
  if (category === 'IndividualWomen') return 'Women Entrepreneur (General)';
  if (category === 'Association') return 'Association';
  if (category === 'ApprovedAssociation') return 'Approved Association';
  if (category === 'LifeMember') return 'Life Member';
  if (category === 'YouthBusinessClub') return 'Youth Business Club';
  if (category === 'DifferentlyAbled') return 'Differently Abled Enterprise';
  return humanize(category);
};

export function formatCurrency(amount) {
  const n = Number(amount ?? 0);
  return new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', minimumFractionDigits: 2 }).format(n);
}

// The API returns DATEONLY as 'YYYY-MM-DD'. `new Date('2026-09-30')` parses as UTC midnight and can shift
// the day in negative-offset timezones, so build a LOCAL date from the parts instead.
export function formatDate(dateOnly) {
  if (!dateOnly) return '-';
  const [y, m, d] = String(dateOnly).slice(0, 10).split('-').map(Number);
  return format(new Date(y, m - 1, d), 'dd MMM yyyy');
}

// Full date and time formatting (e.g. "05 Nov 2026, 03:45 PM")
export function formatDateTime(isoString) {
  if (!isoString) return '-';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return String(isoString);
    return format(d, 'dd MMM yyyy, hh:mm a');
  } catch {
    return String(isoString);
  }
}

// Local calendar date as YYYY-MM-DD, for default values in date inputs.
export const todayDateOnly = () => format(new Date(), 'yyyy-MM-dd');

// Formats the duration between two dates (e.g. "1 Year, 3 Months" or "Joined recently")
export function formatDuration(startDateStr, endDateStr = null) {
  if (!startDateStr) return '';
  try {
    const start = new Date(startDateStr);
    const end = endDateStr ? new Date(endDateStr) : new Date();
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return '';

    const diffMonths = Math.max(0, (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30.4375));
    const years = Math.floor(diffMonths / 12);
    const months = Math.floor(diffMonths % 12);

    if (years > 0 && months > 0) return `${years} Year${years > 1 ? 's' : ''}, ${months} Month${months > 1 ? 's' : ''}`;
    if (years > 0) return `${years} Year${years > 1 ? 's' : ''}`;
    if (months > 0) return `${months} Month${months > 1 ? 's' : ''}`;
    return 'Joined recently';
  } catch {
    return '';
  }
}

// Drops '' / null / undefined so optional form fields are omitted (the API rejects empty strings for
// dates and enums).
export function omitEmpty(values) {
  return Object.fromEntries(
    Object.entries(values).filter(([, v]) => v !== '' && v !== null && v !== undefined && !Number.isNaN(v)),
  );
}

// shadcn <Badge> variant classes per status. One map for every status enum in the app.
const BADGE_COLORS = {
  // Member.status
  Active: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 dark:shadow-[0_0_8px_rgba(16,185,129,0.15)]',
  Arrears: 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 dark:shadow-[0_0_8px_rgba(245,158,11,0.15)]',
  Closed: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/15 dark:text-slate-400 dark:border-slate-500/25',
  PendingActivation: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30 dark:shadow-[0_0_8px_rgba(14,165,233,0.15)]',
  Inactive: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/15 dark:text-slate-400 dark:border-slate-500/25',
  // Payment.status
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 dark:shadow-[0_0_8px_rgba(16,185,129,0.15)]',
  Due: 'bg-cyan-50 text-cyan-800 border-cyan-300 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30 dark:shadow-[0_0_8px_rgba(0,245,212,0.15)]',
  Overdue: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 dark:shadow-[0_0_8px_rgba(244,63,94,0.15)]',
  // Application.status
  Draft: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/15 dark:text-slate-400 dark:border-slate-500/25',
  Submitted: 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30 dark:shadow-[0_0_8px_rgba(14,165,233,0.15)]',
  UnderReview: 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 dark:shadow-[0_0_8px_rgba(245,158,11,0.15)]',
  CommitteePending: 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 dark:shadow-[0_0_8px_rgba(245,158,11,0.15)]',
  BoardPending: 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 dark:shadow-[0_0_8px_rgba(245,158,11,0.15)]',
  CommitteeApproved: 'bg-teal-50 text-teal-800 border-teal-300 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30 dark:shadow-[0_0_8px_rgba(20,184,166,0.15)]',
  BoardApproved: 'bg-teal-50 text-teal-800 border-teal-300 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30 dark:shadow-[0_0_8px_rgba(20,184,166,0.15)]',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 dark:shadow-[0_0_8px_rgba(16,185,129,0.15)]',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 dark:shadow-[0_0_8px_rgba(244,63,94,0.15)]',
  // Business size
  Small: 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  Medium: 'bg-violet-50 text-violet-800 border-violet-300 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
  Large: 'bg-indigo-50 text-indigo-800 border-indigo-300 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  'Extra Large': 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-300 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-500/30',
  ExtraLarge: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-300 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-500/30',
  Alumni: 'bg-purple-50 text-purple-800 border-purple-300 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
  Expired: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  // Approval decisions / eligibility
  Eligible: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  NotEligible: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  Pending: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/15 dark:text-slate-400 dark:border-slate-500/25',
  NeedsMoreInformation: 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
};

// Application statuses as the chamber names them (Phase 4). Older stored values map onto the same labels.
export const APPLICATION_STATUS_LABELS = {
  Draft: 'Draft',
  Submitted: 'Under review',
  UnderReview: 'Under review',
  CommitteePending: 'Under review',
  NeedsMoreInformation: 'Pending further information',
  CommitteeApproved: 'Committee approved',
  BoardPending: 'Committee approved',
  BoardApproved: 'Board approved',
  Approved: 'Board approved',
  Rejected: 'Not approved',
};

export const applicationStatusLabel = (status) => APPLICATION_STATUS_LABELS[status] ?? humanize(status);

export const badgeClass = (status) => BADGE_COLORS[status] ?? 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/15 dark:text-slate-400 dark:border-slate-500/25';

/** P6: the request number of an application: the applicant's SCCI-A-YYYY-NNNN code, given at intake. */
export const applicationRequestNo = (application) =>
  application?.requestNo || application?.participant?.scciCode || null;

/** P6: the member number, shown ONLY after Board approval (status Approved and a resulting member number). */
export const applicationMemberNo = (application) =>
  (application?.status === 'Approved' || application?.status === 'BoardApproved') &&
  /^SCCI-M-/.test(application?.resultingMembershipNo || '')
    ? application.resultingMembershipNo
    : null;

/**
 * The number to show for a membership application (P6 member number rule):
 * - Draft, Under review, Pending further information, Committee approved and Not approved: the request number
 *   SCCI-A-YYYY-NNNN only. A participant's other numbers (e.g. a club affiliate reference) are never used.
 * - Board approved: the member number SCCI-M-YYYY-NNNN generated at that approval.
 */
export function getApplicationTrackingId(application) {
  const requestNo = applicationRequestNo(application);
  const memberNo = applicationMemberNo(application);
  if (memberNo) return { type: 'member', label: 'MEMBER NO', id: memberNo, requestNo };
  return { type: 'request', label: 'REQUEST NO', id: requestNo || 'Not assigned', requestNo };
}
