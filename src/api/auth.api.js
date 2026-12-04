import client from './client';

// POST /auth/login -> { token, expiresAt, user: { id, username, name, role, permissions } }
export const login = ({ username, password }) =>
  client.post('/auth/login', { username, password }).then((r) => r.data);

// POST /auth/change-password -> { token, expiresAt }
export const changePassword = (payload) =>
  client.post('/auth/change-password', payload).then((r) => r.data);

// GET /auth/me -> UserProfileDto
export const getCurrentUser = () =>
  client.get('/auth/me').then((r) => r.data);
