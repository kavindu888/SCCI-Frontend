// The fees are one current line per main category and club (Admin Settings, Fees). There are no default amounts:
// without a line the amount is null and `message` says "No fee set for <name>" (same wording as the API).

export const MAIN_CATEGORIES = ['IndividualNormal', 'Corporate', 'Association'];
export const CLUB_CODES = ['YouthBusinessClub', 'WomensWing', 'DifferentlyAbledNetwork', 'LifeMember'];

export const FEE_LINE_NAMES = {
  IndividualNormal: 'Individual',
  Corporate: 'Corporate',
  Association: 'Association',
  YouthBusinessClub: 'Youth Business Club',
  WomensWing: "Women Entrepreneurs' Wing",
  DifferentlyAbledNetwork: 'Differently-Abled Business Network',
  LifeMember: 'Life Members Wing',
};

/** Older saved answers say "Women Entrepreneurs Wing"; show the wing's real name without changing the stored text. */
export const wingSpelling = (text) => String(text ?? '').replaceAll('Women Entrepreneurs Wing', "Women Entrepreneurs' Wing");

/** Old category values (kept readable) map onto the 3 main lines. */
export const normalizeCategory = (category) => {
  if (['IndividualWomen', 'IndividualGeneral', 'Individual'].includes(category)) return 'IndividualNormal';
  if (['ApprovedAssociation', 'TradeAssociation'].includes(category)) return 'Association';
  return category;
};

export const feeCategoryLabel = (category) =>
  FEE_LINE_NAMES[normalizeCategory(category)] ?? String(category ?? '').replace(/([a-z])([A-Z])/g, '$1 $2');

/** The current fee of a category or club: `{ entranceFee, annualFee, configured, message }`. */
export function findFee(lines, category) {
  const code = normalizeCategory(category);
  const line = (lines ?? []).find((x) => x.code === code);
  const entranceActive = line?.entranceActive !== false;
  const yearlyActive = line?.yearlyActive !== false;
  if (!line?.isSet) return { entranceFee: null, annualFee: null, configured: false, entranceActive, yearlyActive, message: `No fee set for ${feeCategoryLabel(code)}` };
  return { entranceFee: Number(line.entranceFee), annualFee: Number(line.yearlyFee ?? 0), configured: true, entranceActive, yearlyActive, message: null };
}
