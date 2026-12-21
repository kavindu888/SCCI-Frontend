// The member rating as stars. The stored / API value is the colour name (kept from before the stars); LightGreen is the
// 4-star level. Must match RatingColours in the API (Services/Stage3.cs).
export const UNRATED = 'Unrated';
/** Not one of the star ratings: its own state, set and removed by a System Administrator only. */
export const BLACKLISTED = 'Blacklisted';

/** Highest first: the order of the filter chips and the key line. */
export const RATING_LEVELS = [
  { value: 'Green', stars: 5, name: 'Excellent' },
  { value: 'LightGreen', stars: 4, name: 'Good' },
  { value: 'Yellow', stars: 3, name: 'Average' },
  { value: 'Orange', stars: 2, name: 'Poor' },
  { value: 'Red', stars: 1, name: 'Very poor' },
];

export const RATING_KEY = RATING_LEVELS.map((l) => `${l.stars} ${l.name}`).join(' · ');

/** The level of a stored value, or null for Unrated / unknown. */
export const ratingOf = (value) => RATING_LEVELS.find((l) => l.value === value) ?? null;

export const starsWord = (n) => (n === 1 ? 'star' : 'stars');

/** Screen readers: "4 out of 5 stars, Good". */
export const ratingAria = (value) => {
  if (value === BLACKLISTED) return 'Blacklisted person';
  const l = ratingOf(value);
  return l ? `${l.stars} out of 5 stars, ${l.name}` : UNRATED;
};

/** Excel and PDF: "4 - Good" (prints the same in black and white). */
export const ratingText = (value) => {
  if (value === BLACKLISTED) return BLACKLISTED;
  const l = ratingOf(value);
  return l ? `${l.stars} - ${l.name}` : UNRATED;
};
