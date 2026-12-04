import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// Shared with the backend's own tests so both sides agree on the test secret / issuer / audience.
import {
  TEST_AUDIENCE, TEST_ISSUER, TEST_JWT_SECRET,
} from '../../membership-service/tests/testEnv.js';
import { PERMISSIONS } from '../../membership-service/src/config/permissions.js';

export const ALL_PERMISSIONS = Object.values(PERMISSIONS).flatMap((group) => Object.values(group));

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

export function signToken({ name = 'Dev User', permissions = ALL_PERMISSIONS, secret = TEST_JWT_SECRET, exp } = {}) {
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64({
    sub: 'e2e-user', name, iss: TEST_ISSUER, aud: TEST_AUDIENCE, permissions,
    exp: exp ?? Math.floor(Date.now() / 1000) + 3600,
  });
  const sig = crypto.createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}

export async function login(page, token = signToken()) {
  await page.goto('/login');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/login');
  await page.fill('#token', token);
  await page.getByRole('button', { name: 'Use token' }).click();
  await page.waitForURL('/');
}

// Radix <Select>: open by trigger id, choose by visible option label.
export async function pick(page, id, optionName) {
  await page.locator(`#${id}`).click();
  await page.getByRole('option', { name: optionName, exact: true }).click();
}

export const mainNav = (page) => page.getByRole('navigation', { name: 'Main' });

// Signs the page in without touching the login form (token is planted before any app code runs).
export async function authed(page, token = signToken()) {
  await page.addInitScript((t) => localStorage.setItem('scci_membership_token', t), token);
}

// ---- API-driven setup, so UI tests can start from a known state ------------------------------------
const API = 'http://localhost:3000/api';

export function apiClient(request, token = signToken()) {
  const call = async (method, path, data) => {
    const res = await request[method](`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, data });
    const body = await res.json().catch(() => null);
    if (!res.ok()) throw new Error(`${method.toUpperCase()} ${path} -> ${res.status()} ${JSON.stringify(body)}`);
    return body;
  };
  return {
    get: (p) => call('get', p),
    post: (p, d) => call('post', p, d ?? {}),
    patch: (p, d) => call('patch', p, d ?? {}),
  };
}

export const uid = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const contact = { mobile: '0771234567', email: 'e2e@example.lk' };

export const createIndividual = (a, overrides = {}) =>
  a.post('/participants/individuals', { displayName: 'E2E Person', nic: `NIC${uid()}`, ...contact, ...overrides });

export const createOrganisation = (a, overrides = {}) =>
  a.post('/participants/organisations', {
    displayName: 'E2E Org', identifier: `PV${uid()}`, legalStatus: 'PrivateLimited', ...contact, ...overrides,
  });

// Takes a participant through the whole workflow up to a given application status.
export async function applicationInStatus(a, status, { participant, category = 'IndividualNormal' } = {}) {
  const p = participant ?? (await createIndividual(a));
  const app = await a.post('/membership-applications', { participantId: p.id, categoryApplied: category });
  const base = `/membership-applications/${app.id}`;
  if (status === 'Draft') return { participant: p, app };
  await a.post(`${base}/submit`);
  if (status === 'Submitted') return { participant: p, app };
  await a.post(`${base}/eligibility`, { eligibility: 'Eligible' });
  if (status === 'UnderReview') return { participant: p, app };
  await a.post(`${base}/approval-steps`, { stepType: 'MembershipDevelopmentCommittee', decision: 'Approved' });
  await a.post(`${base}/approval-steps`, { stepType: 'BoardOfDirectors', decision: 'Approved' });
  const member = await a.post(`${base}/approve`, { membershipNo: `MEM-${uid()}` });
  return { participant: p, app, member };
}

export async function approvedMember(a, { category = 'IndividualNormal', displayName } = {}) {
  const participant = await createIndividual(a, displayName ? { displayName } : {});
  const { app, member } = await applicationInStatus(a, 'Approved', { participant, category });
  return { participant, app, member };
}

// Creates (or resets) a real staff user in the TEST database, so the password login can be exercised end to end.
export function createTestUser({ username, password, displayName = 'E2E User', role = 'Admin' }) {
  const script = fileURLToPath(new URL('../../membership-service/tests/support/createTestUser.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script, username, password, displayName, role], { encoding: 'utf8', timeout: 60000 });
  if (result.status !== 0) throw new Error(`createTestUser failed: ${result.stderr}`);
}

// Runs the nightly job (no HTTP trigger) in its own process against the test database.
export function reviewArrears(asOf = '2026-09-30') {
  const script = fileURLToPath(new URL('../../membership-service/tests/support/reviewArrears.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script, asOf], { encoding: 'utf8', timeout: 60000 });
  if (result.status !== 0) throw new Error(`reviewArrears failed: ${result.stderr}`);
  return JSON.parse(result.stdout.trim().split('\n').pop());
}
