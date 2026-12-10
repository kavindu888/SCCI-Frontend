import client from './client';

// Fees: one current fee per main category and club.
export const getFees = () => client.get('/fees').then((r) => r.data);
export const updateFee = (code, payload) => client.put(`/fees/${code}`, payload).then((r) => r.data);
export const getFeeHistory = (line) => client.get('/fees/history', { params: line ? { line } : {} }).then((r) => r.data);
export const getPaymentStatus = (params) => client.get('/fees/payment-status', { params }).then((r) => r.data);

// Life Membership: requested by the member, then granted or declined.
export const getLifeMembership = (participantId) => client.get(`/participants/${participantId}/life-membership`).then((r) => r.data);
export const requestLifeMembership = (participantId, payload) =>
  client.post(`/participants/${participantId}/life-membership/requests`, payload).then((r) => r.data);
export const grantLifeMembership = (requestId, reason) => client.post(`/life-membership/requests/${requestId}/grant`, { reason }).then((r) => r.data);
export const declineLifeMembership = (requestId, reason) => client.post(`/life-membership/requests/${requestId}/decline`, { reason }).then((r) => r.data);
