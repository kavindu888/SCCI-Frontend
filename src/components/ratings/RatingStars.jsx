import { useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { BLACKLISTED, RATING_KEY, RATING_LEVELS, UNRATED, ratingAria, ratingOf, starsWord } from '@/lib/rating';
import { cn } from '@/lib/utils';

// The one place a member rating is drawn. Colour is never the only signal: the number of filled stars is always there,
// with the name in the label pill, the filters and the picker. Colours are the --rating-* tokens in index.css.

function StarIcon({ filled, className }) {
  return <Star aria-hidden="true" data-filled={filled ? 'true' : 'false'} strokeWidth={1.75} className={cn('rating-star', filled && 'rating-star-on', className)} />;
}

/** Five stars, `count` of them filled in the level colour. Decorative: the caller gives the accessible name. */
function StarRow({ count, className, iconClass = 'h-3.5 w-3.5' }) {
  return (
    <span aria-hidden="true" className={cn('inline-flex shrink-0 items-center gap-0.5', className)}>
      {[1, 2, 3, 4, 5].map((n) => <StarIcon key={n} filled={n <= count} className={iconClass} />)}
    </span>
  );
}

/** Stars only (filled count in the level colour). Unrated draws nothing: use RatingBadge for the grey pill. */
export function RatingStars({ value, className, iconClass }) {
  const level = ratingOf(value);
  if (!level) return null;
  return (
    <span role="img" aria-label={ratingAria(value)} data-testid="rating-stars" data-stars={level.stars} className={cn(`rating-l${level.stars} inline-flex`, className)}>
      <StarRow count={level.stars} iconClass={iconClass} />
    </span>
  );
}

/** Stars plus the label pill ("Good"); Unrated is a neutral grey pill with no stars. */
export function RatingBadge({ value, label = true, className }) {
  // Never colour alone: the white star and the word are always there.
  if (value === BLACKLISTED) {
    return (
      <span role="img" aria-label={ratingAria(value)} title="Blacklisted person" data-testid="rating-badge" data-colour={BLACKLISTED} data-stars="0"
        className={cn('blacklist-pill', className)}>
        <Star aria-hidden="true" className="h-3 w-3 shrink-0" fill="currentColor" />
        {BLACKLISTED}
      </span>
    );
  }
  const level = ratingOf(value);
  if (!level) {
    return (
      <span data-testid="rating-badge" data-colour={UNRATED} data-stars="0" className={cn('rating-pill rating-pill-none', className)}>
        {UNRATED}
      </span>
    );
  }
  return (
    <span role="img" aria-label={ratingAria(value)} title={`${level.stars} ${starsWord(level.stars)}, ${level.name}`}
      data-testid="rating-badge" data-colour={level.value} data-stars={level.stars}
      className={cn(`rating-l${level.stars} inline-flex items-center gap-1.5 whitespace-nowrap align-middle`, className)}>
      <StarRow count={level.stars} />
      {label && <span className="rating-pill">{level.name}</span>}
    </span>
  );
}

/** Multi-select filter: one chip per level (small star in the level colour + number) and Unrated, with the key line. */
export function RatingFilter({ value, onChange, testId }) {
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const chip = 'inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-[12px] font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800';
  return (
    <div role="group" aria-label="Rating" data-testid={testId} className="space-y-1">
      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Rating</span>
      <div className="flex flex-wrap gap-1.5">
        {RATING_LEVELS.map((l) => {
          const on = value.includes(l.value);
          return (
            <button key={l.value} type="button" aria-pressed={on} onClick={() => toggle(l.value)}
              aria-label={`${l.stars} ${starsWord(l.stars)}, ${l.name}`} title={l.name}
              className={cn(`rating-l${l.stars}`, chip, on ? 'rating-chip-on' : 'border-[color:var(--glass-border)]')}>
              <StarIcon filled className="h-3.5 w-3.5" />
              <span>{l.stars}</span>
            </button>
          );
        })}
        <button type="button" aria-pressed={value.includes(UNRATED)} onClick={() => toggle(UNRATED)}
          className={cn(chip, value.includes(UNRATED) ? 'border-slate-500 bg-slate-500/10' : 'border-[color:var(--glass-border)]')}>
          {UNRATED}
        </button>
        <span aria-hidden="true" data-testid="rating-filter-divider" className="mx-0.5 w-px self-stretch bg-slate-300 dark:bg-slate-700" />
        <button type="button" aria-pressed={value.includes(BLACKLISTED)} onClick={() => toggle(BLACKLISTED)} aria-label="Blacklisted person"
          className={cn('blacklist-pill', value.includes(BLACKLISTED) && 'blacklist-chip-on')}>
          <Star aria-hidden="true" className="h-3 w-3 shrink-0" fill="currentColor" />
          {BLACKLISTED}
        </button>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{RATING_KEY}</p>
    </div>
  );
}

const byStars = (n) => RATING_LEVELS.find((l) => l.stars === n);

/**
 * Five large stars as a radio group. Mouse: hover previews, click selects. Keyboard: arrows (and Home / End) move and
 * preview, Enter or Space selects. `value` is a stored rating value or '' for "no change"; Clear goes back to ''.
 */
export function StarPicker({ value, onChange, current }) {
  const selected = ratingOf(value)?.stars ?? 0;
  const [preview, setPreview] = useState(0);
  const [focus, setFocus] = useState(0);
  const buttons = useRef([]);
  const shown = preview || selected;
  const tabStop = focus || selected || 1;

  const move = (n) => {
    const next = Math.min(5, Math.max(1, n));
    setFocus(next);
    setPreview(next);
    buttons.current[next - 1]?.focus();
  };
  const onKeyDown = (e, n) => {
    const to = { ArrowRight: n + 1, ArrowUp: n + 1, ArrowLeft: n - 1, ArrowDown: n - 1, Home: 1, End: 5 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      move(to);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(n);
    }
  };
  const choose = (n) => {
    setFocus(n);
    setPreview(0);
    onChange(byStars(n).value);
  };

  return (
    <div className="space-y-2" data-testid="star-picker">
      <div role="radiogroup" aria-label="Rating" className={cn('flex gap-1', shown && `rating-l${shown}`)}
        onMouseLeave={() => setPreview(0)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) { setPreview(0); setFocus(0); } }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} ref={(el) => { buttons.current[n - 1] = el; }} type="button" role="radio" aria-checked={selected === n}
            aria-label={`${n} ${starsWord(n)}, ${byStars(n).name}`} tabIndex={tabStop === n ? 0 : -1}
            onClick={() => choose(n)} onMouseEnter={() => setPreview(n)} onKeyDown={(e) => onKeyDown(e, n)}
            className="rounded-lg p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]">
            <StarIcon filled={n <= shown} className="h-9 w-9" />
          </button>
        ))}
      </div>
      <div className="flex min-h-[1.75rem] flex-wrap items-center gap-2 text-xs">
        {selected ? (
          <>
            <span data-testid="star-picker-selected" className={`rating-l${selected} rating-pill`}>
              <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full bg-current" />
              {selected} {starsWord(selected)} · {byStars(selected).name}
            </span>
            <button type="button" onClick={() => { setPreview(0); setFocus(0); onChange(''); }} className="font-semibold text-[#1B3E9C] hover:underline dark:text-sky-400">
              Clear
            </button>
          </>
        ) : (
          <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">No change. Current: <RatingBadge value={current} /></span>
        )}
      </div>
    </div>
  );
}
