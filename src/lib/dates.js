// Calendar-date helpers for the date picker. A date is always a "YYYY-MM-DD" string for the API and "DD/MM/YYYY" on
// screen. Nothing here converts through a time zone, so a day can never move by one.

const pad = (n, w = 2) => String(n).padStart(w, '0');

export const toIso = (y, m, d) => `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** { y, m, d } of a real calendar date, or null. */
export function parseIso(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''));
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) ? { y, m, d } : null;
}

export function isoToDisplay(value) {
  const p = parseIso(value);
  return p ? `${pad(p.d)}/${pad(p.m)}/${pad(p.y, 4)}` : '';
}

/** What a person typed or pasted (DD/MM/YYYY, also with . or -, or an ISO date) as ISO, or null. */
export function textToIso(text) {
  const t = String(text ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return parseIso(t) ? t : null;
  const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
  if (!match) return null;
  const iso = toIso(Number(match[3]), Number(match[2]), Number(match[1]));
  return parseIso(iso) ? iso : null;
}

/** Adds the slashes while someone types digits; leaves pasted dates alone. */
export function autoSlash(next, previous) {
  const iso = textToIso(next);
  if (iso && next.length >= 8) return isoToDisplay(iso);
  if (next.length < previous.length) return next; // deleting: never put a slash back
  const parts = next.replace(/[^\d/]/g, '').split('/');
  const out = [];
  for (let i = 0; i < parts.length && out.length < 3; i += 1) {
    let part = parts[i];
    // Digits typed past the end of a day or month move into the next part.
    while (out.length < 2 && part.length > 2) {
      out.push(part.slice(0, 2));
      part = part.slice(2);
    }
    out.push(part.slice(0, out.length === 2 ? 4 : 2));
  }
  let text = out.slice(0, 3).join('/');
  if (out.length < 3 && out[out.length - 1]?.length === 2) text += '/';
  return text;
}

export function addDays(iso, n) {
  const { y, m, d } = parseIso(iso);
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return toIso(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate());
}

export function addMonths(iso, n) {
  const { y, m, d } = parseIso(iso);
  const index = y * 12 + (m - 1) + n;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return toIso(year, month, Math.min(d, daysInMonth(year, month)));
}

/** 0 = Monday ... 6 = Sunday. */
export function weekday(iso) {
  const { y, m, d } = parseIso(iso);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/** Today in Sri Lanka, whatever the computer's time zone is. */
export const todayIso = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

/** The year in Sri Lanka today. */
export const currentYear = () => Number(todayIso().slice(0, 4));

/** Today in Sri Lanka as a Date at local midnight (for code that needs a Date object, such as age maths). */
export const todayDate = () => {
  const { y, m, d } = parseIso(todayIso());
  return new Date(y, m - 1, d);
};

/** True when the YYYY-MM-DD date is before today in Sri Lanka. */
export const isPastIso = (iso) => Boolean(iso) && String(iso).slice(0, 10) < todayIso();
