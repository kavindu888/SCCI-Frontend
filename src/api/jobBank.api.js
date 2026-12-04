import client from './client';

export const jobBankApi = {
  // Job Postings
  getJobPostings: async (params = {}) => {
    const response = await client.get('/job-bank/postings', { params });
    return response.data;
  },

  getJobPosting: async (id) => {
    const response = await client.get(`/job-bank/postings/${id}`);
    return response.data;
  },

  createJobPosting: async (data) => {
    const response = await client.post('/job-bank/postings', data);
    return response.data;
  },

  updateJobPosting: async (id, data) => {
    const response = await client.put(`/job-bank/postings/${id}`, data);
    return response.data;
  },

  deleteJobPosting: async (id) => {
    const response = await client.delete(`/job-bank/postings/${id}`);
    return response.data;
  },

  // Job Seekers
  getJobSeekers: async (params = {}) => {
    const response = await client.get('/job-bank/seekers', { params });
    return response.data;
  },

  getJobSeeker: async (id) => {
    const response = await client.get(`/job-bank/seekers/${id}`);
    return response.data;
  },

  createJobSeeker: async (data) => {
    const response = await client.post('/job-bank/seekers', data);
    return response.data;
  },

  updateJobSeeker: async (id, data) => {
    const response = await client.put(`/job-bank/seekers/${id}`, data);
    return response.data;
  },

  deleteJobSeeker: async (id) => {
    const response = await client.delete(`/job-bank/seekers/${id}`);
    return response.data;
  },

  // Job Applications
  getJobApplications: async (params = {}) => {
    const response = await client.get('/job-bank/applications', { params });
    return response.data;
  },

  getJobApplication: async (id) => {
    const response = await client.get(`/job-bank/applications/${id}`);
    return response.data;
  },

  createJobApplication: async (data) => {
    const response = await client.post('/job-bank/applications', data);
    return response.data;
  },

  updateJobApplication: async (id, data) => {
    const response = await client.put(`/job-bank/applications/${id}`, data);
    return response.data;
  },

  deleteJobApplication: async (id) => {
    const response = await client.delete(`/job-bank/applications/${id}`);
    return response.data;
  },

  // Overall Stats
  getJobBankStats: async () => {
    const response = await client.get('/job-bank/stats');
    return response.data;
  },
};

