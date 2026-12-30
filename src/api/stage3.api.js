import client from './client';

const data = (request) => request.then((r) => r.data);
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));

// Member rating (staff only: the API refuses everyone else).
export const listRatings = (params) => data(client.get('/ratings', { params: clean(params) }));
export const getRating = (pid) => data(client.get(`/ratings/${pid}`));
export const getRatingHistory = (pid, params) => data(client.get(`/ratings/${pid}/history`, { params: clean(params) }));
export const addRatingEntry = (pid, body) => data(client.post(`/ratings/${pid}/entries`, body));
export const ratingEntryHistory = (id) => data(client.get(`/ratings/entries/${id}/history`));
export const listDeletedRatings = () => data(client.get('/ratings/deleted-accounts'));
// Blacklist check while a NIC / passport is typed. Never blocks; the answer is only a warning.
export const checkBlacklist = (nic, exceptParticipantId) => data(client.get('/ratings/check', { params: clean({ nic, exceptParticipantId }) }));

// The Blacklisted state: the block check, and setting / removing it (System Administrator only).
export const checkBlacklisted = (params) => data(client.get('/ratings/blacklist/check', { params: clean(params) }));
export const blacklistPerson = (pid, body) => data(client.post(`/ratings/${pid}/blacklist`, body));
export const removeBlacklist = (pid, body) => data(client.post(`/ratings/${pid}/blacklist/remove`, body));

// Chamber roles.
export const listChamberRoles = (params) => data(client.get('/chamber-roles', { params: clean(params) }));
export const listInterestedInRoles = (params) => data(client.get('/chamber-roles/interested', { params: clean(params) }));
export const listPersonRoles = (pid) => data(client.get(`/participants/${pid}/chamber-roles`));
export const saveChamberRole = (pid, id, body) =>
  data(id ? client.put(`/chamber-roles/${id}`, body) : client.post(`/participants/${pid}/chamber-roles`, body));
export const removeChamberRole = (id, reason) => data(client.post(`/chamber-roles/${id}/remove`, { reason }));
export const chamberRoleHistory = (id) => data(client.get(`/chamber-roles/${id}/history`));
export const getRoleOptions = () => data(client.get('/chamber-role-options'));
export const addRoleOption = (body) => data(client.post('/chamber-role-options', body));
export const updateRoleOption = (id, body) => data(client.put(`/chamber-role-options/${id}`, body));

// Records kept after an account is deleted.
export const listKeptRecords = () => data(client.get('/kept-records'));

// Missing details.
export const listMissingDetails = (params) => data(client.get('/dashboard/missing-details/all', { params: clean(params) }));
