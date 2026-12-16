import { jwtDecode } from 'jwt-decode';

const TOKEN_KEY = 'scci_membership_token';
const AVATAR_KEY = 'scci_admin_avatar';
// Extra copies of the token that the login page also writes. Logout must remove every one of them.
const LEGACY_TOKEN_KEYS = ['token', 'authToken', 'access_token', 'accessToken', 'scci_token'];

// NOTE: localStorage is the pragmatic choice for a first pass, but it is readable by any script on the
// page. A production system should consider httpOnly, SameSite cookies issued by the backend instead.
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => {
  [TOKEN_KEY, ...LEGACY_TOKEN_KEYS].forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
  localStorage.removeItem(AVATAR_KEY);
  // SEC-R1: personal data this browser remembered for convenience (applicant names, the half-filled intake form) must not
  // outlive the session on a shared computer.
  localStorage.removeItem('scci_recent_applications');
  ['scci_intake_wizard', 'intake_wizard_state', 'scci_breadcrumb_trail'].forEach((key) => sessionStorage.removeItem(key));
};

export const getStoredAvatar = () => localStorage.getItem(AVATAR_KEY) || null;
export const setStoredAvatar = (avatar) => {
  if (avatar && typeof avatar === 'string' && avatar.trim()) {
    localStorage.setItem(AVATAR_KEY, avatar);
  } else {
    localStorage.removeItem(AVATAR_KEY);
  }
  window.dispatchEvent(new Event('auth-user-updated'));
};

// Decodes (does NOT verify) the JWT payload. Signature verification is the backend's job; doing it
// client-side would be meaningless. Returns { id, name, permissions, avatarUrl } or null.
export function decodeUser(token = getToken()) {
  if (!token) return null;
  try {
    const payload = jwtDecode(token);
    // The API sends the same role under several claim names, so one claim can arrive as an array
    // (["Admin", "Admin"]). Collect every value, drop duplicates, and expose `role` as a single string.
    const claimValues = (v) => (Array.isArray(v) ? v : v ? [v] : []);
    const roles = [...new Set([
      ...claimValues(payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']),
      ...claimValues(payload.role),
      ...claimValues(payload.roles),
    ].filter((r) => typeof r === 'string' && r.trim()))];
    const role = roles[0] ?? 'Viewer';

    const storedAvatar = localStorage.getItem(AVATAR_KEY);

    return {
      id: payload.sub,
      name: payload.name ?? payload.sub ?? 'User',
      role,
      roles,
      permissions: Array.isArray(payload.permissions) ? payload.permissions : [],
      avatarUrl: storedAvatar || payload.avatarUrl || null,
      mustChangePassword: payload.mustChangePassword === 'true' || payload.mustChangePassword === true,
    };
  } catch {
    return null;
  }
}

export function isAuthenticated(token = getToken()) {
  if (!token) return false;
  try {
    const { exp } = jwtDecode(token);
    return !exp || exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function logout() {
  clearToken();
}
