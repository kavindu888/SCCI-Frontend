// The words of the rating history (screen, Excel and PDF). Event types come from GET /ratings/{id}/history.
import { BLACKLISTED, ratingText } from './rating';

export const EVENT_TITLES = {
  FirstRating: 'First rating',
  RatingChanged: 'Rating changed',
  NoteAdded: 'Note added',
  FutureLeader: 'Future leader',
  Blacklisted: 'Blacklisted',
  BlacklistRemoved: 'Blacklist removed',
  Correction: 'Correction',
  BlockedAttempt: 'Blocked attempt',
  AdminOverride: 'Admin override',
};

export const HISTORY_FILTERS = [
  ['all', 'All'], ['rating', 'Rating changes'], ['notes', 'Notes'], ['future', 'Future leader'], ['blacklist', 'Blacklist'], ['corrections', 'Corrections'],
];

const ROLES = { Admin: 'System Administrator', MembershipOfficer: 'Membership Officer', CommitteeMember: 'Committee Member', BoardMember: 'Board Member', Viewer: 'Viewer' };
export const doneByText = (e) => (e.doneByRole ? `${e.doneBy} (${ROLES[e.doneByRole] ?? e.doneByRole})` : e.doneBy);

export const yesNo = (v) => (v ? 'Yes' : 'No');
const futureText = (e) => (e.type === 'FutureLeader' ? `Future leader: ${yesNo(e.futureFrom)} -> ${yesNo(e.futureTo)}` : '');

/** Whether the line moved the rating (a note or a future leader line did not). */
export const changedRating = (e) => !['NoteAdded', 'FutureLeader', 'BlockedAttempt', 'AdminOverride'].includes(e.type);

/** One export row. PDF capitals for Blacklisted: it is printed in black and white. */
export const historyRow = (e, date, format) => {
  const text = (v) => (!v ? '' : v === BLACKLISTED && format === 'pdf' ? 'BLACKLISTED' : ratingText(v));
  const changed = changedRating(e);
  return [
    date(e.date), e.time, `${EVENT_TITLES[e.type] ?? e.type}${e.correction ? ' (mistake fix)' : ''}`, changed ? text(e.from) : '', changed ? text(e.to) : '',
    [futureText(e), e.note].filter(Boolean).join('. '), e.reason || '', doneByText(e),
  ];
};
