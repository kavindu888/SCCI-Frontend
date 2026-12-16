import client from './client';

export const getDashboardAnalytics = (params = {}) =>
  client.get('/dashboard/analytics', { params }).then((r) => r.data);

// P6: { pendingEligibility, underReview, committeeApproved, needsMoreInformation, total, rows[] } (metrics service).
// With { page, pageSize } rows holds that page only (totalRows says how many there are); the counts stay complete.
export const getAwaitingDecision = (paging) =>
  client.get('/dashboard/awaiting-decision', { params: paging }).then((r) => r.data);

export const getHistoricalReport = (params = {}) =>
  client.get('/dashboard/historical-report', { params }).then((r) => r.data);

export const renewMember = (memberId, payload = {}) =>
  client.post(`/members/${memberId}/renew`, payload).then((r) => r.data);


// P6: the protected deletion audit trail, read-only, administrators only. { total, items[] }, and with paging also
// { filtered, page, pageSize }.
export const getPurgedRecords = (search, paging) =>
  client.get('/dashboard/purged-records', { params: { ...(search ? { search } : {}), ...paging } }).then((r) => r.data);
