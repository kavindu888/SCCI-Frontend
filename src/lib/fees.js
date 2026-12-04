// P5-2: the fee schedule (Admin Settings -> Fees) is the only fee source. There are no default amounts:
// without an active fee for the category and year the amount is null and `message` says
// "No fee set for <category> <year>" (same rule and wording as the API's FeeService).

const FEE_CATEGORY_LABELS = {
  IndividualNormal: 'Individual',
  IndividualWomen: 'Individual (Women)',
  Corporate: 'Corporate',
  Association: 'Association',
  ApprovedAssociation: 'Approved Association',
};

export const feeCategoryLabel = (category) =>
  FEE_CATEGORY_LABELS[category] ?? String(category ?? '').replace(/([a-z])([A-Z])/g, '$1 $2');

const isoToday = () => new Date().toISOString().slice(0, 10);

/**
 * The active fee for a category and year on a day: `{ entranceFee, annualFee, configured: true }`, or
 * `{ entranceFee: null, annualFee: null, configured: false, message }`.
 */
export function findFee(schedules, category, year, on = isoToday()) {
  const yr = Number(year);
  const label = `${feeCategoryLabel(category)} ${yr}`;
  const s = (schedules ?? []).find((x) => x.category === category && Number(x.year) === yr);
  const none = (suffix = '') => ({ entranceFee: null, annualFee: null, configured: false, message: `No fee set for ${label}${suffix}` });
  if (!s) return none();
  if (s.isActive === false) return none(' (the fee is inactive)');
  if (s.effectiveFrom && s.effectiveFrom > on) return none(` (the fee applies from ${s.effectiveFrom})`);
  return { entranceFee: Number(s.entranceFee), annualFee: Number(s.annualFee), configured: true, message: null };
}
