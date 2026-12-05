import client from './client';

// P5-1: settings sections (Chamber, Signatories, Membership, Lifecycle, YouthClub, Scale, Alerts).
export const getSettings = (section) => client.get(`/settings/${section}`).then((r) => r.data);

export const saveSettings = (section, { value, reason, version }) =>
  client.put(`/settings/${section}`, { value, reason: reason || null, version: version ?? null }).then((r) => r.data);

/** Dry run: { valid, errors, changes: [{ field, from, to }], counts, samples, notes }. Saves nothing. */
export const previewSettings = (section, value) => client.post(`/settings/${section}/preview`, { value }).then((r) => r.data);

export const getSettingsHistory = (section, take = 20) =>
  client.get(`/settings/${section}/history`, { params: { take } }).then((r) => r.data);

/** P5-6: the chamber name and login text, readable before sign-in. */
export const getPublicChamber = () => client.get('/public/chamber').then((r) => r.data);
