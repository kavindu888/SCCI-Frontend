import client from './client';

const data = (request) => request.then((r) => r.data);

// Catalog: everyone reads it; only an administrator changes it (the API refuses others).
export const getServiceCatalog = () => data(client.get('/service-catalog'));
export const addServiceCategory = ({ name, reason }) => data(client.post('/service-catalog/categories', { name, reason }));
export const updateServiceCategory = ({ id, ...body }) => data(client.put(`/service-catalog/categories/${id}`, body));
export const deleteServiceCategory = ({ id, reason }) => client.delete(`/service-catalog/categories/${id}`, { params: { reason: reason || undefined } });
export const addServiceType = ({ categoryId, name, reason }) => data(client.post('/service-catalog/services', { categoryId, name, reason }));
export const updateServiceType = ({ id, ...body }) => data(client.put(`/service-catalog/services/${id}`, body));
export const deleteServiceType = ({ id, reason }) => client.delete(`/service-catalog/services/${id}`, { params: { reason: reason || undefined } });

// Service records and non-member recipients.
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
export const listServiceRecords = (params) => data(client.get('/service-records', { params: clean(params) }));
export const whoTookService = (params) => data(client.get('/service-records/who-took', { params: clean(params) }));
export const searchServiceAccounts = (search) => data(client.get('/service-records/accounts', { params: { search } }));
export const findRecipientByNic = (nic) => data(client.get('/service-records/recipients/by-nic', { params: { nic } }));
export const listRecipients = (params) => data(client.get('/service-records/recipients', { params: clean(params) }));
export const createServiceRecord = (body) => data(client.post('/service-records', body));
export const updateServiceRecord = (id, body) => data(client.put(`/service-records/${id}`, body));

// Member tabs.
export const listContributions = (pid) => data(client.get(`/participants/${pid}/contributions`));
export const listOtherIncome = (pid) => data(client.get(`/participants/${pid}/other-income`));
export const saveMemberEntry = (pid, kind, id, body) =>
  data(id ? client.put(`/participants/${pid}/${kind}/${id}`, body) : client.post(`/participants/${pid}/${kind}`, body));

// `base` is the entry's own URL, e.g. /service-records/<id> or /participants/<pid>/contributions/<id>.
export const removeEntry = (base, reason) => data(client.post(`${base}/remove`, { reason }));
export const entryHistory = (base) => data(client.get(`${base}/history`));
