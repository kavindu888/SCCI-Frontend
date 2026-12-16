import client from './client';

// P5-5: the one enterprise scale engine (backend). The business forms and the Admin simulator call classify.
export const classifyScale = ({ turnoverMillions, employees }) =>
  client.post('/scale/classify', { turnoverMillions, employees }).then((r) => r.data);

export const getScaleStatus = () => client.get('/scale/status').then((r) => r.data);

/** Admin only: tier counts and businesses by scale. */
export const getScaleBusinesses = (params) => client.get('/scale/businesses', { params }).then((r) => r.data);
