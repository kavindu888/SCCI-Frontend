import { z } from 'zod';
import { SRI_LANKAN_PHONE_REGEX, SRI_LANKAN_NIC_REGEX, SRI_LANKAN_BRN_REGEX } from '@/lib/validation';

// Strict YYYY-MM-DD that is a real calendar date (mirrors the backend's dateOnly validator).
export const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the date picker (YYYY-MM-DD)')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
  }, 'Not a valid date');

// Optional text input: an empty string means "not provided".
export const optionalText = (max) => z.string().max(max).optional();

export const optionalDate = z.union([z.literal(''), dateOnly]).optional();

// <input type="number"> yields strings; '' -> undefined, otherwise Number().
export const optionalNumber = (schema) =>
  z.preprocess((v) => (v === '' || v == null || Number.isNaN(v) ? undefined : Number(v)), schema.optional());

export const sriLankanNic = z
  .string()
  .trim()
  .min(1, 'NIC is required')
  .regex(
    SRI_LANKAN_NIC_REGEX,
    'Invalid Sri Lankan NIC. Must be 9 digits followed by V/X or 12 numeric digits'
  );

export const optionalSriLankanNic = z
  .string()
  .trim()
  .optional()
  .refine(
    (val) => !val || SRI_LANKAN_NIC_REGEX.test(val),
    'Invalid Sri Lankan NIC. Must be 9 digits followed by V/X or 12 numeric digits'
  );

export const sriLankanPhone = z
  .string()
  .trim()
  .min(1, 'Mobile is required')
  .regex(
    SRI_LANKAN_PHONE_REGEX,
    'Invalid Sri Lankan phone number (+94XXXXXXXXX or 0XXXXXXXXX)'
  );

export const optionalSriLankanPhone = z
  .string()
  .trim()
  .optional()
  .refine(
    (val) => !val || SRI_LANKAN_PHONE_REGEX.test(val.replace(/[\s-]/g, '')),
    'Invalid Sri Lankan phone number (+94XXXXXXXXX or 0XXXXXXXXX)'
  );

export const sriLankanBrn = z
  .string()
  .trim()
  .refine(
    (val) => !val || SRI_LANKAN_BRN_REGEX.test(val) || /^SCCI-[ABO]-\d{4}-\d+$/i.test(val),
    'Invalid registration ID format (e.g. PV-77661, W/1234, or SCCI-A-2026-0001)'
  );

export const contactFields = {
  address: optionalText(300),
  district: optionalText(100),
  mobile: sriLankanPhone,
  whatsappOrViber: optionalSriLankanPhone,
  // Optional; a filled value must still be an email address.
  email: z.union([z.literal(''), z.string().trim().email('Enter a valid email').max(200)]).optional(),
};
