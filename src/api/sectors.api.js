import client from './client';

// The sector list. Everyone reads it; only an administrator changes it (the API refuses others).
export const listSectors = () => client.get('/sectors').then((r) => r.data);
export const addSector = ({ name, reason }) => client.post('/sectors', { name, reason }).then((r) => r.data);
export const updateSector = ({ id, name, isActive, reason }) => client.put(`/sectors/${id}`, { name, isActive, reason }).then((r) => r.data);
export const deleteSector = ({ id, reason }) => client.delete(`/sectors/${id}`, { params: { reason: reason || undefined } });
