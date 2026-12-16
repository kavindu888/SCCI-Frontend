import { request as playwrightRequest } from '@playwright/test';
import { API, ADMIN_USER, ADMIN_PASSWORD, FIRST_LOGIN_PASSWORD, login } from './helpers.js';

// The throwaway database starts with the first-login admin, which must change its password before anything else.
export default async function globalSetup() {
  const request = await playwrightRequest.newContext();
  try {
    if (await login(request)) return;
    const first = await login(request, FIRST_LOGIN_PASSWORD);
    if (!first) throw new Error(`Cannot sign in as ${ADMIN_USER} on ${API}. Is the test API running on a throwaway database?`);
    const r = await request.post(`${API}/auth/change-password`, {
      headers: { Authorization: `Bearer ${first}` },
      data: { currentPassword: FIRST_LOGIN_PASSWORD, newPassword: ADMIN_PASSWORD, confirmPassword: ADMIN_PASSWORD },
    });
    if (!r.ok()) throw new Error(`change-password failed: ${r.status()} ${await r.text()}`);
  } finally {
    await request.dispose();
  }
}
