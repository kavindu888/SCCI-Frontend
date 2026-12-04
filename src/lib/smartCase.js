// ─── SCCI Intelligent Smart Auto-Casing Utility ──────────────────────────────
// Automatically formats user inputs so that no matter how they type (all caps, all lowercase, mixed),
// names, titles, organizations, and addresses are effortlessly capitalized in clean Title Case.

const ACRONYMS = new Set([
  'SCCI',
  'BOC',
  'HNB',
  'EPF',
  'ETF',
  'VAT',
  'NBT',
  'NIC',
  'BR',
  'USA',
  'UK',
  'UAE',
  'SL',
  'ICT',
  'CSR',
  'DSD',
  'GND',
  'MBA',
  'BSC',
  'MSC',
  'PHD',
  'CEO',
  'MD',
  'GM',
  'ID',
]);

/**
 * Transforms input string into proper Title Case for names, organizations, and addresses,
 * while automatically keeping emails lowercase, NIC/Passport uppercase, and leaving passwords untouched.
 */
export function smartFormatCase(input, fieldName = '', inputType = 'text') {
  if (!input || typeof input !== 'string') return input;

  const lowerName = (fieldName || '').toLowerCase();
  const lowerType = (inputType || '').toLowerCase();

  // 1. Passwords and hidden inputs: NEVER touch
  if (lowerType === 'password' || lowerName.includes('password') || lowerType === 'hidden') {
    return input;
  }

  // 2. Email fields: auto lowercase
  if (lowerType === 'email' || lowerName.includes('email')) {
    return input.toLowerCase();
  }

  // 3. URLs and Websites: keep as-is (or lowercase protocol)
  if (lowerType === 'url' || lowerName.includes('website') || lowerName.includes('url')) {
    return input;
  }

  // 4. Identification numbers (NIC, Passport, BR Numbers, Membership Codes): uppercase letters
  if (
    lowerName === 'nic' ||
    lowerName.includes('passport') ||
    lowerName.includes('regno') ||
    lowerName.includes('registrationno') ||
    lowerName.includes('membershipno')
  ) {
    return input.toUpperCase();
  }

  // 5. File references: keep as-is
  if (lowerName.includes('file') || lowerName.includes('attachment') || lowerName.includes('document')) {
    return input;
  }

  // 6. Title Case for general text: Names, Trading Names, Addresses, Cities, Designations, Sectors
  // Formats each word to: First letter CAPITAL, rest lowercase
  return input.replace(/([a-zA-Z]+)/g, (word) => {
    const upper = word.toUpperCase();
    if (ACRONYMS.has(upper)) {
      return upper;
    }
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
}

/**
 * Formats longer paragraphs (textareas, comments, justification notes)
 * into natural sentence case where the first letter of each sentence is capitalized.
 */
export function smartSentenceCase(input) {
  if (!input || typeof input !== 'string') return input;

  return input.replace(/(^\s*|[.!?\n]\s*)([a-z])/g, (_, prefix, char) => prefix + char.toUpperCase());
}

