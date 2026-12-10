import { SRI_LANKA_DISTRICTS } from '@/lib/enums';
// P5-1: the fields of each settings section, as the Admin Settings page shows them. Values and limits are checked by
// the API (per field); min/max here only guide the input.

export const CHAMBER_FIELDS = [
  { path: 'name', label: 'Chamber registered name', wide: true },
  { path: 'shortName', label: 'Short name (e.g. on headers)' },
  { path: 'province', label: 'Province / region' },
  { path: 'legalStatus', label: 'Legal status', wide: true },
  { path: 'headOffice', label: 'Head office address', type: 'textarea', wide: true },
  { path: 'hotline', label: 'Hotline' },
  { path: 'email', label: 'General email', type: 'email' },
  { path: 'website', label: 'Website', type: 'url', placeholder: 'https://' },
  { path: 'loginText', label: 'Text on the login page', type: 'textarea', wide: true },
];

export const chamberWarning = (v) =>
  !v?.name?.trim()
    ? 'The chamber details are not configured. Certificates, data sheets and report headers show no chamber name until they are entered.'
    : null;

export const SIGNATORY_FIELDS = [
  { heading: 'Signatory 1' },
  { path: 'signatories[0].name', label: 'Name (signatory 1)' },
  { path: 'signatories[0].title', label: 'Title (signatory 1)' },
  { path: 'signatories[0].signature', label: 'Signature image (signatory 1)', type: 'image', wide: true },
  { heading: 'Signatory 2' },
  { path: 'signatories[1].name', label: 'Name (signatory 2)' },
  { path: 'signatories[1].title', label: 'Title (signatory 2)' },
  { path: 'signatories[1].signature', label: 'Signature image (signatory 2)', type: 'image', wide: true },
  { heading: 'Seal' },
  { path: 'seal', label: 'Chamber seal', type: 'image', wide: true },
];

export const signatoriesWarning = (v) =>
  !(v?.signatories || []).some((s) => s?.name?.trim())
    ? 'No signatory is configured. Certificates and reports are printed without names or signatures until they are entered.'
    : null;

export const MEMBERSHIP_FIELDS = [
  { path: 'defaultValidityYears', label: 'Membership validity (years)', type: 'number', min: 1, max: 10 },
  { path: 'lifeMemberMinYears', label: 'Years of membership before Life Membership', type: 'number', min: 0, max: 50 },
  {
    path: 'sabaragamuwaDistricts',
    label: 'Districts counted as Sabaragamuwa (for the residence warning only)',
    type: 'multiselect',
    options: SRI_LANKA_DISTRICTS,
    wide: true,
    help: 'Applicants from other districts can still be registered. Only a warning is shown, nothing is blocked.',
  },
];

export const LIFECYCLE_FIELDS = [
  { path: 'gracePeriodDays', label: 'Grace period after expiry (days)', type: 'number', min: 0, max: 365 },
  { path: 'graceKeepsMemberBenefits', label: 'Members keep their benefits during the grace period', type: 'boolean' },
  { path: 'deactivateAfterYearsUnpaid', label: 'Deactivate after unpaid years', type: 'number', min: 1, max: 10 },
  {
    path: 'deactivationMode',
    label: 'Deactivation',
    type: 'select',
    options: [
      { value: 'RequireAdminConfirmation', label: 'An administrator confirms each deactivation' },
      { value: 'Automatic', label: 'Automatic' },
    ],
  },
  {
    path: 'reactivationRule',
    label: 'Reactivation rule',
    type: 'select',
    options: [
      { value: 'PayAllArrears', label: 'Pay all arrears' },
      { value: 'PayCurrentYearOnly', label: 'Pay the current year only' },
      { value: 'AdminWaiver', label: 'Administrator waiver (with a reason)' },
    ],
  },
  {
    path: 'renewalAnchor',
    label: 'A renewal runs',
    type: 'select',
    options: [
      { value: 'FromPreviousExpiry', label: 'From the previous expiry date' },
      { value: 'FromPaymentDate', label: 'From the payment date' },
    ],
  },
  { path: 'expiryAlertDays', label: 'Expiry alert (days before)', type: 'number', min: 0, max: 365 },
  { path: 'annualBillingEnabled', label: 'Bill the annual fee every year', type: 'boolean' },
  { path: 'allowDeleteOnlyWhenDeactivated', label: 'Allow deleting a record only when it is deactivated', type: 'boolean' },
];

