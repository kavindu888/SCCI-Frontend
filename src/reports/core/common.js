import { fmtDate } from './pdfKit';
import { todayDate } from '../../lib/dates';

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function presetRange(preset) {
  const today = todayDate();
  if (preset === 'this-year') return [`${today.getFullYear()}-01-01`, iso(today)];
  if (preset === 'last-year') return [`${today.getFullYear() - 1}-01-01`, `${today.getFullYear() - 1}-12-31`];
  const start = new Date(today);
  start.setFullYear(today.getFullYear() - 1);
  return [iso(start), iso(today)];
}

export const num = (n) => (n === null || n === undefined || n === '' ? '-' : Number(n).toLocaleString('en-US'));
export const pct = (n) => `${Number(n ?? 0).toFixed(1).replace(/\.0$/, '')}%`;
export const amt = (n) => (n === null || n === undefined || n === '' ? '-' : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const money = (n) => (n === null || n === undefined || n === '' ? '-' : `LKR ${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
export const dmy = (v) => (v ? fmtDate(String(v).length === 10 ? `${v}T00:00:00` : v) : '');
