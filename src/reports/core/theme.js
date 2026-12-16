// Shared report design system: one palette for PDF and Excel, in Colour and Black & white.
// Colour = the approved SCCI palette. B&W = pure greyscale for mono printers (dark grey table heads with white text,
// light grey zebra rows, status as text plus outlined badges, charts with grey shades AND hatching AND value labels).

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const COLOUR = {
  mode: 'colour',
  primary: '#1B3E9C',
  accent: '#1BA3C6',
  ok: '#2F9E44',
  gold: '#D9A021',
  danger: '#C2362F',
  ink: '#1B2233',
  muted: '#5B6478',
  faint: '#6B7488',
  line: '#DDE3F2',
  soft: '#F5F7FD',
  zebra: '#F6F8FD',
  headBg: '#1B3E9C',
  headFg: '#FFFFFF',
  chart: ['#1B3E9C', '#1BA3C6', '#2F9E44', '#D9A021', '#C2362F', '#8A94A6'],
  patterns: ['solid', 'solid', 'solid', 'solid', 'solid', 'solid'],
  // soft tints for KPI cards: [fill, border, number colour]
  tints: {
    blue: ['#EEF2FD', '#D5DDF5', '#1B3E9C'],
    green: ['#E8F6EC', '#CBE8D3', '#1E7A33'],
    gold: ['#FFF6DD', '#F1DFA8', '#8A5F00'],
    cyan: ['#E6F6FA', '#BFE5EE', '#0B7790'],
    red: ['#FBEAE9', '#F2C9C6', '#A3231D'],
    grey: ['#F1F3F8', '#DDE1EB', '#3B4458'],
  },
  badge: {
    ok: { fill: '#E5F5E9', text: '#1E6B30', stroke: null },
    info: { fill: '#E5ECFB', text: '#1B3E9C', stroke: null },
    warn: { fill: '#FFF1CC', text: '#7A5500', stroke: null },
    bad: { fill: '#FBE5E3', text: '#A3231D', stroke: null },
    neutral: { fill: '#ECEFF6', text: '#3B4458', stroke: null },
  },
};

const BW = {
  mode: 'bw',
  primary: '#1A1A1A',
  accent: '#444444',
  ok: '#2B2B2B',
  gold: '#555555',
  danger: '#000000',
  ink: '#000000',
  muted: '#333333',
  faint: '#444444',
  line: '#B9B9B9',
  soft: '#F2F2F2',
  zebra: '#F0F0F0',
  headBg: '#3A3A3A',
  headFg: '#FFFFFF',
  chart: ['#1A1A1A', '#5A5A5A', '#8C8C8C', '#B5B5B5', '#D3D3D3', '#EDEDED'],
  patterns: ['solid', 'hatch-fwd', 'cross', 'dots', 'hatch-back', 'horizontal'],
  tints: {
    blue: ['#F2F2F2', '#9A9A9A', '#000000'],
    green: ['#F2F2F2', '#9A9A9A', '#000000'],
    gold: ['#F2F2F2', '#9A9A9A', '#000000'],
    cyan: ['#F2F2F2', '#9A9A9A', '#000000'],
    red: ['#F2F2F2', '#9A9A9A', '#000000'],
    grey: ['#F2F2F2', '#9A9A9A', '#000000'],
  },
  badge: {
    ok: { fill: '#FFFFFF', text: '#000000', stroke: '#333333' },
    info: { fill: '#FFFFFF', text: '#000000', stroke: '#333333' },
    warn: { fill: '#FFFFFF', text: '#000000', stroke: '#333333' },
    bad: { fill: '#FFFFFF', text: '#000000', stroke: '#000000' },
    neutral: { fill: '#FFFFFF', text: '#000000', stroke: '#777777' },
  },
};

export function getTheme(mode) {
  const t = mode === 'bw' ? BW : COLOUR;
  return { ...t, rgb: (key) => hex(t[key] ?? key), hex };
}

/** Status text -> badge tone (text stays in the badge, so B&W never relies on colour alone). */
export function toneForStatus(text) {
  const s = String(text ?? '').toLowerCase();
  if (/^(active|paid|settled|approved|good standing|valid|yes|member)/.test(s)) return 'ok';
  if (/(grace|pending|partial|due|review|draft|submitted|committee|board|open|to verify)/.test(s)) return 'warn';
  if (/(arrears|overdue|deactivated|not approved|rejected|lapsed|expired|outstanding|unpaid|deleted)/.test(s)) return 'bad';
  return 'neutral';
}

export const argb = (h) => `FF${h.replace('#', '').toUpperCase()}`;
