import client from './client';

export const lobbyingActivitiesApi = {
  list: async (params) => {
    const res = await client.get('/lobbying-activities', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await client.get(`/lobbying-activities/${id}`);
    return res.data;
  },
  create: async (data) => {
    const res = await client.post('/lobbying-activities', data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await client.put(`/lobbying-activities/${id}`, data);
    return res.data;
  },
  remove: async (id) => {
    const res = await client.delete(`/lobbying-activities/${id}`);
    return res.data;
  },
  updateApproval: async (id, data) => {
    const res = await client.patch(`/lobbying-activities/${id}/approval`, data);
    return res.data;
  },
};

