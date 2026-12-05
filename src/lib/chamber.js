// P5-6: chamber name, address and contacts come from the Chamber settings. Nothing is hard-coded; an empty value
// prints a plain "not configured" text (and admins see a warning, see ChamberNotConfiguredNotice).
export const CHAMBER_NOT_CONFIGURED = 'Chamber name not configured';
export const ADDRESS_NOT_CONFIGURED = 'Chamber address not configured';

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

export const isChamberConfigured = (c) => clean(c?.name) !== '';
export const chamberName = (c) => clean(c?.name) || CHAMBER_NOT_CONFIGURED;
export const chamberHeading = (c) => chamberName(c).toUpperCase();
export const chamberShortName = (c) => clean(c?.shortName) || chamberName(c);

/** "Head office | Tel: … | Email: … | Web: …" */
export function chamberContactLine(c) {
  const parts = [
    clean(c?.headOffice),
    clean(c?.hotline) && `Tel: ${clean(c.hotline)}`,
    clean(c?.email) && `Email: ${clean(c.email)}`,
    clean(c?.website) && `Web: ${clean(c.website)}`,
  ].filter(Boolean);
  return parts.length ? parts.join(' | ') : ADDRESS_NOT_CONFIGURED;
}

/** "Legal status | Secretariat: head office" */
export function chamberLegalLine(c) {
  const parts = [clean(c?.legalStatus), clean(c?.headOffice) && `Secretariat: ${clean(c.headOffice)}`].filter(Boolean);
  return parts.length ? parts.join(' | ') : ADDRESS_NOT_CONFIGURED;
}

/** Named signatories from the Signatories settings. */
export const configuredSignatories = (s) => (s?.signatories || []).filter((x) => clean(x?.name));
