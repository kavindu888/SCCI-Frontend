import client from './client';

export const getAdminSettings = () => client.get('/admin/settings').then((res) => res.data);

export const updateAdminSettings = (payload) => client.put('/admin/settings', payload).then((res) => res.data);

export const getFeeSettings = () => client.get('/fees').then((res) => res.data);

// P5-5: scale thresholds are the Scale settings section (src/api/settings.api.js) and the engine (src/api/scale.api.js).

export const evaluateLifecycle = () =>
  client.post('/admin/settings/evaluate-lifecycle').then((res) => res.data);

