/**
 * Sri Lankan Data Validation & Sanitization Engine
 * Covers NIC (old & new), Phone numbers (+94 / 0XX), and Business Registration Numbers
 */

// NIC Regex:
// Old Format: 9 digits + [V/v/X/x] (e.g. 199012345V)
// New Format: 12 numeric digits (e.g. 200012300456)
export const SRI_LANKAN_NIC_REGEX = /^([0-9]{9}[vVxX]|[0-9]{12})$/;

// Phone Regex:
// Local: 0 followed by 9 digits (e.g. 0771234567, 0452222345)
// International: +94 followed by 9 digits (e.g. +94771234567)
export const SRI_LANKAN_PHONE_REGEX = /^(\+94|0)[0-9]{9}$/;

// Business Registration Number (e.g. PV-77661, W/1234, GA-9876, BR-2026-001)
export const SRI_LANKAN_BRN_REGEX = /^[A-Za-z0-9\-_/\s]{3,30}$/;

// Standard Email Regex
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates Sri Lankan National Identity Card (NIC)
 * @param {string} nic
 * @returns {{ isValid: boolean, format: 'old' | 'new' | null, message: string }}
 */
export function validateSriLankanNIC(nic) {
  if (!nic || typeof nic !== 'string') {
    return { isValid: false, format: null, message: 'NIC number is required' };
  }
  const clean = nic.trim();
  if (clean.length === 10 && /^[0-9]{9}[vVxX]$/.test(clean)) {
    return { isValid: true, format: 'old', message: 'Valid 10-character NIC' };
  }
  if (clean.length === 12 && /^[0-9]{12}$/.test(clean)) {
    return { isValid: true, format: 'new', message: 'Valid 12-digit digital NIC' };
  }
  return {
    isValid: false,
    format: null,
    message: 'Invalid Sri Lankan NIC. Must be 9 digits + V/X (e.g. 199012345V) or 12 digits (e.g. 200012300456)',
  };
}

/**
 * Validates Sri Lankan Contact Number (+94 or 0 followed by 9 digits)
 * @param {string} phone
 * @returns {{ isValid: boolean, message: string }}
 */
export function validateSriLankanPhone(phone) {
  if (!phone || typeof phone !== 'string') {
    return { isValid: false, message: 'Contact number is required' };
  }
  const clean = phone.trim().replace(/[\s-]/g, '');
  if (SRI_LANKAN_PHONE_REGEX.test(clean)) {
    return { isValid: true, message: 'Valid Sri Lankan contact number' };
  }
  return {
    isValid: false,
    message: 'Must start with +94 or 0 followed by 9 digits (e.g. +94712345678 or 0712345678)',
  };
}

/**
 * Validates Business Registration Number
 * @param {string} brn
 * @returns {{ isValid: boolean, message: string }}
 */
export function validateBusinessRegNo(brn) {
  if (!brn || typeof brn !== 'string') {
    return { isValid: false, message: 'Business registration number is required' };
  }
  const clean = brn.trim();
  if (SRI_LANKAN_BRN_REGEX.test(clean)) {
    return { isValid: true, message: 'Valid Business Registration Number' };
  }
  return {
    isValid: false,
    message: 'Invalid BRN format (e.g. PV-77661, W/1234, GA-9876)',
  };
}

/**
 * Real-time keystroke and input sanitizer for Sri Lankan NIC
 * Strictly enforces:
 * - Allowed chars: 0-9 and v, V, x, X only
 * - If v/x is present, it's uppercase V/X, only allowed at index 9 (10 chars total)
 * - If no letter, maximum 12 digits total
 * - Cannot exceed 12 characters under any circumstance
 */
export function restrictSriLankanNicInput(raw) {
  if (!raw || typeof raw !== 'string') return '';
  // Keep only digits and v,V,x,X
  let cleaned = raw.replace(/[^0-9vVxX]/g, '');

  // Look for any letter
  const letterMatch = cleaned.match(/[vVxX]/);
  if (letterMatch) {
    const letter = letterMatch[0].toUpperCase();
    // Only digits before letter, maximum 9 digits
    const digitsOnly = cleaned.replace(/[vVxX]/g, '').slice(0, 9);
    // Letter is only allowed after 9 digits (Old NIC is 9 digits + V/X = 10 chars)
    if (digitsOnly.length === 9) {
      cleaned = digitsOnly + letter;
    } else {
      cleaned = digitsOnly;
    }
  } else {
    // Pure numeric: maximum 12 digits (New NIC)
    cleaned = cleaned.slice(0, 12);
  }
  return cleaned;
}

/**
 * Real-time keystroke and input sanitizer for Sri Lankan Phone numbers
 * Strictly enforces:
 * - Allowed chars: 0-9 and leading '+' only
 * - If starting with '+': maximum 12 chars (e.g. +94XXXXXXXXX)
 * - If starting with '0': maximum 10 digits (e.g. 0XXXXXXXXX)
 * - If starting with '94': maximum 11 digits (e.g. 94XXXXXXXXX)
 * - Other digits: maximum 10 digits
 */
export function restrictSriLankanPhoneInput(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const hasLeadingPlus = raw.startsWith('+');
  let digits = raw.replace(/\D/g, '');

  if (hasLeadingPlus) {
    // +94 followed by up to 9 digits -> max 11 digits after '+' -> total 12 chars
    return '+' + digits.slice(0, 11);
  }

  if (digits.startsWith('0')) {
    // Standard local mobile/landline: 0 followed by 9 digits = 10 digits
    return digits.slice(0, 10);
  }

  if (digits.startsWith('94')) {
    // 94 followed by 9 digits = 11 digits
    return digits.slice(0, 11);
  }

  // Any other local entry: max 10 digits
  return digits.slice(0, 10);
}

/**
 * Helper to identify if an input field is for NIC
 */
export function isNicField(name = '', label = '') {
  const n = (name || '').toLowerCase();
  const l = (label || '').toLowerCase();
  return (
    n === 'nic' ||
    n.endsWith('.nic') ||
    n.includes('nicnumber') ||
    n.includes('nationalid') ||
    l.includes('nic') ||
    l.includes('national identity')
  );
}

/**
 * Helper to identify if an input field is for Sri Lankan Phone/Mobile/Contact
 */
export function isPhoneField(name = '', label = '', type = '') {
  if (type === 'tel') return true;
  const n = (name || '').toLowerCase();
  const l = (label || '').toLowerCase();
  return (
    n === 'mobile' ||
    n === 'phone' ||
    n === 'whatsapporviber' ||
    n === 'contact' ||
    n === 'contactno' ||
    n === 'spousecontact' ||
    n.includes('mobile') ||
    n.includes('phone') ||
    n.includes('contact') ||
    n.includes('whatsapp') ||
    l.includes('mobile') ||
    l.includes('phone') ||
    l.includes('contact') ||
    l.includes('whatsapp')
  );
}

/**
 * Validates Email Address
 * @param {string} email
 * @returns {{ isValid: boolean, message: string }}
 */
export function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return { isValid: false, message: 'Email address is required' };
  }
  const clean = email.trim();
  if (EMAIL_REGEX.test(clean)) {
    return { isValid: true, message: 'Valid email address' };
  }
  return {
    isValid: false,
    message: 'Please enter a valid email address (e.g. admin@saborachamber.lk)',
  };
}

