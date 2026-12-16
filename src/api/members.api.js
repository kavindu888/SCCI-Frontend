import client from './client';

// Names mirror member.service.js.

export const getById = (id) => client.get(`/members/${id}`).then((r) => r.data);

export const lookupMembers = ({ search = '', limit = 20 } = {}) =>
  client.get('/members/lookup', { params: { search, limit } }).then((r) => r.data);

export const listInArrears = () => client.get('/members/arrears').then((r) => r.data);

// "Add fee": the only way a bill is created. No amount is sent: it comes from the Fee Matrix.
export const getFeeOptions = (memberId) => client.get(`/members/${memberId}/fee-options`).then((r) => r.data);
export const addFee = (memberId, payload) => client.post(`/members/${memberId}/fees`, payload).then((r) => r.data);

// MISMATCH vs. the brief (POST /members/:id/payments/:paymentId): the real route ends in /record.
export const recordPayment = (memberId, paymentId, payload) =>
  client.post(`/members/${memberId}/payments/${paymentId}/record`, payload).then((r) => r.data);

export const addLegacyPayment = (memberId, payload) =>
  client.post(`/members/${memberId}/payments/legacy`, payload).then((r) => r.data);

// P6b-3: a past payment from a paper file: { paidDate, amount, year, purpose, receiptNo }. No invoice, no status change.
export const addHistoricalPayment = (memberId, payload) =>
  client.post(`/members/${memberId}/payments/historical`, payload).then((r) => r.data);

export const issuePayment = (memberId, payload) =>
  client.post(`/members/${memberId}/payments/issue`, payload).then((r) => r.data);

export const updatePayment = (memberId, paymentId, payload) =>
  client.put(`/members/${memberId}/payments/${paymentId}`, payload).then((r) => r.data);

// Removes a pending (unpaid) record; the reason is kept in the change history.
export const removePayment = (memberId, paymentId, reason) =>
  client.delete(`/members/${memberId}/payments/${paymentId}`, { params: { reason } }).then((r) => r.data);

export const initializeParticipantBilling = (participantId) =>
  client.post(`/participants/${participantId}/initialize-billing`).then((r) => r.data);

export const registerClubAffiliate = (payload) =>
  client.post('/participants/club-affiliate', payload).then((r) => r.data);

export const close = (memberId, closedDate, reason) =>
  client.post(`/members/${memberId}/close`, { ...(closedDate ? { closedDate } : {}), reason }).then((r) => r.data);

// P5-3: reopening or renewing without a payment is an admin waiver (Admin only, reason required).
export const reopen = (memberId, reason) => client.post(`/members/${memberId}/reopen`, { reason }).then((r) => r.data);

export const renewMember = (memberId, validityYears, reason) =>
  client.post(`/members/${memberId}/renew`, { validityYears, reason }).then((r) => r.data);

// P5-3: lifecycle engine.
export const getStatusHistory = (memberId) => client.get(`/members/${memberId}/status-history`).then((r) => r.data);
export const getPendingDeactivation = () => client.get('/members/pending-deactivation').then((r) => r.data);
export const confirmDeactivation = (memberId, reason) =>
  client.post(`/members/${memberId}/confirm-deactivation`, { reason }).then((r) => r.data);
export const getLifecyclePreview = () => client.get('/members/lifecycle-preview').then((r) => r.data);

export const changeRole = (memberId, role) =>
  client.patch(`/members/${memberId}/role`, { role }).then((r) => r.data);

export const evaluateLifecycle = () => client.post('/members/evaluate-lifecycle').then((r) => r.data);
