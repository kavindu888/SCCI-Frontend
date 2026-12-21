import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Pencil, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormDialog } from '@/components/common/FormDialog';
import { Chip } from '@/components/common/Chip';
import DatePicker from '@/components/common/DatePicker';
import { Field, inputClass } from '@/components/services/ServiceDialogs';
import { apiErrorMessage } from '@/api/client';
import { addRatingEntry, getRating } from '@/api/stage3.api';
import { isoToDisplay, todayIso } from '@/lib/dates';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { BLACKLISTED } from '@/lib/rating';
import { PERMISSIONS } from '@/lib/permissions';
import { BlacklistForm } from './Blacklist';
import RatingHistory from './RatingHistory';
import { RatingBadge, StarPicker } from './RatingStars';

function useSaver(close) {
  const queryClient = useQueryClient();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (action, done) => {
    setBusy(true);
    setError('');
    try {
      await action();
      toast.success(done);
      await queryClient.invalidateQueries();
      close();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return { error, busy, run };
}

/** The rating dialog. Blacklisting is a separate strict form; a blacklisted account opens straight into removal. */
export function RatingDialogBody({ participantId, rating, close }) {
  const { can } = useCurrentUser();
  const admin = can(PERMISSIONS.Admin.Settings);
  const [blacklisting, setBlacklisting] = useState(false);
  if (rating.colour === BLACKLISTED) {
    if (admin) return <BlacklistForm participantId={participantId} mode="remove" blacklist={rating.blacklist} currentStar={rating.starColour} close={close} />;
    return (
      <div className="space-y-3" data-testid="blacklist-readonly">
        <div role="alert" className="blacklist-box space-y-1 rounded-xl p-3 text-xs font-semibold">
          <RatingBadge value={BLACKLISTED} />
          <p>This person is blacklisted. Only a System Administrator can change it.</p>
        </div>
        <div className="flex justify-end"><Button type="button" variant="outline" size="sm" onClick={close}>Close</Button></div>
      </div>
    );
  }
  if (blacklisting) return <BlacklistForm participantId={participantId} mode="set" currentStar={rating.colour} close={close} onBack={() => setBlacklisting(false)} />;
  return <EntryForm participantId={participantId} rating={rating} close={close} onBlacklist={admin ? () => setBlacklisting(true) : null} />;
}

function EntryForm({ participantId, rating, close, onBlacklist }) {
  const { error, busy, run } = useSaver(close);
  const [colour, setColour] = useState('');
  const [note, setNote] = useState('');
  const [correction, setCorrection] = useState(false);
  const [date, setDate] = useState(todayIso());
  const [reason, setReason] = useState('');
  const [leader, setLeader] = useState(rating.futureLeader ? 'yes' : 'no');
  const [leaderNote, setLeaderNote] = useState(rating.futureLeaderNote ?? '');

  const submit = (e) => {
    e.preventDefault();
    const body = { colour: colour || null, note, entryDate: date || null, reason };
    if (correction && colour && colour !== rating.colour) body.isCorrection = true;
    if ((leader === 'yes') !== rating.futureLeader || leaderNote !== (rating.futureLeaderNote ?? '')) {
      body.futureLeader = leader === 'yes';
      body.futureLeaderNote = leaderNote;
    }
    return run(() => addRatingEntry(participantId, body), 'Rating saved.');
  };
  return (
    <form onSubmit={submit} className="space-y-3" noValidate data-testid="rating-form">
      <div className="space-y-1">
        <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Rating (leave as it is to only add a note)</span>
        <div className="flex flex-wrap items-center gap-4">
          <StarPicker value={colour} onChange={setColour} current={rating.colour} />
          {onBlacklist && (
            <div className="border-l border-slate-200 pl-4 dark:border-slate-700">
              <button type="button" onClick={onBlacklist} data-testid="blacklist-open" className="blacklist-pill blacklist-button focus-visible:ring-2 focus-visible:ring-[#2563EB]">
                <Star aria-hidden="true" className="h-4 w-4 shrink-0" fill="currentColor" /> Blacklist this person
              </button>
            </div>
          )}
        </div>
        {onBlacklist && <p className="text-[11px] text-slate-600 dark:text-slate-400">Blacklist needs a mandatory reason and is visible to administrators only.</p>}
      </div>
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
        <input type="checkbox" checked={correction} onChange={(e) => setCorrection(e.target.checked)} />
        This is a correction of a mistake
      </label>
      <Field label="Note">
        <textarea aria-label="Note" className={`${inputClass} h-auto py-2`} rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <div className="space-y-1">
        <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Date</span>
        <DatePicker aria-label="Date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Future leader (optional)">
            <select aria-label="Future leader" className={inputClass} value={leader} onChange={(e) => setLeader(e.target.value)}>
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </Field>
          <Field label="Future leader note (optional)">
            <input aria-label="Future leader note" className={inputClass} maxLength={1000} value={leaderNote} onChange={(e) => setLeaderNote(e.target.value)} />
          </Field>
      </div>
      <Field label="Reason (optional)">
        <input aria-label="Reason" className={inputClass} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Kept in the history" />
      </Field>
      {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={close}>Cancel</Button>
        <Button type="submit" size="sm" disabled={busy}>{busy ? 'Saving…' : 'Save rating'}</Button>
      </div>
    </form>
  );
}

/** Current status: the rating, or the red Blacklisted block. */
function Status({ data }) {
  const b = data.blacklist;
  return (
    <div data-testid="rating-status" className={b ? 'history-card-red space-y-1 rounded-xl border border-l-4 px-4 py-3 text-xs' : 'flex flex-wrap items-center gap-3 text-xs'}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-semibold">{b ? 'Current status:' : 'Current rating:'}</span> <RatingBadge value={data.colour} />
        {data.futureLeader && <Chip tone="blue">Future leader</Chip>}
        {data.futureLeaderNote && <span className="text-slate-600 dark:text-slate-300">{data.futureLeaderNote}</span>}
        {!b && data.updatedAt && <span className="text-slate-600 dark:text-slate-400">Updated {isoToDisplay(String(data.updatedAt).slice(0, 10))}{data.updatedBy ? ` by ${data.updatedBy}` : ''}</span>}
      </div>
      {b && <p className="history-red-text break-words font-bold">Blacklisted — {b.reason} (since {isoToDisplay(b.since)} {b.sinceTime})</p>}
    </div>
  );
}

/** Admin-only "Rating" tab of a member account. A link with ?tab=rating brings it into view and focuses it. */
export default function RatingTab({ participant }) {
  const [open, setOpen] = useState(false);
  const [params] = useSearchParams();
  const linked = params.get('tab') === 'rating';
  const section = useRef(null);
  const { data, isError, error } = useQuery({ queryKey: ['rating', participant.id], queryFn: () => getRating(participant.id) });
  const ready = Boolean(data);
  useEffect(() => {
    if (!linked || !ready) return;
    section.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView?.({ block: 'start' });
  }, [linked, ready]);
  return (
    <div ref={section} tabIndex={-1} id="rating" role="region" aria-label="Member rating" className="scroll-mt-24 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]">
      <Card data-testid="rating-tab">
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Member rating</h3>
              <p className="text-[11px] text-slate-500">Only administrators and staff see this. The member never does.</p>
            </div>
            <Button type="button" size="sm" disabled={!data} onClick={() => setOpen(true)} data-testid="rating-add">
              <Pencil className="mr-1.5 h-3.5 w-3.5" /> Change rating / add note
            </Button>
          </div>
          {isError && <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>}
          {data && (
            <>
              <Status data={data} />
              {data.autoScore != null && <p className="text-xs text-slate-500">Automatic score: {data.autoScore}</p>}
              <RatingHistory participantId={participant.id} name={participant.displayName}
                incomplete={new Set((data.log ?? []).filter((l) => l.incomplete).map((l) => l.id))} />
            </>
          )}
          {open && data && (
            <FormDialog open onOpenChange={() => setOpen(false)} title="Change rating / add note"
              description={[participant.displayName, participant.identifier].filter(Boolean).join(' · ')}>
              {(close) => <RatingDialogBody participantId={participant.id} rating={data} close={close} />}
            </FormDialog>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
