import client from './client';

export const getAdminSettings = () => client.get('/admin/settings').then((res) => res.data);

export const updateAdminSettings = (payload) => client.put('/admin/settings', payload).then((res) => res.data);

export const getFeeSettings = () => client.get('/admin/settings/fees').then((res) => res.data);

export const updateFeeSettings = (payload) => client.put('/admin/settings/fees', payload).then((res) => res.data);

/** [{ category, year, count, note }] of the fees that already have bills. */
export const getBilledFees = () => client.get('/admin/settings/fees/billed').then((res) => res.data);

export const toggleFeeSchedule = (category, year) =>
  client.patch(`/admin/settings/fees/schedule/${category}/${year}/toggle`).then((res) => res.data);

export const deleteFeeSchedule = (category, year) =>
  client.delete(`/admin/settings/fees/schedule/${category}/${year}`).then((res) => res.data);

// P5-5: scale thresholds are the Scale settings section (src/api/settings.api.js) and the engine (src/api/scale.api.js).

export const evaluateLifecycle = () =>
  client.post('/admin/settings/evaluate-lifecycle').then((res) => res.data);

