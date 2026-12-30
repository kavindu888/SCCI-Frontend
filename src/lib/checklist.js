// Where a missing checklist item is entered: a tab of the participant page, the Edit Profile dialog, or an application step.
export function checklistTarget(key, participantId, applicationId) {
  const person = `/participants/${participantId}`;
  switch (key) {
    case 'photo':
    case 'identity':
      return `${person}?tab=documents`;
    case 'br':
    case 'residence':
    case 'business':
      return `${person}?tab=businesses`;
    case 'contact':
      return `${person}?edit=personal`;
    case 'decision':
    case 'incomplete':
      return applicationId ? `/applications/${applicationId}?step=3` : `${person}?tab=applications`;
    case 'nominee':
      return `${person}?edit=nominee`;
    case 'personal':
      return `${person}?edit=personal`;
    case 'proposer':
    case 'reasons':
      return applicationId ? `/applications/${applicationId}?step=0` : `${person}?tab=applications`;
    default:
      return person;
  }
}

/** The documents that "Eligible" needs: they are fixed together before going back. */
export const DOCUMENT_KEYS = ['photo', 'identity', 'br'];

/** A return address is only ever a path inside this app. */
// Only a page of this app: no //host, and no backslash or control character a browser would read as one.
export const safeReturn = (path) => (path && /^\/(?!\/)[^\\\x00-\x1f]*$/.test(path) ? path : null);

/** The same target, remembering where to go back to once the item is filled in. */
export function checklistFixTarget(key, participantId, applicationId, returnTo) {
  const back = safeReturn(returnTo);
  const target = checklistTarget(key, participantId, applicationId);
  if (!back || !target.startsWith('/participants/')) return target;
  // The BR certificate is uploaded straight from the document vault.
  const base = key === 'br' ? `/participants/${participantId}?tab=documents` : target;
  return `${base}${base.includes('?') ? '&' : '?'}fix=${key}&return=${encodeURIComponent(back)}`;
}
