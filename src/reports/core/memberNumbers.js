/** The member number, followed by the Life Member number where there is one (narrow table cells). */
export const numbersText = (memberNo, lifeMemberNo, fallback = '') =>
  [memberNo || fallback, lifeMemberNo].filter(Boolean).join(' / ');
