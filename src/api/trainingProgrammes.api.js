import client from './client';

export const trainingProgrammesApi = {
  list: async (params) => {
    const res = await client.get('/training-programmes', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await client.get(`/training-programmes/${id}`);
    return res.data;
  },
  create: async (data) => {
    const res = await client.post('/training-programmes', data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await client.put(`/training-programmes/${id}`, data);
    return res.data;
  },
  remove: async (id) => {
    const res = await client.delete(`/training-programmes/${id}`);
    return res.data;
  },
};

