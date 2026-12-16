import client from '@/api/client';

// P8-3 family links and P8-4 business handover records (record only).
export const getLinks = (participantId) => client.get(`/participants/${participantId}/links`).then((r) => r.data);
export const addLink = (participantId, payload) => client.post(`/participants/${participantId}/links`, payload).then((r) => r.data);
export const removeLink = (participantId, linkId, reason) =>
  client.delete(`/participants/${participantId}/links/${linkId}`, { params: reason ? { reason } : {} });

export const getHandovers = (participantId) => client.get(`/participants/${participantId}/handovers`).then((r) => r.data);
export const addHandover = (participantId, businessId, payload) =>
  client.post(`/participants/${participantId}/business-profiles/${businessId}/handovers`, payload).then((r) => r.data);
export const removeHandover = (participantId, handoverId, reason) =>
  client.delete(`/participants/${participantId}/handovers/${handoverId}`, { params: reason ? { reason } : {} });
