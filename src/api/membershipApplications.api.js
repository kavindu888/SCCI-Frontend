import client from './client';

// Names mirror membershipApplication.service.js.

export const draft = (participantId, categoryApplied, categoryData) =>
  client.post('/membership-applications', { participantId, categoryApplied, categoryData }).then((r) => r.data);

export const list = (params) => client.get('/membership-applications', { params }).then((r) => r.data);

export const getById = (id) => client.get(`/membership-applications/${id}`).then((r) => r.data);

export const addReason = (id, reason) =>
  client.post(`/membership-applications/${id}/reasons`, { reason }).then((r) => r.data);

export const removeReason = (id, reason) =>
  client.delete(`/membership-applications/${id}/reasons/${encodeURIComponent(reason)}`).then((r) => r.data);

export const attachDocument = (id, payload) =>
  client.post(`/membership-applications/${id}/documents`, payload).then((r) => r.data);

export const deleteDocument = (id, documentId) =>
  client.delete(`/membership-applications/${id}/documents/${documentId}`).then((r) => r.data);

export const nominateProposer = (id, payload) => {
  const body = typeof payload === 'object' ? payload : { representativeId: payload };
  return client.post(`/membership-applications/${id}/proposer`, body).then((r) => r.data);
};

// Draft or "Pending further information" -> Under review. { overrideReason } lets an admin pass failing rules.
export const submit = (id, payload = {}) =>
  client.post(`/membership-applications/${id}/submit`, payload).then((r) => r.data);

export const eligibilityCheck = (id) =>
  client.get(`/membership-applications/${id}/eligibility-check`).then((r) => r.data);

// Committee or Board decision: { stage, decision, reason, overrideReason, meetingNo, meetingDate }.
// Board approval returns { memberId, membershipNo, billedAmount, feeNotConfigured, feeYear }.
export const recordDecision = (id, payload) =>
  client.post(`/membership-applications/${id}/decision`, payload).then((r) => r.data);

// Activates a record approved outside the system (legacy paper records). Needs { justification }.
export const adminOverrideActivate = (id, payload = {}) =>
  client.post(`/membership-applications/${id}/admin-override-activate`, payload).then((r) => r.data);

export const updateDraft = (id, payload) =>
  client.put(`/membership-applications/${id}`, payload).then((r) => r.data);

export const deleteDraft = (id) =>
  client.delete(`/membership-applications/${id}`).then((r) => r.data);

// P4c-4: old "BoardApproved" rows without a member, and the explicit administrator action that finalizes them.
export const legacyBoardApproved = () =>
  client.get('/membership-applications/legacy-board-approved').then((r) => r.data);

export const finalizeLegacyBoardApproved = () =>
  client.post('/membership-applications/legacy-board-approved/finalize', {}).then((r) => r.data);

// P4c-1: replaces the file of one document (e.g. one of the three bank statements).
export const replaceDocument = (id, documentId, payload) =>
  client.put(`/membership-applications/${id}/documents/${documentId}`, payload).then((r) => r.data);
