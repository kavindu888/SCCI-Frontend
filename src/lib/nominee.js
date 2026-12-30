// The nominee of an individual: name, relationship and contact number are required; NIC and address are optional.
export const NOMINEE_FIELDS = [
  { key: 'nomineeName', label: 'Nominee name', max: 200, required: true },
  { key: 'nomineeRelationship', label: 'Relationship', max: 100, required: true },
  { key: 'nomineeContact', label: 'Contact number', max: 50, required: true },
  { key: 'nomineeNic', label: 'NIC', max: 50 },
  { key: 'nomineeAddress', label: 'Address', max: 500, wide: true },
];

export const emptyNominee = () => Object.fromEntries(NOMINEE_FIELDS.map((f) => [f.key, '']));

export const nomineeOf = (profile) => Object.fromEntries(NOMINEE_FIELDS.map((f) => [f.key, profile?.[f.key] ?? '']));

/** Null when the nominee can be saved, else the message. An untouched, optional section is fine. */
export function nomineeError(value, required) {
  const filled = (key) => Boolean(value[key]?.trim());
  if (!required && !NOMINEE_FIELDS.some((f) => filled(f.key))) return null;
  if (!filled('nomineeName')) return "Enter the nominee's name.";
  if (!filled('nomineeRelationship')) return "Enter the nominee's relationship.";
  if (!filled('nomineeContact')) return "Enter the nominee's contact number.";
  return null;
}
