import client from './client';

export const getDashboardAnalytics = (params = {}) =>
  client.get('/dashboard/analytics', { params }).then((r) => r.data);

// P6: { pendingEligibility, underReview, committeeApproved, needsMoreInformation, total, rows[] } (metrics service).
export const getAwaitingDecision = () => client.get('/dashboard/awaiting-decision').then((r) => r.data);

export const getHistoricalReport = (params = {}) =>
  client.get('/dashboard/historical-report', { params }).then((r) => r.data);

export const renewMember = (memberId, payload = {}) =>
  client.post(`/members/${memberId}/renew`, payload).then((r) => r.data);


// P6: the protected deletion audit trail, read-only, administrators only. { total, items[] }
export const getPurgedRecords = (search) =>
  client.get('/dashboard/purged-records', { params: search ? { search } : {} }).then((r) => r.data);
