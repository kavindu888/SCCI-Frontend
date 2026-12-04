// A participant has two different numbers:
//   scciCode   - assigned by the chamber (SCCI-A-YYYY-NNNN for participants, SCCI-B-YYYY-NNNN for businesses)
//   identifier / businessRegistrationNo - the person's NIC or the real registration number
// Older records sometimes hold a chamber code where the real number belongs; those show as "Not recorded".

export const isSystemCode = (value) => /^SCCI-/i.test(value || '');

export const registrationValue = (value) => (value && !isSystemCode(value) ? value : 'Not recorded');

export const registrationLabel = (type) => (type === 'Individual' ? 'NIC' : 'Registration No');
