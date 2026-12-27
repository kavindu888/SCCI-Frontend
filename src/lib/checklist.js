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
