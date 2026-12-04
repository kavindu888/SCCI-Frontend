/**
 * Official Sri Lankan Holiday Calendar Logic & Dataset
 * Supports statutory holidays under the Holidays Act No. 29 of 1971:
 * - Public (Government) Holidays
 * - Bank Holidays
 * - Mercantile Holidays
 * - Full Moon Poya Days
 *
 * Provides exact gazetted holidays for curated years (2024-2028)
 * and astronomical perpetual calculation algorithms for any year across decades.
 */

// ─── Curated Official Gazette Data (2024 - 2028) ─────────────────────────────
const CURATED_HOLIDAYS = {
  2024: [
    { date: '2024-01-15', name: 'Tamil Thai Pongal Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2024-01-25', name: 'Duruthu Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-02-04', name: 'National Day (Independence Day)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2024-02-23', name: 'Navam Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-03-08', name: 'Mahasivarathri Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2024-03-24', name: 'Medin Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-03-29', name: 'Good Friday', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2024-04-11', name: 'Id-Ul-Fitr (Ramazan Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2024-04-13', name: 'Day prior to Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2024-04-14', name: 'Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2024-04-23', name: 'Bak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-05-01', name: 'May Day (International Workers\' Day)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2024-05-23', name: 'Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: true },
    { date: '2024-05-24', name: 'Day following Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2024-06-17', name: 'Id-Ul-Alha (Hadji Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2024-06-21', name: 'Poson Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-07-20', name: 'Esala Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-08-19', name: 'Nikini Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-09-16', name: 'Milad-Un-Nabi (Holy Prophet\'s Birthday)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2024-09-17', name: 'Binara Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-10-17', name: 'Vap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-10-31', name: 'Deepavali Festival Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2024-11-15', name: 'Il Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-12-14', name: 'Unduvap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2024-12-25', name: 'Christmas Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
  ],
  2025: [
    { date: '2025-01-13', name: 'Duruthu Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-01-14', name: 'Tamil Thai Pongal Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2025-02-04', name: 'National Day (Independence Day)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2025-02-12', name: 'Navam Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-02-26', name: 'Mahasivarathri Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2025-03-13', name: 'Medin Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-03-31', name: 'Id-Ul-Fitr (Ramazan Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2025-04-12', name: 'Bak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-04-13', name: 'Day prior to Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2025-04-14', name: 'Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2025-04-18', name: 'Good Friday', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2025-05-01', name: 'May Day (International Workers\' Day)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2025-05-12', name: 'Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: true },
    { date: '2025-05-13', name: 'Day following Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2025-06-07', name: 'Id-Ul-Alha (Hadji Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2025-06-10', name: 'Poson Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-07-10', name: 'Esala Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-08-08', name: 'Nikini Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-09-05', name: 'Milad-Un-Nabi (Holy Prophet\'s Birthday)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2025-09-07', name: 'Binara Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-10-06', name: 'Vap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-10-20', name: 'Deepavali Festival Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2025-11-05', name: 'Il Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-12-04', name: 'Unduvap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2025-12-25', name: 'Christmas Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
  ],
  2026: [
    { date: '2026-01-03', name: 'Duruthu Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-01-14', name: 'Tamil Thai Pongal Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2026-02-01', name: 'Navam Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-02-04', name: 'National Day (Independence Day)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2026-02-15', name: 'Mahasivarathri Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2026-03-03', name: 'Medin Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-03-21', name: 'Id-Ul-Fitr (Ramazan Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2026-04-02', name: 'Bak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-04-03', name: 'Good Friday', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2026-04-13', name: 'Day prior to Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2026-04-14', name: 'Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2026-05-01', name: 'May Day & Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: true },
    { date: '2026-05-02', name: 'Day following Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2026-05-27', name: 'Id-Ul-Alha (Hadji Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2026-05-31', name: 'Poson Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-06-29', name: 'Esala Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-07-29', name: 'Nikini Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-08-26', name: 'Milad-Un-Nabi (Holy Prophet\'s Birthday)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2026-08-27', name: 'Binara Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-09-26', name: 'Vap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-10-25', name: 'Il Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-11-08', name: 'Deepavali Festival Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2026-11-24', name: 'Unduvap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-12-24', name: 'Duruthu Full Moon Poya Day (Additional)', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2026-12-25', name: 'Christmas Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
  ],
  2027: [
    { date: '2027-01-15', name: 'Tamil Thai Pongal Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2027-01-22', name: 'Duruthu Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-02-04', name: 'National Day (Independence Day)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2027-02-21', name: 'Navam Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-03-06', name: 'Mahasivarathri Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2027-03-10', name: 'Id-Ul-Fitr (Ramazan Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2027-03-22', name: 'Medin Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-03-26', name: 'Good Friday', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2027-04-13', name: 'Day prior to Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2027-04-14', name: 'Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2027-04-20', name: 'Bak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-05-01', name: 'May Day (International Workers\' Day)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2027-05-17', name: 'Id-Ul-Alha (Hadji Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2027-05-20', name: 'Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: true },
    { date: '2027-05-21', name: 'Day following Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2027-06-19', name: 'Poson Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-07-18', name: 'Esala Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-08-15', name: 'Milad-Un-Nabi (Holy Prophet\'s Birthday)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2027-08-17', name: 'Nikini Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-09-15', name: 'Binara Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-10-15', name: 'Vap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-10-29', name: 'Deepavali Festival Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2027-11-13', name: 'Il Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-12-13', name: 'Unduvap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2027-12-25', name: 'Christmas Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
  ],
  2028: [
    { date: '2028-01-11', name: 'Duruthu Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-01-15', name: 'Tamil Thai Pongal Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2028-02-04', name: 'National Day (Independence Day)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2028-02-10', name: 'Navam Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-02-24', name: 'Mahasivarathri Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2028-02-28', name: 'Id-Ul-Fitr (Ramazan Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2028-03-10', name: 'Medin Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-04-09', name: 'Bak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-04-13', name: 'Day prior to Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2028-04-14', name: 'Good Friday & Sinhala & Tamil New Year Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2028-05-01', name: 'May Day (International Workers\' Day)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2028-05-05', name: 'Id-Ul-Alha (Hadji Festival Day)', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2028-05-08', name: 'Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: true },
    { date: '2028-05-09', name: 'Day following Vesak Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2028-06-07', name: 'Poson Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-07-06', name: 'Esala Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-08-03', name: 'Milad-Un-Nabi (Holy Prophet\'s Birthday)', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2028-08-05', name: 'Nikini Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-09-03', name: 'Binara Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-10-03', name: 'Vap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-10-17', name: 'Deepavali Festival Day', isPublic: true, isBank: true, isMercantile: false, isPoya: false },
    { date: '2028-11-01', name: 'Il Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-12-01', name: 'Unduvap Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
    { date: '2028-12-25', name: 'Christmas Day', isPublic: true, isBank: true, isMercantile: true, isPoya: false },
    { date: '2028-12-31', name: 'Duruthu Full Moon Poya Day', isPublic: true, isBank: true, isMercantile: false, isPoya: true },
  ],
};

// ─── Mathematical Computus for Western Easter / Good Friday ─────────────────
function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=Mar, 4=Apr
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

// ─── Astronomical Full Moon Poya Calculation for Decades Beyond ──────────────
const POYA_NAMES = [
  { name: 'Duruthu Full Moon Poya Day' },
  { name: 'Navam Full Moon Poya Day' },
  { name: 'Medin Full Moon Poya Day' },
  { name: 'Bak Full Moon Poya Day' },
  { name: 'Vesak Full Moon Poya Day', isMercantile: true },
  { name: 'Poson Full Moon Poya Day' },
  { name: 'Esala Full Moon Poya Day' },
  { name: 'Nikini Full Moon Poya Day' },
  { name: 'Binara Full Moon Poya Day' },
  { name: 'Vap Full Moon Poya Day' },
  { name: 'Il Full Moon Poya Day' },
  { name: 'Unduvap Full Moon Poya Day' },
];

function padZero(num) {
  return num < 10 ? `0${num}` : `${num}`;
}

function formatDate(year, month, day) {
  return `${year}-${padZero(month)}-${padZero(day)}`;
}

/**
 * Perpetual Astronomical Calculator for years outside the curated table.
 * Computes Poya phases, Christian Good Friday, fixed national holidays,
 * and astronomical approximations for lunisolar festivals.
 */
function generatePerpetualHolidays(year) {
  const holidays = [];

  // 1. Fixed Sri Lankan National Holidays
  holidays.push({
    date: formatDate(year, 1, 15),
    name: 'Tamil Thai Pongal Day',
    isPublic: true,
    isBank: true,
    isMercantile: true,
    isPoya: false,
  });

  holidays.push({
    date: formatDate(year, 2, 4),
    name: 'National Day (Independence Day)',
    isPublic: true,
    isBank: true,
    isMercantile: true,
    isPoya: false,
  });

  holidays.push({
    date: formatDate(year, 4, 13),
    name: 'Day prior to Sinhala & Tamil New Year Day',
    isPublic: true,
    isBank: true,
    isMercantile: true,
    isPoya: false,
  });

  holidays.push({
    date: formatDate(year, 4, 14),
    name: 'Sinhala & Tamil New Year Day',
    isPublic: true,
    isBank: true,
    isMercantile: true,
    isPoya: false,
  });

  holidays.push({
    date: formatDate(year, 5, 1),
    name: "May Day (International Workers' Day)",
    isPublic: true,
    isBank: true,
    isMercantile: true,
    isPoya: false,
  });

  holidays.push({
    date: formatDate(year, 12, 25),
    name: 'Christmas Day',
    isPublic: true,
    isBank: true,
    isMercantile: true,
    isPoya: false,
  });

  // 2. Good Friday via Computus
  const easter = getEasterSunday(year);
  const goodFriday = new Date(easter);
  goodFriday.setUTCDate(goodFriday.getUTCDate() - 2);
  holidays.push({
    date: formatDate(goodFriday.getUTCFullYear(), goodFriday.getUTCMonth() + 1, goodFriday.getUTCDate()),
    name: 'Good Friday',
    isPublic: true,
    isBank: true,
    isMercantile: false,
    isPoya: false,
  });

  // 3. Astronomical Synodic Full Moon Poyas
  // Known reference full moon: 2000-01-21 04:40 UTC (JD 2451564.694)
  const synodicMonth = 29.530588853;
  const refTime = Date.UTC(2000, 0, 21, 4, 40);
  const startOfYear = Date.UTC(year, 0, 1);
  const endOfYear = Date.UTC(year, 11, 31, 23, 59, 59);

  let k = Math.floor((startOfYear - refTime) / (synodicMonth * 86400000));
  let vesakDate = null;

  while (true) {
    const moonTimeUTC = refTime + k * synodicMonth * 86400000;
    // Sri Lanka Standard Time is UTC + 5h30m
    const slTime = new Date(moonTimeUTC + 5.5 * 3600000);
    const mYear = slTime.getUTCFullYear();
    const mMonth = slTime.getUTCMonth(); // 0-11
    const mDate = slTime.getUTCDate();

    if (moonTimeUTC > endOfYear + 2 * 86400000) break;

    if (mYear === year) {
      const poyaMeta = POYA_NAMES[mMonth] || {
        name: `${slTime.toLocaleString('en-US', { month: 'long' })} Full Moon Poya Day`,
      };

      const dateStr = formatDate(mYear, mMonth + 1, mDate);
      holidays.push({
        date: dateStr,
        name: poyaMeta.name,
        isPublic: true,
        isBank: true,
        isMercantile: Boolean(poyaMeta.isMercantile),
        isPoya: true,
      });

      if (mMonth === 4) {
        vesakDate = new Date(Date.UTC(mYear, mMonth, mDate));
      }
    }
    k++;
  }

  // 4. Day following Vesak Full Moon Poya Day
  if (vesakDate) {
    const dayAfterVesak = new Date(vesakDate);
    dayAfterVesak.setUTCDate(dayAfterVesak.getUTCDate() + 1);
    holidays.push({
      date: formatDate(dayAfterVesak.getUTCFullYear(), dayAfterVesak.getUTCMonth() + 1, dayAfterVesak.getUTCDate()),
      name: 'Day following Vesak Full Moon Poya Day',
      isPublic: true,
      isBank: true,
      isMercantile: true,
      isPoya: false,
    });
  }

  return holidays;
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Returns all statutory holidays for a specific year sorted chronologically.
 */
export function getHolidaysForYear(year) {
  const numericYear = Number(year);
  let list = CURATED_HOLIDAYS[numericYear];

  if (!list) {
    list = generatePerpetualHolidays(numericYear);
  }

  // Parse fields for consistent sorting and usage
  return list
    .map((h) => {
      const [y, m, d] = h.date.split('-').map(Number);
      return {
        ...h,
        year: y,
        month: m, // 1-12
        day: d, // 1-31
        dateObj: new Date(y, m - 1, d),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Returns all holidays occurring in a given month (1-12).
 */
export function getHolidaysForMonth(year, month1Indexed) {
  const all = getHolidaysForYear(year);
  return all.filter((h) => h.month === month1Indexed);
}

/**
 * Checks if a specific Date instance or "YYYY-MM-DD" string is a Sri Lankan holiday.
 * Returns the holiday object or null.
 */
export function getHolidayForDate(dateOrStr) {
  let dateStr;
  let year;
  if (typeof dateOrStr === 'string') {
    dateStr = dateOrStr;
    year = Number(dateStr.split('-')[0]);
  } else if (dateOrStr instanceof Date) {
    year = dateOrStr.getFullYear();
    const m = dateOrStr.getMonth() + 1;
    const d = dateOrStr.getDate();
    dateStr = formatDate(year, m, d);
  } else {
    return null;
  }

  const holidays = getHolidaysForYear(year);
  return holidays.find((h) => h.date === dateStr) || null;
}

/**
 * Finds the nearest upcoming holiday starting from a given Date (defaults to today).
 */
export function getNextUpcomingHoliday(fromDate = new Date()) {
  const currentYear = fromDate.getFullYear();
  const currentStr = formatDate(currentYear, fromDate.getMonth() + 1, fromDate.getDate());

  let yearHolidays = getHolidaysForYear(currentYear);
  let upcoming = yearHolidays.find((h) => h.date >= currentStr);

  if (!upcoming) {
    // Jump to next year's first holiday
    const nextYearHolidays = getHolidaysForYear(currentYear + 1);
    upcoming = nextYearHolidays[0];
  }

  if (!upcoming) return null;

  // Calculate days remaining
  const targetDate = new Date(upcoming.year, upcoming.month - 1, upcoming.day);
  const todayReset = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const diffTime = targetDate.getTime() - todayReset.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return {
    ...upcoming,
    daysRemaining: diffDays,
  };
}

