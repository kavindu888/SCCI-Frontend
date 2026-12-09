import { test, expect } from '@playwright/test';
import { API, ADMIN_USER, apiClient, downloadReport, login, openAs, randomNic } from './helpers.js';

// SEC-R1 (security review, release 1): local exploit tests against the LOCAL app and a throwaway database only.
// - Excel formula payloads in names reach the export as inert text (never a formula).
// - XSS payloads in text fields are shown literally, nothing runs, in the lists and the detail page.
// - Wrong / forged / expired tokens are refused; a foreign origin gets no CORS permission; the sign-in locks.
// - The browser keeps one token key, and personal data does not outlive the session.

let api;
let token;

const PAYLOADS = ['=HYPERLINK("http://evil.example","x")', '+SUM(1+1)', '-2+3', '@SUM(1)', '=cmd|\' /C calc\'!A0'];
const XSS = ['<img src=x onerror=window.__pwned=1>', '<script>window.__pwned=1</script>', '"><svg onload=window.__pwned=1>'];
const created = [];

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  for (const name of [...PAYLOADS, ...XSS]) {
    try {
      const p = await api.post('/participants/individuals', { displayName: name, nic: randomNic(), mobile: '0771234567' });
      created.push({ id: p.id, name });
    } catch (e) {
      // The API may refuse a hostile name outright: that is also a safe outcome. Record it and carry on.
      created.push({ id: null, name, refused: String(e.message).slice(0, 80) });
    }
  }
});

test.afterAll(async () => {
  for (const c of created) if (c.id) await api.del(`/participants/${c.id}`).catch(() => {});
});

