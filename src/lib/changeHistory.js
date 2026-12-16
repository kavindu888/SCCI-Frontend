import { formatDate, formatDateTime } from '@/lib/formatters';

// Plain-words change history: the API stores the property name ("Display Name", "Is Manual Scale Override"); people see
// "Name", "Manual size". Technical fields are hidden.

// Names are compared without spaces and lower-case, so "Display Name" and "DisplayName" both match.
const key = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

const LABELS = {
  displayname: 'Name', name: 'Name', registeredname: 'Registered name', nic: 'NIC', identifier: 'NIC / registration number',
  registrationno: 'Registration number', mobile: 'Mobile number', whatsappor: 'WhatsApp / Viber', whatsapporviber: 'WhatsApp / Viber',
  telephone: 'Telephone', email: 'Email address', address: 'Address', district: 'District', dsdivision: 'DS division', gndivision: 'GN division',
  website: 'Website', socialmedia: 'Social media', dateofbirth: 'Date of birth', gender: 'Gender', maritalstatus: 'Marital status',
  title: 'Title', nameinitials: 'Name with initials', nameWithInitials: 'Name with initials', namewithinitials: 'Name with initials',
  spousename: 'Spouse name', spousecontact: 'Spouse contact', incorporationdate: 'Incorporation date', legalstatus: 'Legal status',
  corporateform: 'Legal status', brandname: 'Brand name', businessname: 'Business name', businessregistrationno: 'Business registration number',
  registrationdate: 'Registration date', establishmentdate: 'Establishment date', sector: 'Sector', subsector: 'Sub-sector',
  mainproducts: 'Main products', sizecategory: 'Business size', ismanualscaleoverride: 'Manual size', scaleoverridereason: 'Reason for manual size',
  annualturnover: 'Annual turnover', permanentmale: 'Permanent employees (male)', permanentfemale: 'Permanent employees (female)',
  temporarymale: 'Temporary employees (male)', temporaryfemale: 'Temporary employees (female)', isprimary: 'Main business', isfuture: 'Proposed business',
  role: 'Role', designation: 'Designation', isactive: 'Active', membershipno: 'Member number', oldmembershipno: 'Old paper number',
  paperfilereference: 'File reference', membersince: 'Member since', validuntil: 'Valid until', category: 'Category',
  communicationmethod: 'Communication method', language: 'Language', gnofficer: 'GN officer',
};

const HIDDEN = new Set(['id', 'participantid', 'memberid', 'businessprofileid', 'classifiedat', 'scaleoverrideby', 'scaleoverrideat', 'version',
  'isdemo', 'updatedat', 'createdat', 'entrymode', 'chamberroles', 'rowversion', 'sizerulesversion', 'classificationversion', 'sortorder']);

/** "Business (Acme): Annual Turnover" -> { area: 'Business (Acme)', name: 'Annual turnover', hidden: false } */
export function describeField(field) {
  const raw = String(field ?? '');
  const m = /^((?:Business|Representative) \([^)]*\)): (.*)$/.exec(raw);
  const area = m ? m[1] : '';
  const prop = m ? m[2] : raw;
  const k = key(prop);
  const name = LABELS[k] ?? prop.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^\w/, (c) => c.toUpperCase()).replace(/\bid\b/i, '').trim();
  const hidden = HIDDEN.has(k) || /id$/.test(k) && k.length > 2 && !LABELS[k];
  return { area, name: area ? `${area}: ${name}` : name, hidden };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/;

/** A stored old / new value in plain words: Yes / No, dd/MM/yyyy dates, "(empty)". */
export function describeValue(value) {
  if (value == null || value === '') return '(empty)';
  const v = String(value);
  if (/^true$/i.test(v)) return 'Yes';
  if (/^false$/i.test(v)) return 'No';
  if (ISO_DATE.test(v)) return formatDate(v);
  if (ISO_DATE_TIME.test(v)) return formatDateTime(v.replace(' ', 'T'));
  return v;
}
