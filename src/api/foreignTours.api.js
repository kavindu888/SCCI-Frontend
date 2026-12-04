import client from './client';

export const foreignToursApi = {
  list: async (params) => {
    const res = await client.get('/foreign-tours', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await client.get(`/foreign-tours/${id}`);
    return res.data;
  },
  create: async (data) => {
    const res = await client.post('/foreign-tours', data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await client.put(`/foreign-tours/${id}`, data);
    return res.data;
  },
  remove: async (id) => {
    const res = await client.delete(`/foreign-tours/${id}`);
    return res.data;
  },
  updateApproval: async (id, data) => {
    const res = await client.patch(`/foreign-tours/${id}/approval`, data);
    return res.data;
  },
};

