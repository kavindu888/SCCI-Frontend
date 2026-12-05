import client from './client';

// P5-5: the one enterprise scale engine (backend). The business form preview and the Admin simulator call classify.
export const classifyScale = ({ turnoverMillions, employees, sector, sectorGroup }) =>
  client.post('/scale/classify', { turnoverMillions, employees, sector, sectorGroup }).then((r) => r.data);

export const getScaleStatus = () => client.get('/scale/status').then((r) => r.data);
