// What the two official blank Excel templates are, in one place: the Dashboard tab and the Dashboard report both read it.
export const TEMPLATE_INFO = [
  {
    key: 'assoc-xlsx',
    title: 'Association & Workforce Roster Template',
    format: 'Microsoft Excel Spreadsheet (.xlsx)',
    badge: 'Association Bulk Template',
    description:
      'Blank 9-column Excel roster: Full Name, NIC, Designation, Gender, Phone, Email, Address, DS Division and GN Division. The same columns the roster bulk import reads.',
    features: ['9 columns', 'Blank (header row only)', 'Bulk import column order'],
    fileName: 'SCCI_Association_Member_Roster_Template.xlsx',
    purpose: 'Used by trade associations and sector councils to list their members for bulk import.',
  },
  {
    key: 'corp-xlsx',
    title: 'Corporate & Organisation Intake Template',
    format: 'Microsoft Excel Spreadsheet (.xlsx)',
    badge: 'Corporate / Org Template',
    description:
      'Blank 19-column Excel sheet with the Corporate & Organisation intake fields: registration, legal status, sector, address and divisions, contacts, the representative, employees and turnover.',
    features: ['19 intake fields', 'Blank (header row only)', 'Representative columns'],
    fileName: 'SCCI_Corporate_Organisation_Template.xlsx',
    purpose: 'Used to collect the details of a corporate or organisation applicant before intake.',
  },
];
