import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowRight, OctagonX, Star, TriangleAlert } from 'lucide-react';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { apiErrorMessage } from '@/api/client';
import { blacklistPerson, checkBlacklisted, getRating, removeBlacklist } from '@/api/stage3.api';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isoToDisplay } from '@/lib/dates';
import { PERMISSIONS } from '@/lib/permissions';
import { askBlacklist, forgetOverride, matchKey, MIN_REASON, rememberOverride, setBlacklistPopup } from '@/lib/blacklist';
import { RatingBadge, RatingStars } from './RatingStars';

const label = 'block text-xs font-semibold text-slate-700 dark:text-slate-200';
const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

function ReasonField({ value, onChange, what, placeholder }) {
  const left = MIN_REASON - value.trim().length;
  return (
    <label className="block space-y-1">
      <span className={label}>{what} (required)</span>
      <textarea aria-label={what} placeholder={placeholder} className={input} rows={3} maxLength={500} value={value} onChange={(e) => onChange(e.target.value)} />
      <span className="block text-[11px] text-slate-600 dark:text-slate-400">{left > 0 ? `At least ${MIN_REASON} characters (${left} more).` : 'Kept permanently in the history.'}</span>
    </label>
  );
}

function PopupBody({ request, done }) {
  const [overriding, setOverriding] = useState(false);
  const [reason, setReason] = useState('');
  return (
    <AlertDialogContent className="blacklist-dialog max-h-[90vh] gap-0 overflow-y-auto border-2 border-[#DC2626] p-0 dark:border-[#DC2626]" data-testid="blacklist-popup">
      <div className="blacklist-head flex items-center gap-4 px-6 py-5 text-white">
        <span aria-hidden="true" className="blacklist-mark"><Star className="h-7 w-7" fill="currentColor" /></span>
        <div>
          <AlertDialogTitle className="text-lg font-bold text-white">BLACKLISTED PERSON</AlertDialogTitle>
          <p className="text-xs">Registration and services are blocked</p>
        </div>
      </div>
      <div className="space-y-4 p-6">
        <p className="text-xs text-slate-600 dark:text-slate-400">A match was found while entering this application:</p>
        {request.matches.map((m) => (
          <dl key={m.entryId} className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-2 rounded-xl border border-slate-200 bg-slate-100 p-4 text-xs dark:border-slate-700 dark:bg-slate-800/70">
            <dt className="text-slate-600 dark:text-slate-400">Name</dt><dd className="break-words font-bold">{m.name}</dd>
            <dt className="text-slate-600 dark:text-slate-400">NIC / Reg. No</dt><dd className="break-all font-bold">{m.identity || m.number || 'Not recorded'}</dd>
            <dt className="text-slate-600 dark:text-slate-400">Blacklisted on</dt><dd className="font-bold">{isoToDisplay(m.since)}</dd>
            <dt className="text-slate-600 dark:text-slate-400">Reason</dt><dd className="break-words font-bold">{m.reason}</dd>
          </dl>
        ))}
        <div className="space-y-1">
          <AlertDialogDescription className="history-red-text text-sm font-bold">This person cannot be registered or given any chamber service.</AlertDialogDescription>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">Only a System Administrator can override this, with a written reason. Every attempt is logged.</p>
        </div>
        {overriding && (
          <div className="space-y-2" data-testid="blacklist-override">
            <ReasonField what="Override reason" value={reason} onChange={setReason} />
            <Button type="button" size="sm" className="bg-[#DC2626] text-white hover:bg-[#B91C1C] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C]" disabled={reason.trim().length < MIN_REASON} onClick={() => done(reason.trim())}>
              Override once and continue
            </Button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          {request.canOverride && !overriding
            ? <Button type="button" variant="outline" size="sm" onClick={() => setOverriding(true)}>Admin override…</Button>
            : <span />}
          <AlertDialogCancel className="mt-0 h-9 border-0 bg-[#DC2626] px-6 text-xs font-bold text-white hover:bg-[#B91C1C] hover:text-white dark:bg-[#DC2626] dark:hover:bg-[#B91C1C]">Cancel this application</AlertDialogCancel>
        </div>
      </div>
    </AlertDialogContent>
  );
}

/** Mounted once (App.jsx): the popup for every refused registration or service. */
export function BlacklistPopupHost() {
  const [request, setRequest] = useState(null);
  const current = useRef(null);
  useEffect(() => setBlacklistPopup((next) => {
    current.current?.resolve(null);
    current.current = next;
    setRequest(next);
  }), []);
  const done = (reason) => {
    const open = current.current;
    current.current = null;
    setRequest(null);
    open?.resolve(reason);
  };
  return (
    <AlertDialog open={request !== null} onOpenChange={(open) => { if (!open) done(null); }}>
      {request && <PopupBody key={matchKey(request.matches)} request={request} done={done} />}
    </AlertDialog>
  );
}

const looksComplete = {
  nic: (v) => v.length >= 8,
  regNo: (v) => v.length >= 3 && /\d/.test(v),
  name: (v) => v.length >= 5,
};

/**
 * Placed next to a NIC / registration number input, or beside a chosen account: says when it is blacklisted, and shows
 * the popup once. Staff only. `onCancel` runs when "Cancel this application" is chosen.
 */
export function BlacklistCheck({ nic, regNo, name, participantId, onCancel, popup = true }) {
  const { can } = useCurrentUser();
  const allowed = can(PERMISSIONS.Rating.Manage);
  const [result, setResult] = useState(null);
  const cancel = useRef(onCancel);
  useEffect(() => { cancel.current = onCancel; });
  const values = {
    nic: (nic || '').trim(), regNo: (regNo || '').trim(), name: (name || '').trim(), participantId: participantId || '',
  };
  const ask = {
    nic: looksComplete.nic(values.nic) ? values.nic : '',
    regNo: looksComplete.regNo(values.regNo) ? values.regNo : '',
    name: looksComplete.name(values.name) ? values.name : '',
    participantId: values.participantId,
  };
  const key = ask.nic || ask.regNo || ask.participantId || ask.name ? JSON.stringify(ask) : '';

  useEffect(() => {
    if (!allowed || !key) return undefined;
    let live = true;
    const timer = setTimeout(() => {
      checkBlacklisted(JSON.parse(key)).then((r) => live && setResult({ key, ...r })).catch(() => live && setResult(null));
    }, 500);
    return () => { live = false; clearTimeout(timer); };
  }, [key, allowed]);

  const fresh = result && result.key === key ? result : null;
  const matches = fresh?.matches ?? [];
  const found = matchKey(matches);
  const latest = useRef(matches);
  useEffect(() => { latest.current = matches; });

  useEffect(() => {
    if (!found || !popup) return undefined;
    const shown = latest.current;
    askBlacklist({ matches: shown, canOverride: fresh?.canOverride }).then((reason) => {
      if (reason) rememberOverride(shown, reason);
      else cancel.current?.();
    });
    return () => forgetOverride(shown);
    // Once per set of matching entries, not per keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, popup]);

  if (matches.length) {
    return (
      <div role="alert" data-testid="blacklist-notice" className="blacklist-box flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-semibold">
        <OctagonX className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 break-words">
          <RatingBadge value="Blacklisted" className="mr-1.5" />
          {matches[0].name} — registration and services are blocked. {matches[0].reason} (since {isoToDisplay(matches[0].since)})
        </span>
      </div>
    );
  }
  if (fresh?.similarName) {
    return (
      <p data-testid="blacklist-similar" className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
        <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Similar name found in blacklist
      </p>
    );
  }
  return null;
}

/** Full-width banner of an account page. */
export function BlacklistBanner({ blacklist }) {
  if (!blacklist) return null;
  return (
    <div role="alert" data-testid="blacklist-banner" className="blacklist-box flex w-full items-start gap-3 rounded-xl px-4 py-3 text-sm font-bold">
      <OctagonX className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-words">Blacklisted — {blacklist.reason} (since {isoToDisplay(blacklist.since)}{blacklist.sinceTime ? ` ${blacklist.sinceTime}` : ''})</span>
    </div>
  );
}

/** The same banner on a page that only knows the account (member and application pages). Staff only. */
export function AccountBlacklistBanner({ participantId }) {
  const { can } = useCurrentUser();
  const { data } = useQuery({ queryKey: ['rating', participantId], queryFn: () => getRating(participantId), enabled: Boolean(participantId) && can(PERMISSIONS.Rating.Manage) });
  return <BlacklistBanner blacklist={data?.blacklist} />;
}

/** The strict form of the rating dialog: blacklisting, or removing a blacklist. System Administrator only. */
export function BlacklistForm({ participantId, mode, blacklist, currentStar, close, onBack }) {
  const queryClient = useQueryClient();
  const removing = mode === 'remove';
  const word = removing ? 'REMOVE' : 'BLACKLIST';
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = reason.trim().length >= MIN_REASON && confirm === word && !busy;

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError('');
    try {
      const body = { reason: reason.trim(), confirm };
      await (removing ? removeBlacklist(participantId, { ...body, colour: null }) : blacklistPerson(participantId, body));
      toast.success(removing ? 'Blacklist removed.' : 'Person blacklisted.');
      await queryClient.invalidateQueries();
      close();
    } catch (err) {
      setError(apiErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate data-testid="blacklist-form">
      <div className="flex items-center gap-6 text-xs">
        <div className="space-y-1">
          <span className={label}>Current</span>
          {removing ? <RatingBadge value="Blacklisted" /> : (currentStar && currentStar !== 'Unrated' && currentStar !== 'Blacklisted' ? <RatingStars value={currentStar} iconClass="h-5 w-5" /> : <RatingBadge value="Unrated" />)}
        </div>
        <ArrowRight aria-hidden="true" className="mt-4 h-4 w-4 text-slate-500" />
        <div className="space-y-1">
          <span className={label}>New</span>
          {removing ? (currentStar && currentStar !== 'Unrated' && currentStar !== 'Blacklisted' ? <RatingStars value={currentStar} iconClass="h-5 w-5" /> : <RatingBadge value="Unrated" />) : <RatingBadge value="Blacklisted" />}
        </div>
      </div>
      <div role="alert" className="blacklist-alert flex gap-3 rounded-xl p-4">
        <span aria-hidden="true" className="blacklist-bang">!</span>
        <div className="space-y-1">
          <p className="history-red-text text-sm font-bold">{removing ? 'You are removing a blacklist' : 'Blacklisting is a serious action'}</p>
          <p className="text-xs text-slate-800 dark:text-slate-100">
            {removing
              ? 'Use this only if the blacklist was entered by mistake or the case is resolved. The person will be able to register and use services again.'
              : 'This person will be blocked from registering and from every chamber service. Only a System Administrator can do this or reverse it later.'}
          </p>
          {removing && blacklist && <p className="text-[11px] text-slate-600 dark:text-slate-400">Blacklisted on {isoToDisplay(blacklist.since)} by {blacklist.by}: {blacklist.reason}</p>}
        </div>
      </div>
      <ReasonField what={removing ? 'Reason for this correction' : 'Reason'} value={reason} onChange={setReason}
        placeholder={removing ? 'e.g. Entered against the wrong NIC by mistake…' : 'e.g. Unpaid dues, misuse of chamber name…'} />
      <label className="block space-y-1">
        <span className={label}>Type {word} to confirm</span>
        <input aria-label={`Type ${word} to confirm`} className={input} autoComplete="off" spellCheck={false} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </label>
      <p className="text-[11px] text-slate-600 dark:text-slate-400">Saved in the rating history with your name, date and time. Cannot be hidden or deleted.</p>
      {error && <p role="alert" className="text-xs font-semibold text-[#DC2626] dark:text-[#F87171]">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={onBack ?? close}>{onBack ? 'Back' : 'Cancel'}</Button>
        <Button type="submit" size="sm" disabled={!ready} data-testid="blacklist-confirm"
          className={removing ? 'bg-[#B45309] text-white hover:bg-[#92400E] dark:bg-[#B45309] dark:hover:bg-[#92400E]' : 'bg-[#DC2626] text-white hover:bg-[#B91C1C] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C]'}>
          {busy ? 'Saving…' : removing ? 'Remove blacklist' : 'Blacklist this person'}
        </Button>
      </div>
    </form>
  );
}
