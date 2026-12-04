// P4c-2 / P4c-3: option lists of the client registration form. Same values as the API (Services/ClientFormFields.cs).

const opts = (pairs) => pairs.map(([value, label]) => ({ value, label: label ?? value }));

export const INDIVIDUAL_DISTRICTS = ['Ratnapura', 'Kegalle'];

export const REGISTRATION_TYPES = opts([
  ['Sole', 'Sole proprietorship'],
  ['Partnership', 'Partnership'],
  ['PrivateLimited', 'Private limited (Pvt Ltd)'],
  ['PLC', 'Public limited (PLC)'],
  ['Cooperative', 'Cooperative'],
  ['Other', 'Other'],
]);

export const CORPORATE_FORMS = opts([
  ['Corporate', 'Corporate'],
  ['Institutional', 'Institutional'],
  ['AssociateCorporate', 'Associate Corporate'],
]);

export const ORGANISATION_TYPES = opts([
  ['PrivateCompany', 'Private company'],
  ['PublicCompany', 'Public company'],
  ['GovernmentInstitution', 'Government Institution'],
  ['StateOwnedEnterprise', 'State-Owned Enterprise (SOE)'],
  ['Cooperative', 'Cooperative'],
  ['TradeAssociation', 'Trade Association'],
  ['NGO', 'NGO'],
  ['Other', 'Other'],
]);

export const ENTREPRENEUR_CATEGORIES = opts([
  ['MicroEnterprise', 'Micro Enterprise'],
  ['SmallEnterprise', 'Small Enterprise'],
  ['MediumEnterprise', 'Medium Enterprise'],
  ['LargeEnterprise', 'Large Enterprise'],
  ['ExtraLargeEnterprise', 'Extra Large Enterprise'],
  ['Corporate', 'Corporate'],
  ['Life', 'Life'],
  ['YoungEntrepreneur', 'Young Entrepreneur'],
  ['WomenEntrepreneur', 'Women Entrepreneur'],
]);

export const SECTORS = [
  'Agriculture & Plantation',
  'Food & Beverage Processing',
  'Manufacturing & Industry',
  'Mining & Gemmology',
  'Gems & Jewellery Trade',
  'Construction & Real Estate',
  'Tourism & Hospitality',
  'Wholesale & Retail Trade',
  'Import & Export',
  'ICT & Digital Services',
  'Financial & Professional Services',
  'Healthcare & Wellness',
  'Education & Training',
  'Transport & Logistics',
  'Textiles & Apparel',
];

export const BUSINESS_CHALLENGES = opts([
  ['Access to finance'], ['Marketing & market access'], ['Raw materials'], ['Skilled labour'], ['Technology'],
  ['Regulations & licensing'], ['Export procedures'], ['Energy costs'],
]);

export const SERVICES_REQUIRED = opts([
  ['Training & workshops'], ['Trade fairs & exhibitions'], ['Business networking'], ['Export promotion'],
  ['Certificates of origin'], ['Advisory & consultancy'], ['Access to finance'], ['Policy advocacy'],
]);

export const COMMITTEE_INTERESTS = opts([
  ['Women Entrepreneurs Wing'], ['Youth Business Club'], ['Trade Fair Committee'], ['Foreign Tour Committee'],
  ['CSR & Community Committee'], ['Export Development Committee'], ['Gem & Jewellery Committee'],
]);

export const COMMUNICATION_LANGUAGES = ['Sinhala', 'Tamil', 'English'];
export const COMMUNICATION_METHODS = ['Phone', 'Email', 'WhatsApp', 'SMS', 'Letter'];
export const MAJOR_MARKETS = opts([['Local'], ['Regional'], ['Export']]);

export const MAIN_CONTACT_ROLE = 'MainContact';

/** Age in whole years from a YYYY-MM-DD date of birth (shown, never stored). */
export function ageFrom(dateOfBirth, today = new Date()) {
  if (!dateOfBirth) return null;
  const dob = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age -= 1;
  return age >= 0 ? age : null;
}

/** profileDetails without empty answers. */
export function cleanDetails(details) {
  const out = {};
  for (const [key, value] of Object.entries(details ?? {})) {
    if (Array.isArray(value) ? value.length > 0 : value != null && String(value).trim() !== '') {
      out[key] = Array.isArray(value) ? value : String(value).trim();
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
