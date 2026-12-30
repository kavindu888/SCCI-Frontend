import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import { checkBlacklist } from '@/api/stage3.api';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { PERMISSIONS } from '@/lib/permissions';
import { RatingBadge } from './RatingStars';
import { cn } from '@/lib/utils';

/** Warning boxes for blacklist matches ({ message, link, colour }). Red = red box, Orange = amber box. Never blocks anything. */
export function BlacklistWarnings({ matches, className }) {
  if (!matches?.length) return null;
  return (
    <div className={cn('space-y-2', className)} data-testid="blacklist-warnings">
      {matches.map((m, i) => (
        <div key={`${m.link}-${i}`} role="alert" data-testid="blacklist-warning" data-colour={m.colour}
          className={cn('flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-semibold',
            m.colour === 'Red' ? 'border-rose-600/60 bg-rose-600/10 text-rose-800 dark:text-rose-200' : 'border-amber-500/70 bg-amber-400/15 text-amber-900 dark:text-amber-200')}>
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">
            <RatingBadge value={m.colour} className="mr-1.5" />
            {m.message}{' '}
            {m.link && <Link to={m.link} className="underline">Open the account</Link>}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Live blacklist check of a NIC / passport value (staff only; others see nothing). Returns the matches to show with <BlacklistWarnings/>. */
export function useBlacklistCheck(nic, exceptParticipantId) {
  const { can } = useCurrentUser();
  const allowed = can(PERMISSIONS.Rating.Manage);
  const [matches, setMatches] = useState([]);
  useEffect(() => {
    const value = (nic || '').trim();
    if (!allowed || value.length < 5) { setMatches([]); return undefined; }
    let live = true;
    const timer = setTimeout(() => {
      checkBlacklist(value, exceptParticipantId).then((r) => live && setMatches(r.matches ?? [])).catch(() => live && setMatches([]));
    }, 400);
    return () => { live = false; clearTimeout(timer); };
  }, [nic, exceptParticipantId, allowed]);
  return matches;
}

/** Red banner on an account page / list row for a Red or Orange rating. */
export function RatingBanner({ colour }) {
  if (colour !== 'Red' && colour !== 'Orange') return null;
  const red = colour === 'Red';
  return (
    <div role="alert" data-testid="rating-banner" data-colour={colour}
      className={cn('flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold',
        red ? 'border-rose-600/70 bg-rose-600/15 text-rose-800 dark:text-rose-200' : 'border-amber-500/70 bg-amber-400/15 text-amber-900 dark:text-amber-200')}>
      <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
      <RatingBadge value={colour} />
      {red ? 'This member is rated 1 star (Very poor). Please review before any approval or payment.' : 'This member is rated 2 stars (Poor). Please review.'}
    </div>
  );
}
