import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

// Release 1.1 Stage 3: whatever registration path saved a person (new, existing-member / legacy, club affiliate, representative,
// bulk import, application), the API lists blacklist matches in `blacklistMatches`. They are shown as a warning that stays until
// closed. It never blocks or undoes the save.
export function matchesIn(body) {
  if (!body || typeof body !== 'object') return [];
  const found = [];
  const walk = (o, depth) => {
    if (!o || typeof o !== 'object' || depth > 2) return;
    if (Array.isArray(o.blacklistMatches)) {
      for (const m of o.blacklistMatches) found.push(m.match ?? m);
    }
    if (Array.isArray(o)) o.forEach((x) => walk(x, depth + 1));
    else Object.values(o).forEach((x) => { if (x && typeof x === 'object' && !Array.isArray(x)) walk(x, depth + 1); });
  };
  walk(body, 0);
  return found.filter((m) => m?.message);
}

export function announceBlacklist(body) {
  const seen = new Set();
  for (const m of matchesIn(body)) {
    const key = `${m.participantId}|${m.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    toast.custom((t) => (
      <div role="alert" data-testid="blacklist-toast" data-colour={m.colour}
        className={`max-w-md rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${m.colour === 'Red' ? 'border-rose-600 bg-rose-50 text-rose-900' : 'border-amber-500 bg-amber-50 text-amber-900'}`}>
        <p>{m.message}</p>
        <p className="mt-1 flex gap-3">
          {m.link && <Link to={m.link} onClick={() => toast.dismiss(t.id)} className="underline">Open the account</Link>}
          <button type="button" className="underline" onClick={() => toast.dismiss(t.id)}>Close</button>
        </p>
      </div>
    ), { id: `blacklist-${key}`, duration: Infinity });
  }
}