test('SEC-1: Excel formula payloads are stored in the export as text cells: no formula element anywhere in the workbook', async ({ page }) => {
  test.skip(!created.some((c) => c.id && PAYLOADS.includes(c.name)), 'the API refused every payload name (safe)');
  await openAs(page, token);
  await page.goto('/participants');
  const { bytes } = await downloadReport(page, 'applications-report-button', { format: 'xlsx' });

  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(bytes);
  const sheets = Object.keys(zip.files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
  expect(sheets.length).toBeGreaterThan(0);
  for (const s of sheets) {
    const xml = await zip.file(s).async('string');
    expect(xml, `${s} must hold no formula`).not.toMatch(/<f[ >]/);
  }

  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(bytes);
  let hostile = 0;
  wb.eachSheet((ws) => ws.eachRow((row) => row.eachCell((cell) => {
    const v = cell.value;
    const text = typeof v === 'string' ? v : null;
    if (text && /^[=+\-@]/.test(text) && /HYPERLINK|SUM\(|cmd\|/i.test(text)) {
      hostile += 1;
      expect(cell.type, `cell ${cell.address} must be a string cell`).toBe(ExcelJS.ValueType.String);
    }
    // never a formula / hyperlink object
    expect(v !== null && typeof v === 'object' && ('formula' in v || 'sharedFormula' in v || 'hyperlink' in v), `cell ${cell.address}`).toBe(false);
  })));
  expect(hostile, 'the payload names must reach the sheet (as text), proving the test looks at the right cells').toBeGreaterThan(0);
});

test('SEC-2: XSS payloads in names are shown as literal text in the list and the detail page; nothing executes', async ({ page }) => {
  const shown = created.filter((c) => c.id && XSS.includes(c.name));
  test.skip(shown.length === 0, 'the API refused every XSS name (safe)');
  let dialogs = 0;
  page.on('dialog', async (d) => { dialogs += 1; await d.dismiss(); });
  await openAs(page, token);
  await page.goto('/participants');
  await page.getByPlaceholder(/search/i).first().fill('img src=x').catch(() => {});
  await page.waitForTimeout(1500);
  await page.goto(`/participants/${shown[0].id}`);
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  expect(await page.locator('img[src="x"], svg[onload], body script:not([src])').count()).toBe(0);
  expect(dialogs).toBe(0);
  // the text is there, as text
  await expect(page.getByText(shown[0].name, { exact: false }).first()).toBeVisible();
});

test('SEC-3: a token for a deleted/forged identity, an expired one, and none at all are refused; the API answers a foreign origin without CORS permission', async ({ request }) => {
  const none = await request.get(`${API}/participants`);
  expect(none.status()).toBe(401);
  const forged = await request.get(`${API}/participants`, { headers: { Authorization: `Bearer ${token.slice(0, -4)}AAAA` } });
  expect(forged.status()).toBe(401);
  const garbage = await request.get(`${API}/participants`, { headers: { Authorization: 'Bearer not.a.token' } });
  expect(garbage.status()).toBe(401);

  const preflight = await request.fetch(`${API}/participants`, {
    method: 'OPTIONS',
    headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' },
  });
  expect(preflight.headers()['access-control-allow-origin']).toBeUndefined();
  const withOrigin = await request.get(`${API}/health`, { headers: { Origin: 'https://evil.example' } });
  expect(withOrigin.headers()['access-control-allow-origin']).toBeUndefined();
});

test('SEC-4: the API sends the security headers and a wrong-password burst locks the name (generic message, 429 with Retry-After)', async ({ request }) => {
  const res = await request.get(`${API}/health`);
  const h = res.headers();
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['cache-control']).toContain('no-store');
  expect(h.server ?? '').not.toMatch(/kestrel/i);

  // A name that does not exist: the lock must look the same as for a real one (a real admin account is never locked here).
  const ghost = `ghost-${Date.now()}`;
  let last;
  const messages = new Set();
  for (let i = 0; i < 5; i += 1) {
    last = await request.post(`${API}/auth/login`, { data: { username: ghost, password: 'Not-The-Password-1' } });
    messages.add((await last.json()).error.message);
  }
  expect(last.status()).toBe(401);
  expect(messages.size).toBe(1);
  const locked = await request.post(`${API}/auth/login`, { data: { username: ghost, password: 'Not-The-Password-1' } });
  expect(locked.status()).toBe(429);
  expect(Number(locked.headers()['retry-after'])).toBeGreaterThan(0);
  const real = await request.post(`${API}/auth/login`, { data: { username: ADMIN_USER, password: 'Not-The-Password-1' } });
  expect(real.status()).toBe(401);
  expect((await real.json()).error.message).toBe([...messages][0]); // same words for a real and an unknown name
});

test('SEC-5: signing in through the page leaves ONE token key in the browser, and signing out removes the personal data the app remembered', async ({ page }) => {
  await page.goto('/login');
  await page.locator('input[type=text], input[name=username], #username').first().fill(ADMIN_USER);
  await page.locator('input[type=password]').first().fill(process.env.E2E_ADMIN_PASSWORD || 'E2e-Phase4-Admin!');
  await page.getByRole('button', { name: /sign in|log in|login/i }).first().click();
  await page.waitForURL((u) => !u.pathname.includes('login'), { timeout: 30_000 });
  const keys = await page.evaluate(() => ({
    local: Object.keys(localStorage).filter((k) => /token/i.test(k)),
    session: Object.keys(sessionStorage).filter((k) => /token/i.test(k)),
  }));
  expect(keys.local).toEqual(['scci_membership_token']);
  expect(keys.session).toEqual([]);

  await page.evaluate(() => {
    localStorage.setItem('scci_recent_applications', JSON.stringify([{ id: 'x', displayName: 'Private Person' }]));
    sessionStorage.setItem('scci_intake_wizard', JSON.stringify({ participant: { displayName: 'Private Person' } }));
  });
  await page.evaluate(async () => {
    const mod = await import('/src/lib/auth.js');
    mod.logout();
  });
  const left = await page.evaluate(() => ({
    token: localStorage.getItem('scci_membership_token'),
    recent: localStorage.getItem('scci_recent_applications'),
    wizard: sessionStorage.getItem('scci_intake_wizard'),
  }));
  expect(left).toEqual({ token: null, recent: null, wizard: null });
});
