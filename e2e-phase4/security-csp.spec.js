import { test, expect } from '@playwright/test';
import { login, openAs, reportReady } from './helpers.js';

// SEC-R1: the production Content-Security-Policy (vercel.json) must not break the app. This spec only makes sense against the
// BUILT app served with those headers: `npm run build` then `npx vite preview --port 5176` (the preview server sends the headers of
// vercel.json), then E2E_CSP=1 E2E_BASE_URL=http://localhost:5176 npx playwright test security-csp.
test.skip(!process.env.E2E_CSP, 'run against the built app with the production headers (see the comment at the top)');

test('SEC-CSP: the app and its report dialog work under the production CSP, with no policy violation', async ({ page, request }) => {
  const token = await login(request);
  const violations = [];
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber} ${(e.sample || '').slice(0, 80)}`));
  });
  const consoleCsp = [];
  page.on('console', (m) => { if (/content security policy/i.test(m.text())) consoleCsp.push(m.text().slice(0, 200)); });
  await openAs(page, token);

  const response = await page.goto('/');
  const h = response.headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['content-security-policy']).toContain("object-src 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['referrer-policy']).toBeTruthy();
  expect(h['permissions-policy']).toBeTruthy();

  await expect(page.locator('#root')).not.toBeEmpty();
  await page.goto('/participants');
  await page.waitForTimeout(1500);

  // the report dialog: jsPDF, pdf.js worker (+ wasm), fonts and the logo image all load under the policy
  await page.getByTestId('applications-report-button').first().click();
  await reportReady(page);
  await expect(page.getByTestId('report-page-indicator')).toBeVisible();
  await page.getByTestId('report-format-xlsx').check();
  await reportReady(page);
  await page.getByTestId('report-close').click();

  await page.goto('/');
  await page.waitForTimeout(1500);
  violations.push(...(await page.evaluate(() => window.__csp ?? [])));
  expect(violations, `CSP violations:\n${violations.join('\n')}`).toEqual([]);
  expect(consoleCsp).toEqual([]);

  // an inline script injected by an attacker would be refused by the policy
  const blocked = await page.evaluate(() => {
    window.__ran = false;
    const s = document.createElement('script');
    s.textContent = 'window.__ran = true';
    document.body.appendChild(s);
    return window.__ran;
  });
  expect(blocked).toBe(false);
});
