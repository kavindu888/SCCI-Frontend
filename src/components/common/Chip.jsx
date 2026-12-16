import React from 'react';
import {
  MapPin, Sprout, Award, UserRound, Accessibility, BadgeCheck, Clock, Info, ShieldCheck,
  Users, Contact, TriangleAlert, History,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// P7d-2: the one chip / status pill. Logo palette only: tinted fill + thin matching border + matching text,
// light and dark. Icons (lucide, 12px, stroke 2, text colour) are chosen here only, by `icon`.
const TONES = {
  green: 'border-[#2F9E44]/45 bg-[#2F9E44]/10 text-[#1f7a33] dark:border-[#2F9E44]/55 dark:bg-[#2F9E44]/15 dark:text-[#6fd38a]',
  amber: 'border-[#D9A021]/55 bg-[#D9A021]/12 text-[#8a6410] dark:border-[#D9A021]/55 dark:bg-[#D9A021]/15 dark:text-[#f0c766]',
  blue: 'border-[#2563EB]/45 bg-[#2563EB]/10 text-[#1B3E9C] dark:border-[#2563EB]/55 dark:bg-[#2563EB]/18 dark:text-[#8fb0ff]',
  cyan: 'border-[#1BA3C6]/55 bg-[#1BA3C6]/10 text-[#0e7390] dark:border-[#1BA3C6]/55 dark:bg-[#1BA3C6]/15 dark:text-[#5fd0ea]',
  grey: 'border-slate-400/60 bg-slate-500/10 text-slate-600 dark:border-slate-500/60 dark:bg-slate-400/10 dark:text-slate-300',
  red: 'border-[#C2362F]/45 bg-[#C2362F]/10 text-[#C2362F] dark:border-[#C2362F]/55 dark:bg-[#C2362F]/15 dark:text-[#f08a84]',
};

const ICONS = {
  district: MapPin,
  youth: Sprout,
  lifeMember: Award,
  womens: UserRound,
  differentlyAbled: Accessibility,
  member: BadgeCheck,
  inReview: Clock,
  pendingInfo: Info,
  recommended: ShieldCheck,
  affiliate: Users,
  directory: Contact,
  overdue: TriangleAlert,
  historical: History,
};

// Wing type (as stored) -> icon key. Unknown wings get no icon.
export function wingIconKey(wing) {
  const w = String(wing || '').toLowerCase().replace(/[^a-z]/g, '');
  if (w.includes('youth')) return 'youth';
  if (w.includes('life')) return 'lifeMember';
  if (w.includes('women')) return 'womens';
  if (w.includes('differently') || w.includes('abled')) return 'differentlyAbled';
  return undefined;
}

// Board wording for the stored wing type.
export function wingLabel(wing) {
  const w = String(wing || '');
  if (w === 'WomensWing') return "Women Entrepreneurs' Wing";
  if (w === 'DifferentlyAbledNetwork') return 'Differently-Abled Network';
  return w.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
}

export function Chip({ tone = 'grey', icon, size = 'sm', className, children, ...rest }) {
  const Icon = icon ? ICONS[icon] : null;
  return (
    <span
      {...rest}
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border font-semibold leading-none',
        size === 'lg' ? 'px-3 py-1.5 text-xs' : size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-[3px] text-[11px]',
        TONES[tone] || TONES.grey,
        className,
      )}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden />}
      {children}
    </span>
  );
}

export const DistrictChip = ({ children, ...p }) => <Chip tone="green" icon="district" {...p}>{children}</Chip>;
export const WingChip = ({ wing, children, ...p }) => (
  <Chip tone="blue" icon={wingIconKey(wing ?? children)} {...p}>{children}</Chip>
);

// Status pill: `kind` picks tone + icon.
const PILL = {
  member: ['green', 'member'],
  overdue: ['amber', 'overdue'],
  inReview: ['amber', 'inReview'],
  pendingInfo: ['amber', 'pendingInfo'],
  recommended: ['cyan', 'recommended'],
  affiliate: ['blue', 'affiliate'],
  directory: ['grey', 'directory'],
  historical: ['amber', 'historical'],
  deactivated: ['red', undefined],
  danger: ['red', undefined],
};

export function StatusPill({ kind = 'directory', size = 'md', className, children, ...rest }) {
  const [tone, icon] = PILL[kind] || PILL.directory;
  return <Chip tone={tone} icon={icon} size={size} className={className} {...rest}>{children}</Chip>;
}

export default Chip;

// P8-0b: the same tone classes as a string, for the few places that colour an element by state (ternaries, config maps).
export const chipTone = (tone = 'grey') => `border ${TONES[tone] || TONES.grey}`;
