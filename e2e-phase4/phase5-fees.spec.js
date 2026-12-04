import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Phase 5 item 2: the fee schedule is the only fee source. No default amounts in the admin form or the ledger;
// without an active fee the UI says "No fee set for <category> <year>".

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

test('P5-2: Add Fee Schedule starts empty and saves Effective from', async ({ page }) => {
  const errors = await openAs(page, token);
  const year = 2030 + Math.floor(Math.random() * 6);
  const billed = await api.get('/admin/settings/fees/billed');
  test.skip(billed.some((b) => b.category === 'Association' && b.year === year), 'already billed');

  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Category & Club Fee Matrix/ }).click();
  await page.getByRole('button', { name: 'Add Fee Schedule' }).click();
  await expect(page.getByLabel('Entrance Fee (1-Time) *')).toHaveValue('');
  await expect(page.getByLabel('Subscription Amount *')).toHaveValue('');
  await expect(page.getByLabel('Effective from (optional)')).toHaveValue('');

  await page.locator('form').filter({ has: page.getByLabel('Effective from (optional)') }).locator('select').first().selectOption('Association');
  await page.locator('form').filter({ has: page.getByLabel('Effective from (optional)') }).locator('input[type="number"]').first().fill(String(year));
  await page.getByLabel('Entrance Fee (1-Time) *').fill('3100');
  await page.getByLabel('Subscription Amount *').fill('1600');
  await page.getByLabel('Effective from (optional)').fill(`${year}-04-01`);
  await page.getByRole('button', { name: 'Save Fee Schedule' }).click();
  await expect(page.getByRole('status').filter({ hasText: /Fee schedule (updated|added)|New fee schedule added/ })).toHaveCount(1);

  const fees = await api.get('/admin/settings/fees');
  const saved = fees.schedules.find((s) => s.category === 'Association' && s.year === year);
  expect(saved).toMatchObject({ entranceFee: 3100, annualFee: 1600, effectiveFrom: `${year}-04-01` });
  expect(fees.defaultEntranceFee).toBeUndefined();
  expect(fees.defaultAnnualFee).toBeUndefined();
  expectNoConsoleErrors(errors);
});

test('P5-2: the billing ledger shows "No fee set" and no amount for a year without a fee', async ({ page }) => {
  const errors = await openAs(page, token);
  const { appId, participantId } = await draftApplication(api, { category: 'Corporate' });
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'Fee e2e' });
  for (const stage of ['Committee', 'Board']) {
    await api.post(`/membership-applications/${appId}/decision`, { stage, decision: 'Approved', meetingNo: 'M-1', overrideReason: 'Fee e2e' });
  }

  await page.goto(`/participants/${participantId}`);
  await page.getByRole('tab', { name: /Billing/ }).click();
  await page.getByRole('button', { name: /Issue New Fee \/ Bill/ }).click();
  const yearInput = page.locator('input[type="number"][max="2040"]');
  await yearInput.fill('2039');
  await expect(page.getByTestId('fee-not-set')).toHaveText(/^No fee set for Corporate 2039/);
  await expect(page.locator('input[type="number"][min="1"]').first()).toHaveValue('');
  expectNoConsoleErrors(errors);
});
