import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, PDF_DATA_URL } from './helpers.js';

// Phase 9a: the business size is always generated from the saved Enterprise Scale settings. Change a threshold in Admin
// Settings (Edit -> Preview impact -> Confirm and save) and the size changes on the Businesses tab and on the Dashboard.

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
  if (original) await api.put('/settings/Scale', { value: original, reason: 'P9a e2e: restore' });
});

// Every test starts from the saved rules the suite found, so the tests do not depend on each other's threshold changes.
test.beforeEach(async () => {
  await api.put('/settings/Scale', { value: original, reason: 'P9a e2e: reset' });
});

const rnd = () => Math.floor(100000 + Math.random() * 899999);

/** An existing (paper-file) member with one business: on the chamber roll, so the Dashboard counts it. */
async function member(sector, turnover, employees) {
  const org = await api.post('/participants/organisations', {
    existingMember: true, entityType: 'Organisation', registrationNo: `PV ${rnd()}`, registeredName: `Scale9 ${rnd()}`,
    displayName: `Scale9 Co ${rnd()}`, mobile: '0771234567', district: 'Ratnapura',
  });
  const biz = await api.post(`/participants/${org.id}/business-profiles`, {
    businessName: `Scale9 Biz ${rnd()}`, businessRegistrationNo: `PV ${rnd()}`, brDocumentUrl: PDF_DATA_URL,
    registrationDate: '2020-01-01', isPrimary: true, sector, annualTurnoverMillions: turnover, employeeCount: employees,
  });
  const until = new Date(); until.setFullYear(until.getFullYear() + 1);
  await api.post(`/participants/${org.id}/existing-member`, { memberSince: '2005-04-01', category: 'Corporate', validUntil: until.toISOString().slice(0, 10) });
  return { participantId: org.id, businessId: biz.id };
}

const scaleCount = async (label) => {
  const a = await api.get('/dashboard/analytics');
  return a.scales.find((s) => s.label === label)?.count ?? 0;
};

test('P9a: a threshold change in Settings changes the size on the Businesses tab and on the Dashboard', async ({ page }) => {
  // Mining & Gemmology is Manufacturing; 8.5 Mn and 6 employees are Micro under the saved limits (15 Mn / 10 employees).
  const base = structuredClone(original);
  base.criteriaRule = 'HigherOf';
  base.thresholds.Manufacturing.micro = { maxEmployees: 10, maxTurnoverMillions: 15 };
  base.sectorGroups['Mining & Gemmology'] = 'Manufacturing';
  await api.put('/settings/Scale', { value: base, reason: 'P9a e2e: base' });

  const m = await member('Mining & Gemmology', 8.5, 6);
  expect((await api.get(`/participants/${m.participantId}`)).businessProfiles[0].sizeCategory).toBe('Micro');
  const microBefore = await scaleCount('Micro');
  const smallBefore = await scaleCount('Small');

  const errors = await openAs(page, token);

  // Businesses tab: Micro.
  await page.goto(`/participants/${m.participantId}`);
  await page.getByRole('tab', { name: 'Businesses' }).click();
  await expect(page.getByTestId('business-size').first()).toContainText('Micro');

  // Admin Settings: Manufacturing Micro turnover limit 15 -> 8, so 8.5 is no longer Micro.
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Enterprise Scale Thresholds/ }).click();
  const panel = page.getByTestId('settings-panel-Scale');
  await expect(panel).toBeVisible();
  await panel.locator('#setting-thresholds-Manufacturing-micro-maxTurnoverMillions').fill('8');
  await panel.getByRole('button', { name: 'Preview impact' }).click();
  const willChange = Number((await panel.getByTestId('preview-count-businessesWillChange').innerText()).match(/(\d+)\s*$/)[1]);
  expect(willChange).toBeGreaterThanOrEqual(1);
  await panel.getByRole('button', { name: 'Confirm and save' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Enterprise Scale saved.' })).toHaveCount(1);

  // The status line is accurate (the recalculation ran as part of the save) and the history says what it did.
  await expect(panel.getByTestId('scale-status')).toContainText(`${willChange} business(es) changed size`);
  await expect(panel.getByTestId('scale-status')).not.toContainText('No recalculation has run');
  const stored = (await api.get(`/participants/${m.participantId}`)).businessProfiles[0];
  expect(stored.sizeCategory).toBe('Small');

  // Businesses tab: Small now.
  await page.goto(`/participants/${m.participantId}`);
  await page.getByRole('tab', { name: 'Businesses' }).click();
  await expect(page.getByTestId('business-size').first()).toContainText('Small');

  // Dashboard: the Micro bar went down and the Small bar went up (the same roll businesses, from the API the page uses).
  await page.goto('/?tab=sectors');
  await expect(page.getByTestId('scale-bars')).toBeVisible();
  expect(await scaleCount('Micro')).toBeLessThan(microBefore);
  expect(await scaleCount('Small')).toBeGreaterThan(smallBefore);
  const labels = await page.getByTestId('scale-bars').getByTestId('bar-label').allInnerTexts();
  const counts = await page.getByTestId('scale-bars').getByTestId('bar-count').allInnerTexts();
  const shown = Object.fromEntries(labels.map((l, i) => [l.trim().toLowerCase(), Number(counts[i])]));
  expect(shown.small).toBe(await scaleCount('Small'));
  expect(shown.micro).toBe(await scaleCount('Micro'));
  expectNoConsoleErrors(errors);
});

test('P9a: a manual size is marked Manual with who, when and why, and clearing it goes back to automatic', async ({ page }) => {
  const m = await member('Textiles & Apparel', 8.5, 6);
  await api.put(`/participants/${m.participantId}/business-profiles/${m.businessId}`, {
    isManualScaleOverride: true, sizeCategory: 'Large', scaleOverrideReason: 'Sized with the parent company',
  });
  const errors = await openAs(page, token);
  await page.goto(`/participants/${m.participantId}`);
  await page.getByRole('tab', { name: 'Businesses' }).click();
  const cell = page.getByTestId('business-size').first();
  await expect(cell).toContainText('Large');
  await expect(cell.getByTestId('size-manual')).toContainText('Manual');
  await expect(page.getByText('Sized with the parent company').first()).toBeVisible();

  await api.put(`/participants/${m.participantId}/business-profiles/${m.businessId}`, { isManualScaleOverride: false });
  await page.reload();
  await page.getByRole('tab', { name: 'Businesses' }).click();
  await expect(page.getByTestId('business-size').first()).toContainText('Micro');
  await expect(page.getByTestId('size-manual')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('P9a: missing turnover or employees shows Not enough data, never a size', async ({ page }) => {
  const m = await member('Textiles & Apparel', 8.5, null);
  const errors = await openAs(page, token);
  await page.goto(`/participants/${m.participantId}`);
  await page.getByRole('tab', { name: 'Businesses' }).click();
  await expect(page.getByTestId('business-size').first()).toContainText('Not enough data');
  expectNoConsoleErrors(errors);
});
