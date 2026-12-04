// Mirrors the backend's src/models/enums.js. Values are PascalCase strings, exactly as the API sends them.
export const MEMBER_CATEGORIES = [
  'IndividualNormal',
  'IndividualWomen',
  'Corporate',
  'Association',
  'ApprovedAssociation',
  'LifeMember',
  'YouthBusinessClub',
  'DifferentlyAbled',
];

// Phase 3: Core categories for Application Category Selection (Special Wings are handled via Step 3 Wings)
export const CORE_MEMBER_CATEGORIES = [
  'IndividualNormal',
  'IndividualWomen',
  'Corporate',
  'Association',
  'ApprovedAssociation',
];

// P4b-8 (client rule, also enforced by the API): the membership categories each participant type may apply for.
export const CATEGORY_LABELS = {
  IndividualNormal: 'General Membership',
  IndividualWomen: 'Women Entrepreneur',
  Corporate: 'Corporate Enterprise',
  Association: 'Association',
  ApprovedAssociation: 'Approved Association',
};
const CATEGORIES_BY_PARTICIPANT_TYPE = {
  Individual: ['IndividualNormal', 'IndividualWomen'],
  Organisation: ['Corporate'],
  Organization: ['Corporate'],
  Association: ['Association', 'ApprovedAssociation'],
};
/** { value, label } options valid for a participant type; none while the type is unknown. */
export const categoryOptionsFor = (participantType) =>
  (CATEGORIES_BY_PARTICIPANT_TYPE[participantType] ?? []).map((value) => ({ value, label: CATEGORY_LABELS[value] }));

export const MEMBER_ROLES = ['Normal', 'Lifetime', 'CommitteeMember', 'Director'];
export const LEGAL_STATUSES = [
  'SoleProprietor',
  'Partnership',
  'PrivateLimited',
  'PublicLimited',
  'TradeAssociation',
  'Society',
  'GuaranteeLimited',
  'Other',
];
export const BASE_SECTOR_GROUPS = ['Manufacturing', 'Service'];
export const SECTOR_GROUPS = [
  'Manufacturing',
  'Service',
  'Agriculture & Agribusiness',
  'Gems & Jewellery',
  'Tourism & Hospitality',
  'Trade & Commerce',
  'ICT & Digital Services',
  'Construction & Mining',
  'Healthcare & Pharmaceuticals',
  'Transport & Logistics',
  'Other / Custom',
];
export const RESPONSIBILITY_TYPES = ['AccountsAudited', 'CorporateTax', 'EPF', 'ETF', 'VAT', 'NBT', 'Other'];
export const REPRESENTATIVE_ROLES = [
  'ManagingDirector',
  'SoleProprietor',
  'Director',
  'BoardMember',
  'Partner',
  'Owner',
  'GeneralManager',
  'Secretary',
  'Proposer',
  'AlternateContact',
];

export const SRI_LANKA_DISTRICTS = [
  'Ratnapura',
  'Kegalle',
  'Colombo',
  'Gampaha',
  'Kalutara',
  'Kandy',
  'Matale',
  'Nuwara Eliya',
  'Galle',
  'Matara',
  'Hambantota',
  'Kurunegala',
  'Puttalam',
  'Anuradhapura',
  'Polonnaruwa',
  'Badulla',
  'Monaragala',
  'Jaffna',
  'Kilinochchi',
  'Mannar',
  'Vavuniya',
  'Mullaitivu',
  'Batticaloa',
  'Ampara',
  'Trincomalee',
];

export const SRI_LANKA_BANKS = [
  'Bank of Ceylon (BOC)',
  'People\'s Bank',
  'Commercial Bank of Ceylon',
  'Hatton National Bank (HNB)',
  'Sampath Bank',
  'Seylan Bank',
  'National Development Bank (NDB)',
  'Nations Trust Bank (NTB)',
  'DFCC Bank',
  'Pan Asia Banking Corporation (PABC)',
  'Union Bank of Colombo',
  'Regional Development Bank (RDB)',
  'Sanasa Development Bank (SDB)',
  'Amana Bank',
  'Standard Chartered Bank',
  'HSBC Sri Lanka',
  'Cargills Bank',
  'State Mortgage & Investment Bank',
];
export const WING_TYPES = ['WomensWing', 'YouthBusinessClub', 'DifferentlyAbledNetwork', 'LifeMember'];
export const DOCUMENT_TYPES = [
  'AuditedFinancials',
  'TaxReceipt',
  'ProposerEndorsement',
  'BoardResolution',
  'ArticlesOfAssociation',
  'BusinessRegistration',
  'NationalIdentityCard',
  'Passport',
  'MemberPhoto',
  'EpfEtfForm',
  'VatPaymentForm',
  'NbtPaymentForm',
  'BankStatement',
  'Other',
];
export const APPROVAL_STEP_TYPES = ['MembershipDevelopmentCommittee', 'BoardOfDirectors'];
export const APPROVAL_DECISIONS = ['Approved', 'Pending', 'Need More Information', 'Rejected'];
export const PAYMENT_TYPES = ['EntranceFee', 'AnnualFee'];

export const ASSOCIATION_LEGAL_STATUSES = ['TradeAssociation', 'Society'];
export const MAX_REASONS = 3;
