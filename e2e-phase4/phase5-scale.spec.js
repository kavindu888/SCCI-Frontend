import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, PDF_DATA_URL } from './helpers.js';

// Phase 5 item 5: one scale engine from the Scale settings. Edit -> Preview ("N businesses will change") -> Confirm;
// the background recalculation changes exactly N; the simulator and the classify API agree.

let token;
let api;
let original;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  original = (await api.get('/settings/Scale')).value;
});

test.afterAll(async () => {
  if (original) await api.put('/settings/Scale', { value: original, reason: 'Scale e2e: restore' });
});

const rnd = () => Math.random().toString(36).slice(2, 7);

async function business(sector, turnover, employees) {
  const org = await api.post('/participants/organisations', {
    entityType: 'Organisation', registrationNo: `PV ${Math.floor(100000 + Math.random() * 899999)}`, registeredName: `Scale E2E ${rnd()}`,
    displayName: `Scale E2E ${rnd()}`, mobile: '0771234567', district: 'Ratnapura',
  });
  return api.post(`/participants/${org.id}/business-profiles`, {
    businessName: `Scale Biz ${rnd()}`, businessRegistrationNo: `PV ${Math.floor(100000 + Math.random() * 899999)}`, brDocumentUrl: PDF_DATA_URL,
    registrationDate: '2020-01-01', isPrimary: true, sector, annualTurnoverMillions: turnover, employeeCount: employees,
  });
}

async function waitForRecalculation(version) {
  for (let i = 0; i < 60; i++) {
    const s = await api.get('/scale/status');
    if (!s.busy && s.lastVersion === version) return s;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('recalculation did not finish');
}

test('P5-5: preview count equals the businesses that change after Confirm; simulator agrees', async ({ page }) => {
  // Start from the saved rules, with the Services small limit well above 30 employees.
  const base = structuredClone(original);
  base.thresholds.Services.micro.maxEmployees = 10;
  base.thresholds.Services.small.maxEmployees = 50;
  const saved = await api.put('/settings/Scale', { value: base, reason: 'Scale e2e: base' });
  await waitForRecalculation(saved.version);

  const biz = await business('Tourism & Hospitality', 100, 30);
  expect(biz.sizeCategory).toBe('Small');

  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Enterprise Scale Thresholds/ }).click();
  const panel = page.getByTestId('settings-panel-Scale');
  await expect(panel).toBeVisible();
  await panel.locator('#setting-thresholds-Services-small-maxEmployees').fill('20');

  // Confirm is only possible after a preview.
  await expect(panel.getByRole('button', { name: 'Confirm and save' })).toBeDisabled();
  await panel.getByRole('button', { name: 'Preview impact' }).click();
  const countText = await panel.getByTestId('preview-count-businessesWillChange').innerText();
  const willChange = Number(countText.match(/(\d+)\s*$/)[1]);
  expect(willChange).toBeGreaterThanOrEqual(1);

  const before = Object.fromEntries((await api.get('/scale/status')).counts.map((c) => [c.tier, c.count]));
  await panel.getByRole('button', { name: 'Confirm and save' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Enterprise Scale saved.' })).toHaveCount(1);
  const version = (await api.get('/settings/Scale')).version;
  const status = await waitForRecalculation(version);
  expect(status.lastChanged).toBe(willChange);
  await expect(panel.getByTestId('scale-status')).toContainText(`${willChange} business(es) changed size`);
  const after = Object.fromEntries(status.counts.map((c) => [c.tier, c.count]));
  expect((after.Medium ?? 0) - (before.Medium ?? 0)).toBeGreaterThanOrEqual(1);

  // The stored tier, the classify API and the Admin simulator agree.
  const p = await api.get(`/participants/${biz.participantId}`);
  expect(p.businessProfiles.find((b) => b.id === biz.id).sizeCategory).toBe('Medium');
  await panel.getByLabel('Simulator sector').fill('Tourism & Hospitality');
  await panel.getByLabel('Simulator turnover (LKR Mn)').fill('100');
  await panel.getByLabel('Simulator employees').fill('30');
  await panel.getByRole('button', { name: 'Classify' }).click();
  await expect(panel.getByTestId('scale-simulator-result')).toContainText('Medium');
  const classified = await api.post('/scale/classify', { turnoverMillions: 100, employees: 30, sector: 'Tourism & Hospitality' });
  expect(classified.tier).toBe('Medium');
  expectNoConsoleErrors(errors);
});
