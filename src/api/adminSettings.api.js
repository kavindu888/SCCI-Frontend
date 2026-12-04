import client from './client';

export const getAdminSettings = () => client.get('/admin/settings').then((res) => res.data);

export const updateAdminSettings = (payload) => client.put('/admin/settings', payload).then((res) => res.data);

export const updateChamberPolicy = (payload) => client.put('/admin/settings/policy', payload).then((res) => res.data);

export const getFeeSettings = () => client.get('/admin/settings/fees').then((res) => res.data);

export const updateFeeSettings = (payload) => client.put('/admin/settings/fees', payload).then((res) => res.data);

export const toggleFeeSchedule = (category, year) =>
  client.patch(`/admin/settings/fees/schedule/${category}/${year}/toggle`).then((res) => res.data);

export const updateChamberMetadata = (payload) =>
  client.put('/admin/settings/metadata', payload).then((res) => res.data);

export const deleteFeeSchedule = (category, year) =>
  client.delete(`/admin/settings/fees/schedule/${category}/${year}`).then((res) => res.data);

export const getScaleThresholds = () =>
  client.get('/admin/settings/scale-thresholds').then((res) => res.data);

export const updateScaleThresholds = (payload) =>
  client.put('/admin/settings/scale-thresholds', payload).then((res) => res.data);

export const recalculateScale = () =>
  client.post('/admin/settings/scale-thresholds/recalculate').then((res) => res.data);

export const evaluateLifecycle = () =>
  client.post('/admin/settings/evaluate-lifecycle').then((res) => res.data);

export const getSignatorySettings = () =>
  client.get('/admin/settings/signatories').then((res) => res.data);

export const updateSignatorySettings = (payload) =>
  client.put('/admin/settings/signatories', payload).then((res) => res.data);
