// The "Member / Organisation Details Sheet": the filled official template (or a scan) kept with a registration.
// Same rule as the API (Services/MemberSheets.cs): Excel (.xlsx, .xls), CSV, PDF, PNG or JPG, at most 10 MB; the
// file name and the type the browser reports must agree.

export const MEMBER_SHEET_MAX_BYTES = 10 * 1024 * 1024;
export const MEMBER_SHEET_ACCEPT = '.xlsx,.xls,.csv,.pdf,.png,.jpg,.jpeg';
export const WRONG_TEMPLATE_WARNING = 'Please use the official SCCI template';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const TYPES = {
  xlsx: [XLSX],
  xls: ['application/vnd.ms-excel'],
  csv: ['text/csv', 'application/vnd.ms-excel', 'text/plain'],
  pdf: ['application/pdf'],
  png: ['image/png'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
};

/** Association -> the Associate roster template; Organisation -> the Corporate intake template; others: no sheet. */
export const memberSheetTemplateFor = (participantType) =>
  participantType === 'Association' ? 'Associate' : participantType === 'Organisation' ? 'Corporate' : null;

/** Null when the file can be uploaded, else the message to show. */
export function checkMemberSheetFile(file) {
  if (!file) return 'Choose the file to upload.';
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!TYPES[ext]) return `"${file.name}" is not accepted. Upload an Excel (.xlsx, .xls), CSV, PDF, PNG or JPG file.`;
  if (!TYPES[ext].includes((file.type || '').toLowerCase())) {
    return `"${file.name}": the file type (${file.type || 'unknown'}) does not match its .${ext} name.`;
  }
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > MEMBER_SHEET_MAX_BYTES) return `"${file.name}" is larger than 10 MB. Upload a file of at most 10 MB.`;
  return null;
}

export const isTableKind = (kind) => kind === 'xlsx' || kind === 'csv';
export const isInlineKind = (kind) => kind === 'pdf' || kind === 'png' || kind === 'jpg';
