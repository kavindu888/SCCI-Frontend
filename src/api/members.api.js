import client from './client';

// Names mirror member.service.js.

export const getById = (id) => client.get(`/members/${id}`).then((r) => r.data);

export const lookupMembers = ({ search = '', limit = 20 } = {}) =>
  client.get('/members/lookup', { params: { search, limit } }).then((r) => r.data);

export const listInArrears = () => client.get('/members/arrears').then((r) => r.data);

// Not in the brief's list, but recordPayment needs a Due payment to exist.
export const scheduleFee = (memberId, payload) =>
  client.post(`/members/${memberId}/payments`, payload).then((r) => r.data);

// MISMATCH vs. the brief (POST /members/:id/payments/:paymentId): the real route ends in /record.
export const recordPayment = (memberId, paymentId, payload) =>
  client.post(`/members/${memberId}/payments/${paymentId}/record`, payload).then((r) => r.data);

export const addLegacyPayment = (memberId, payload) =>
  client.post(`/members/${memberId}/payments/legacy`, payload).then((r) => r.data);

export const issuePayment = (memberId, payload) =>
  client.post(`/members/${memberId}/payments/issue`, payload).then((r) => r.data);

export const updatePayment = (memberId, paymentId, payload) =>
  client.put(`/members/${memberId}/payments/${paymentId}`, payload).then((r) => r.data);

export const deletePayment = (memberId, paymentId) =>
  client.delete(`/members/${memberId}/payments/${paymentId}`).then((r) => r.data);

export const initializeParticipantBilling = (participantId) =>
  client.post(`/participants/${participantId}/initialize-billing`).then((r) => r.data);

export const registerClubAffiliate = (payload) =>
  client.post('/participants/club-affiliate', payload).then((r) => r.data);

export const close = (memberId, closedDate) =>
  client.post(`/members/${memberId}/close`, closedDate ? { closedDate } : {}).then((r) => r.data);

export const reopen = (memberId) => client.post(`/members/${memberId}/reopen`).then((r) => r.data);

export const renewMember = (memberId, validityYears = 1) =>
  client.post(`/members/${memberId}/renew`, { validityYears }).then((r) => r.data);

export const changeRole = (memberId, role) =>
  client.patch(`/members/${memberId}/role`, { role }).then((r) => r.data);

export const evaluateLifecycle = () => client.post('/members/evaluate-lifecycle').then((r) => r.data);