export const YOUTH_FIELDS = [
  { path: 'minAge', label: 'Minimum age', type: 'number', min: 10, max: 60 },
  { path: 'maxAge', label: 'Maximum age', type: 'number', min: 15, max: 80 },
  { path: 'nearAgeOutAlertDays', label: 'Alert before age-out (days)', type: 'number', min: 0, max: 730 },
  {
    path: 'onAgeOut',
    label: 'On age-out',
    type: 'select',
    options: [
      { value: 'MoveToAlumni', label: 'Move to Alumni' },
      { value: 'FlagOnly', label: 'Flag only' },
    ],
  },
];

export const YOUTH_COUNT_LABELS = {
  activeYouthMembers: 'Active Youth Club members',
  outsideAgeRange: 'Outside the new age range',
  newlyOutsideAgeRange: 'Newly outside the age range',
  overMaximumAge: 'Over the maximum age (moved or flagged at the next lifecycle run)',
  newlyOverMaximumAge: 'Newly over the maximum age',
};

export const LIFECYCLE_COUNT_LABELS = {
  statusChangesNextRun: 'Members the next lifecycle run would move',
  changedByThisEdit: 'Moved differently because of this change',
  toGrace: 'To Grace',
  toArrears: 'To Arrears',
  toPendingDeactivation: 'To Pending deactivation',
  toDeactivated: 'To Deactivated',
  expiringWithinWindow: 'Members whose validity ends within the renewal window',
  newlyInExpiryWindow: 'Newly inside the renewal window',
};

export const ALERT_FIELDS = [
  { path: 'showExpiryAlerts', label: 'Show expiry alerts on the dashboard', type: 'boolean' },
  { path: 'showArrearsAlerts', label: 'Show arrears alerts on the dashboard', type: 'boolean' },
  { path: 'showYouthAgeOutAlerts', label: 'Show Youth Club age-out alerts on the dashboard', type: 'boolean' },
  { path: 'staleApplicationDays', label: 'Flag applications waiting longer than (days)', type: 'number', min: 1, max: 365 },
];

// Enterprise Scale thresholds.
const SCALE_GROUPS = ['Manufacturing', 'Services', 'Trading'];
const LIMIT_TIERS = [
  ['micro', 'Micro'],
  ['small', 'Small'],
  ['medium', 'Medium'],
  ['large', 'Large'],
];
const RULES = [
  { value: 'HigherOf', label: 'Higher of the two: the larger tier of turnover and employees counts' },
  { value: 'LowerOf', label: 'Lower of the two: the smaller tier of turnover and employees counts' },
  { value: 'TurnoverPrevails', label: 'Turnover prevails: turnover decides; employees only when turnover is unknown' },
];

export const SCALE_FIELDS = [
  { path: 'criteriaRule', label: 'Criteria rule', type: 'select', options: RULES, wide: true,
    help: 'Each business gets a tier from its turnover and a tier from its employees; this rule decides which one counts.' },
  { path: 'defaultGroup', label: 'Group for a sector not in the table', type: 'select', options: SCALE_GROUPS },
  { path: 'toBeConfirmed', label: 'Values are the national SME framework defaults, to be confirmed by the chamber', type: 'boolean' },
  ...SCALE_GROUPS.flatMap((g) => [
    { heading: `${g}: upper limits per tier (above Large is Extra Large)` },
    ...LIMIT_TIERS.flatMap(([key, label]) => [
      { path: `thresholds.${g}.${key}.maxTurnoverMillions`, label: `${label}: turnover up to (LKR Mn)`, type: 'number', min: 0, step: 0.01 },
      { path: `thresholds.${g}.${key}.maxEmployees`, label: `${label}: employees up to`, type: 'number', min: 1 },
    ]),
  ]),
];
