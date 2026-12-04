import client from './client';

// Administrator only (the API answers 403 to other roles).
export const listUsers = () => client.get('/admin/users').then((res) => res.data);
export const createUser = (payload) => client.post('/admin/users', payload).then((res) => res.data);
export const changeUserRole = (id, role) => client.put(`/admin/users/${id}/role`, { role }).then((res) => res.data);
export const changeUserStatus = (id, isActive) => client.patch(`/admin/users/${id}/status`, { isActive }).then((res) => res.data);
