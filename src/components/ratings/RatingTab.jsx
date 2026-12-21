import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Lock, Pencil, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormDialog } from '@/components/common/FormDialog';
import { Chip } from '@/components/common/Chip';
import DatePicker from '@/components/common/DatePicker';
import { Field, RowTools, inputClass } from '@/components/services/ServiceDialogs';
import { apiErrorMessage } from '@/api/client';
import { addRatingEntry, getRating, updateRatingEntry } from '@/api/stage3.api';
import { isoToDisplay, todayIso } from '@/lib/dates';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { BLACKLISTED } from '@/lib/rating';
import { PERMISSIONS } from '@/lib/permissions';
import { BlacklistForm } from './Blacklist';
import { RatingBadge, StarPicker } from './RatingStars';

const th = 'px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500';
const td = 'px-3 py-2 align-top text-xs text-slate-700 dark:text-slate-200';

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
export function RatingDialogBody({ participantId, rating, entry, close }) {
  const { can } = useCurrentUser();
  const admin = can(PERMISSIONS.Admin.Settings);
  const [blacklisting, setBlacklisting] = useState(false);
  if (!entry && rating.colour === BLACKLISTED) {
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
  if (blacklisting) return <BlacklistForm participantId={participantId} mode="set" close={close} onBack={() => setBlacklisting(false)} />;
  return <EntryForm participantId={participantId} rating={rating} entry={entry} close={close} onBlacklist={admin ? () => setBlacklisting(true) : null} />;
}

function EntryForm({ participantId, rating, entry, close, onBlacklist }) {
  const { error, busy, run } = useSaver(close);
  const [colour, setColour] = useState('');
  const [note, setNote] = useState(entry?.note ?? '');
  const [date, setDate] = useState(entry?.date ?? todayIso());
  const [reason, setReason] = useState('');
  const [leader, setLeader] = useState(rating.futureLeader ? 'yes' : 'no');
  const [leaderNote, setLeaderNote] = useState(rating.futureLeaderNote ?? '');

  const submit = (e) => {
    e.preventDefault();
    if (entry) return run(() => updateRatingEntry(entry.id, { note, entryDate: date || null, reason }), 'Rating entry updated.');
    const body = { colour: colour || null, note, entryDate: date || null, reason };
    if ((leader === 'yes') !== rating.futureLeader || leaderNote !== (rating.futureLeaderNote ?? '')) {
      body.futureLeader = leader === 'yes';
      body.futureLeaderNote = leaderNote;
    }
    return run(() => addRatingEntry(participantId, body), 'Rating saved.');
  };
  return (
    <form onSubmit={submit} className="space-y-3" noValidate data-testid="rating-form">
      {!entry && (
        <>
          <div className="space-y-1">
            <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Rating (leave as it is to only add a note)</span>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <StarPicker value={colour} onChange={setColour} current={rating.colour} />
              {onBlacklist && (
                <button type="button" onClick={onBlacklist} data-testid="blacklist-open" className="blacklist-pill mt-2 focus-visible:ring-2 focus-visible:ring-[#2563EB]">
                  <Star aria-hidden="true" className="h-3 w-3 shrink-0" fill="currentColor" /> Blacklist this person
                </button>
              )}
            </div>
          </div>
        </>
      )}
      <Field label="Note">
        <textarea aria-label="Note" className={`${inputClass} h-auto py-2`} rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <div className="space-y-1">
        <span aria-hidden="true" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Date</span>
        <DatePicker aria-label="Date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
      </div>
      {!entry && (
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
      )}
      <Field label="Reason (optional)">
        <input aria-label="Reason" className={inputClass} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Kept in the history" />
      </Field>
      {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={close}>Cancel</Button>
        <Button type="submit" size="sm" disabled={busy}>{busy ? 'Saving…' : entry ? 'Save changes' : 'Save rating'}</Button>
      </div>
    </form>
  );
}

/** Admin-only "Rating" tab of a member account. */
export default function RatingTab({ participant }) {
  const [dialog, setDialog] = useState(null);
  const { data, isError, error } = useQuery({ queryKey: ['rating', participant.id], queryFn: () => getRating(participant.id) });
  return (
    <Card data-testid="rating-tab">
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Member rating</h3>
            <p className="text-[11px] text-slate-500">Only administrators and staff see this. The member never does.</p>
          </div>
          <Button type="button" size="sm" disabled={!data} onClick={() => setDialog({ entry: null })} data-testid="rating-add">
            <Pencil className="mr-1.5 h-3.5 w-3.5" /> Change rating / add note
          </Button>
        </div>
        {isError && <p role="alert" className="text-xs text-rose-600">{apiErrorMessage(error)}</p>}
        {data && (
          <>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-semibold">Current rating:</span> <RatingBadge value={data.colour} />
              {data.futureLeader && <Chip tone="blue">Future leader</Chip>}
              {data.futureLeaderNote && <span className="text-slate-600 dark:text-slate-300">{data.futureLeaderNote}</span>}
              {data.updatedAt && <span className="text-slate-500">Updated {isoToDisplay(String(data.updatedAt).slice(0, 10))}{data.updatedBy ? ` by ${data.updatedBy}` : ''}</span>}
            </div>
            {data.autoScore != null && <p className="text-xs text-slate-500">Automatic score: {data.autoScore}</p>}
            {!data.log.length && <p data-testid="rating-empty" className="py-3 text-center text-xs text-slate-500">No rating entries yet. The member is Unrated.</p>}
            {data.log.length > 0 && (
              <div className="overflow-x-auto">
                <table data-testid="rating-log" className="w-full min-w-[720px]">
                  <thead className="border-b border-slate-200 dark:border-slate-800">
                    <tr>{['Date', 'Admin', 'Old rating', 'New rating', 'Note', 'Reason', ''].map((h, i) => <th key={i} className={th}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {data.log.map((e) => (
                      <tr key={e.id} data-testid="rating-log-row" className="border-b border-slate-100 dark:border-slate-800/70">
                        <td className={`${td} whitespace-nowrap`}>
                          {e.date ? isoToDisplay(e.date) : 'Date not recorded'}
                          {e.locked && e.createdAt && <span className="block text-[11px] text-slate-500">{new Date(e.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>}
                        </td>
                        <td className={td}>{e.adminUser}</td>
                        <td className={td}>{e.oldColour && <RatingBadge value={e.oldColour} />}</td>
                        <td className={td}>{e.newColour && <RatingBadge value={e.newColour} />}{e.incomplete && <span className="ml-1.5"><Chip tone="grey">Incomplete</Chip></span>}</td>
                        <td className={`${td} max-w-[18rem] break-words`}>{e.note}</td>
                        <td className={`${td} max-w-[12rem] break-words`}>{e.reason}</td>
                        <td className={`${td} whitespace-nowrap text-right`}>
                          {e.locked
                            ? <span data-testid="rating-log-locked" className="inline-flex items-center gap-1 text-[11px] text-slate-500"><Lock className="h-3 w-3" aria-hidden="true" /> Permanent</span>
                            : <RowTools base={`/ratings/entries/${e.id}`} label={`rating entry ${e.date ? isoToDisplay(e.date) : ''}`.trim()} canManage onEdit={() => setDialog({ entry: e })} />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
        {dialog && data && (
          <FormDialog open onOpenChange={() => setDialog(null)} title={dialog.entry ? 'Edit rating entry' : data.colour === BLACKLISTED ? 'Blacklisted person' : 'Change rating / add note'}
            description={!dialog.entry && data.colour === BLACKLISTED ? 'Changing a blacklist needs a reason and a typed confirmation.'
              : 'For a rating or a note, nothing is mandatory except that there is something to record.'}>
            {(close) => <RatingDialogBody participantId={participant.id} rating={data} entry={dialog.entry} close={close} />}
          </FormDialog>
        )}
      </CardContent>
    </Card>
  );
}
