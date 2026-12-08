// The text of each club / wing (name, rule, fee line): the Wing Directory page and the club reports read the same words.
export const WING_ORDER = ['YouthBusinessClub', 'WomensWing', 'LifeMember', 'DifferentlyAbledNetwork'];

export const WING_INFO = {
  YouthBusinessClub: {
    name: 'Youth Business Club',
    defaultFee: 'LKR 2,500.00 / Annual Forum Fee',
  },
  WomensWing: {
    name: "Women's Wing",
    subtitle: 'Female-Led Enterprises & Women Business Leaders Network',
    badge: 'Women Entrepreneurship',
    governance: 'Open Wing • Non-members welcome for business coaching & micro-trade credit • Annual Forum Subscription applies.',
    defaultFee: 'LKR 2,500.00 / Annual Forum Fee',
  },
  LifeMember: {
    name: 'Life Members Wing',
    subtitle: 'Senior Chamber Council & Accredited Distinguished Veterans',
    badge: 'Senior Council Standing',
    governance: 'Strict 3-Year Continuous Good Standing Rule required • Permanent lifetime chamber voting credentials & advisory roles.',
    defaultFee: 'LKR 5,000.00 / Annual Senior Forum Subscription',
  },
  DifferentlyAbledNetwork: {
    name: 'Differently-Abled Business Network',
    subtitle: 'Inclusive Enterprise & Empowered Founders Network',
    badge: 'Inclusive Enterprise',
    governance: 'Accessible grants, training subsidies, assistive trade tools & subsidized forum participation.',
    defaultFee: 'LKR 1,000.00 / Subsidized Forum Fee',
  },
};

/** { name, rule, fee } of a wing; the Youth rule uses the age limit from Admin Settings (YouthClub). */
export function wingText(wingType, youthSettings) {
  const base = WING_INFO[wingType] || { name: wingType, governance: 'Standard Chamber Constitution rules and specialized forum oversight.', defaultFee: 'Club Membership Fee Applies' };
  if (wingType === 'YouthBusinessClub') {
    const max = youthSettings?.maxAge;
    return {
      name: base.name,
      rule: max ? `Under-${max} entrepreneurs, innovators and next-gen successors. Auto-archiving at age ${max} to Chamber Alumni.` : 'Entrepreneurs, innovators and next-gen successors. Auto-archiving to Chamber Alumni at the age limit.',
      fee: base.defaultFee,
    };
  }
  return { name: base.name, rule: base.governance, fee: base.defaultFee };
}

/** The standing of one enrolment: the same rule as the Dashboard (a "current" enrolment is active, not alumni, no past exit). */
export function wingStanding(enrollment, todayIso = new Date().toISOString().slice(0, 10)) {
  if (!enrollment) return 'current';
  if (enrollment.isAlumni) return 'alumni';
  if (enrollment.isActive === false || (enrollment.exitDate && enrollment.exitDate <= todayIso)) return 'exited';
  return 'current';
}
