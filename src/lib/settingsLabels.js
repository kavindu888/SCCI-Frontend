// Part 5: ONE label map for every "Preview impact" and "Change history": the same words as on the forms, never code
// names or raw JSON.
import {
  ALERT_FIELDS, CHAMBER_FIELDS, LIFECYCLE_FIELDS, MEMBERSHIP_FIELDS, SCALE_FIELDS, SIGNATORY_FIELDS, YOUTH_FIELDS,
} from '@/components/settings/settingsFields';
import { formatDate } from '@/lib/formatters';

const SECTION_FIELDS = {
  Chamber: CHAMBER_FIELDS,
  Signatories: SIGNATORY_FIELDS,
  Membership: MEMBERSHIP_FIELDS,
  Lifecycle: LIFECYCLE_FIELDS,
  YouthClub: YOUTH_FIELDS,
  Scale: SCALE_FIELDS,
  Alerts: ALERT_FIELDS,
};

const FEE_LABELS = {
  entranceFee: 'Entrance fee',
  annualFee: 'Subscription',
  billingTenure: 'Billing tenure',
  isActive: 'Active',
  effectiveFrom: 'Effective from',
};

const FEE_CATEGORIES = {
  IndividualNormal: 'Individual (General Membership)',
  IndividualWomen: 'Individual (Women Entrepreneurs)',
  Corporate: 'Corporate Enterprise',
  Association: 'Trade Association & Guild',
  ApprovedAssociation: 'Approved Trade Association',
  YouthBusinessClub: 'Youth Business Club',
  WomensWing: "Women Entrepreneurs' Wing",
  DifferentlyAbledNetwork: 'Differently-Abled Business Network',
  LifeMember: 'Life Members Wing',
};

/** "PendingDeactivation" -> "Pending deactivation" */
export const words = (v) => {
  const s = String(v ?? '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const fieldFor = (section, path) => SECTION_FIELDS[section]?.find((f) => f.path === path);

/** A change of the fee table, "IndividualNormal 2026.entranceFee" -> { group: "… · 2026", label: "Entrance fee" }. */
export function feeChange(field) {
  const m = /^(\S+) (\d{4})\.(.+)$/.exec(String(field));
  if (!m) return null;
  return { category: FEE_CATEGORIES[m[1]] ?? words(m[1]), year: m[2], path: m[3], label: FEE_LABELS[m[3]] ?? words(m[3]) };
}

export function settingLabel(section, path) {
  const key = String(path ?? '');
  if (section === 'Fees') return feeChange(key)?.label ?? words(key);
  const sector = /^sectorGroups\.(.+)$/.exec(key);
  if (sector) return `Group of the sector "${sector[1]}"`;
  const threshold = /^thresholds\.(\w+)\.(\w+)\.(\w+)$/.exec(key);
  if (threshold) {
    const [, group, tier, what] = threshold;
    return `${group}, ${words(tier)}: ${what === 'maxEmployees' ? 'employees up to' : 'turnover up to (LKR Mn)'}`;
  }
  return fieldFor(section, key)?.label ?? words(key.split(/[.[\]]/).filter(Boolean).pop() ?? key);
}

const parse = (raw) => {
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return raw; // a summary such as "(2048 characters)"
  }
};

/** A stored old / new value (JSON text from the API) in plain words. */
export function settingValue(section, path, raw) {
  const v = parse(raw);
  if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) return 'not set';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.join(', ');
  const key = section === 'Fees' ? (feeChange(path)?.path ?? path) : path;
  if (typeof v === 'number') return section === 'Fees' ? v.toLocaleString('en-LK') : String(v);
  const text = String(v);
  if (/^\(\d+ characters\)$/.test(text) || text.startsWith('data:')) return 'an image';
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return formatDate(text);
  const option = fieldFor(section, key)?.options?.find((o) => (o?.value ?? o) === text);
  if (option) return option.label ?? option;
  return text;
}
