import client from './client';

export const chamberServicesApi = {
  list: async (params) => {
    const res = await client.get('/chamber-services', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await client.get(`/chamber-services/${id}`);
    return res.data;
  },
  create: async (data) => {
    const res = await client.post('/chamber-services', data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await client.put(`/chamber-services/${id}`, data);
    return res.data;
  },
  remove: async (id) => {
    const res = await client.delete(`/chamber-services/${id}`);
    return res.data;
  },
  addParticipant: async (id, data) => {
    const res = await client.post(`/chamber-services/${id}/participants`, data);
    return res.data;
  },
  removeParticipant: async (id, participantId) => {
    const res = await client.delete(`/chamber-services/${id}/participants/${participantId}`);
    return res.data;
  },
};

