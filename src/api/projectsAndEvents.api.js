import client from './client';

export const projectsAndEventsApi = {
  list: async (params) => {
    const res = await client.get('/projects-and-events', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await client.get(`/projects-and-events/${id}`);
    return res.data;
  },
  create: async (data) => {
    const res = await client.post('/projects-and-events', data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await client.put(`/projects-and-events/${id}`, data);
    return res.data;
  },
  remove: async (id) => {
    const res = await client.delete(`/projects-and-events/${id}`);
    return res.data;
  },
};

