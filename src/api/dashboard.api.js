import client from './client';

export const getDashboardAnalytics = (params = {}) =>
  client.get('/dashboard/analytics', { params }).then((r) => r.data);

// { underReview, committeeApproved, needsMoreInformation }: active applicants per open review stage.
export const getAwaitingDecision = () => client.get('/dashboard/awaiting-decision').then((r) => r.data);

export const getHistoricalReport = (params = {}) =>
  client.get('/dashboard/historical-report', { params }).then((r) => r.data);

export const renewMember = (memberId, payload = {}) =>
  client.post(`/members/${memberId}/renew`, payload).then((r) => r.data);

