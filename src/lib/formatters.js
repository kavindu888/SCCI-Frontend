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

// P7d-3: tone of the shared Chip per status enum (logo palette). Unlisted statuses are grey.
const BADGE_TONES = {
  Active: 'green',
  Paid: 'green',
  Eligible: 'green',
  Approved: 'green',
  Arrears: 'amber',
  UnderReview: 'amber',
  CommitteePending: 'amber',
  BoardPending: 'amber',
  NeedsMoreInformation: 'amber',
  Due: 'cyan',
  PendingActivation: 'cyan',
  Submitted: 'cyan',
  Small: 'blue',
  Medium: 'blue',
  Large: 'blue',
  ExtraLarge: 'blue',
  Alumni: 'blue',
  CommitteeApproved: 'blue',
  BoardApproved: 'blue',
  Overdue: 'red',
  Rejected: 'red',
  Expired: 'red',
  NotEligible: 'red',
  'Extra Large': 'blue',
};

export const badgeTone = (status) => BADGE_TONES[status] ?? 'grey';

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
