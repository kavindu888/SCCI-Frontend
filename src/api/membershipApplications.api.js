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

export const submit = (id) => client.post(`/membership-applications/${id}/submit`).then((r) => r.data);

export const recordEligibility = (id, payload) =>
  client.post(`/membership-applications/${id}/eligibility`, payload).then((r) => r.data);

export const recordApproval = (id, payload) =>
  client.post(`/membership-applications/${id}/approval-steps`, payload).then((r) => r.data);

// Not in the brief's endpoint list, but this is what actually creates the Member (BR-027).
// Returns the new Member (its `id` is the memberId).
export const approve = (id, membershipNo) =>
  client.post(`/membership-applications/${id}/approve`, { membershipNo }).then((r) => r.data);

// Admin Override: Immediately bypass governance and activate participant as active member
export const adminOverrideActivate = (id, payload = {}) =>
  client.post(`/membership-applications/${id}/admin-override-activate`, payload).then((r) => r.data);

export const updateDraft = (id, payload) =>
  client.put(`/membership-applications/${id}`, payload).then((r) => r.data);

export const deleteDraft = (id) =>
  client.delete(`/membership-applications/${id}`).then((r) => r.data);
