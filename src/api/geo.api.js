import client from './client';

// P9b: district / DS division / GN division master lists.
// GET /geo -> { defaultDistrict, districts: [{ id, name, province, dsDivisions: [{ id, name, source, gnDivisions: [{ id, name, source }] }] }] }
export const getGeoTree = () => client.get('/geo').then((r) => r.data);

// Admin only. Each returns the new item; a duplicate is a 409 with a friendly message.
export const addDsDivision = ({ district, name }) => client.post('/geo/ds-divisions', { district, name }).then((r) => r.data);
export const addGnDivision = ({ district, dsDivision, name }) =>
  client.post('/geo/gn-divisions', { district, dsDivision, name }).then((r) => r.data);
export const renameDsDivision = ({ id, name }) => client.put(`/geo/ds-divisions/${id}`, { name }).then((r) => r.data);
export const renameGnDivision = ({ id, name }) => client.put(`/geo/gn-divisions/${id}`, { name }).then((r) => r.data);
export const deleteDsDivision = (id) => client.delete(`/geo/ds-divisions/${id}`).then((r) => r.data);
export const deleteGnDivision = (id) => client.delete(`/geo/gn-divisions/${id}`).then((r) => r.data);
