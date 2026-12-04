import client from './client';

export const consultationAssignmentsApi = {
  list: async (params) => {
    const res = await client.get('/consultation-assignments', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await client.get(`/consultation-assignments/${id}`);
    return res.data;
  },
  create: async (data) => {
    const res = await client.post('/consultation-assignments', data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await client.put(`/consultation-assignments/${id}`, data);
    return res.data;
  },
  remove: async (id) => {
    const res = await client.delete(`/consultation-assignments/${id}`);
    return res.data;
  },
  updateApproval: async (id, data) => {
    const res = await client.patch(`/consultation-assignments/${id}/approval`, data);
    return res.data;
  },
};

