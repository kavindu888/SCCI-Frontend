import { getRatingHistory, listChamberRoles, listMissingDetails, listRatings } from '@/api/stage3.api';
import { isoToDisplay } from '@/lib/dates';
import { ratingText } from '@/lib/rating';
import { HISTORY_FILTERS, historyRow } from '@/lib/ratingHistory';
import { makeListReport } from '../listReport';

const sel = (parts) => `Selection: ${parts.length ? parts.join(', ') : 'everything'}`;

export const ratingsReport = makeListReport({
  id: 'ratings', title: 'Member ratings', fileName: 'Member_Ratings', kicker: 'Ratings (admin only)',
  head: ['#', 'Rating', 'Member no.', 'Name', 'NIC / passport', 'Type', 'Status', 'Future leader', 'Last updated'],
  widths: [5, 16, 18, 30, 18, 12, 13, 12, 14],
  pdfWidths: [0.7, 1.8, 2.4, 3.8, 2.4, 1.6, 1.8, 1.6, 2],
  types: ['int', 'text', 'text', 'text', 'text', 'text', 'text', 'text', 'date'],
  empty: 'No member matches this selection.',
  fetchPage: (q, page, pageSize) => listRatings({ ...q, page, pageSize }),
  rowsOf: (items, date, format) => items.map((r, i) => [
    // Printed in black and white, so the PDF says it in capitals.
    i + 1, format === 'pdf' && r.colour === 'Blacklisted' ? 'BLACKLISTED' : ratingText(r.colour), r.number || '', r.name, r.nic || '', r.type, r.accountDeleted ? 'Deleted account' : r.isActive ? 'Active' : 'Deactivated',
    r.futureLeader ? 'Yes' : 'No', date(r.updatedAt ? String(r.updatedAt).slice(0, 10) : ''),
  ]),
  notes: ({ query }) => sel([query.colour && `rating ${query.colour.split(',').map(ratingText).join(', ')}`, query.status && `status ${query.status}`, query.type && `type ${query.type}`,
    query.futureLeader && `future leader ${query.futureLeader}`, query.search && `search "${query.search}"`].filter(Boolean)),
});

export const chamberRolesReport = makeListReport({
  id: 'chamber-roles', title: 'Chamber roles', fileName: 'Chamber_Roles', kicker: 'Chamber roles & positions',
  head: ['#', 'Person', 'Number', 'Position', 'Committee / body', 'From', 'To', 'Status', 'Approved by', 'Approver', 'Approver position', 'Approval date', 'Reference no.', 'Note'],
  widths: [5, 28, 16, 22, 24, 12, 12, 10, 20, 22, 20, 13, 16, 30],
  pdfWidths: [0.6, 2.8, 1.8, 2.2, 2.4, 1.4, 1.4, 1.2, 2, 2, 1.8, 1.4, 1.5, 2.4],
  fontSize: 6, types: ['int', 'text', 'text', 'text', 'text', 'date', 'date', 'text', 'text', 'text', 'text', 'date', 'text', 'text'],
  empty: 'No role matches this selection.',
  fetchPage: (q, page, pageSize) => listChamberRoles({ ...q, page, pageSize }),
  rowsOf: (items, date) => items.map((r, i) => [
    i + 1, r.accountDeleted ? `${r.person} (Deleted account)` : r.person, r.number || '', r.position || '', r.committee || '',
    r.fromDate ? date(r.fromDate) : 'Dates not recorded', r.toDate ? date(r.toDate) : r.isCurrent ? 'Current' : '', r.isCurrent ? 'Current' : 'Past',
    r.approvedBy === 'Other' && r.approvedByOther ? `Other: ${r.approvedByOther}` : r.approvedBy || '', r.approverName || '', r.approverPosition || '',
    date(r.approvalDate), r.approvalRef || '', r.note || '',
  ]),
  notes: ({ query }) => sel([query.position && `position ${query.position}`, query.committee && `committee ${query.committee}`, query.status && `status ${query.status}`,
    query.heldOn && `held on ${isoToDisplay(query.heldOn)}`, query.search && `search "${query.search}"`].filter(Boolean)),
});

export const missingDetailsReport = makeListReport({
  id: 'missing-details', title: 'Missing details', fileName: 'Missing_Details', kicker: 'Dashboard',
  head: ['#', 'Name', 'Number', 'Type', 'Stage', 'Added on', 'Blocked', 'Missing'],
  widths: [5, 30, 18, 13, 22, 13, 18, 50],
  pdfWidths: [0.7, 3.4, 2.2, 1.6, 2.4, 1.6, 2.2, 5],
  types: ['int', 'text', 'text', 'text', 'text', 'date', 'text', 'text'],
  empty: 'Nothing is missing for this selection.',
  fetchPage: async (q, page, pageSize) => {
    const r = await listMissingDetails({ ...q, page, pageSize });
    return { items: r.rows, total: r.total };
  },
  rowsOf: (items, date) => items.map((r, i) => [
    i + 1, r.name, r.number || '', r.type, r.stage, date(r.addedOn), r.blocked ? 'Blocked: missing documents' : '', r.missing.join(', '),
  ]),
  notes: ({ query }) => sel([query.items && `missing ${query.items}`, query.stage && `stage ${query.stage}`, query.type && `type ${query.type}`,
    query.addedFrom && `added from ${isoToDisplay(query.addedFrom)}`, query.addedTo && `added to ${isoToDisplay(query.addedTo)}`, query.search && `search "${query.search}"`].filter(Boolean)),
});

/** One member's rating history, with the filters of the screen. SCCI header; no vendor mark. */
export const ratingHistoryReport = makeListReport({
  id: 'rating-history', title: 'Rating history', fileName: 'Rating_History', kicker: 'Member rating (admin only)', vendorMark: false,
  head: ['Date', 'Time', 'Event', 'From', 'To', 'Note', 'Reason', 'Done by'],
  widths: [13, 8, 24, 18, 18, 40, 40, 34],
  pdfWidths: [1.6, 1, 2.4, 2, 2, 4, 4, 3],
  types: ['date', 'text', 'text', 'text', 'text', 'text', 'text', 'text'],
  empty: 'No history for this filter.',
  fetchPage: ({ participantId, ...query }, page, pageSize) => getRatingHistory(participantId, { ...query, page, pageSize }),
  rowsOf: (items, date, format) => items.map((e) => historyRow(e, date, format)),
  notes: ({ query, name }) => [
    `Member: ${name}`,
    query.type && query.type !== 'all' && `filter ${HISTORY_FILTERS.find(([v]) => v === query.type)?.[1]}`,
    query.from && `from ${isoToDisplay(query.from)}`,
    query.to && `to ${isoToDisplay(query.to)}`,
  ].filter(Boolean).join(', '),
});
