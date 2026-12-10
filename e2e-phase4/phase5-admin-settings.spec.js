import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Phase 5 item 7: Admin Settings (functional only). "Run lifecycle now" shows a preview first; the fee matrix has
// inline API errors, an optional reason, last changed and a change history with old/new values; the removed
// maintenance actions are gone.

let token;
let api;
let year; // a free Association year within the form's range (2020-2035)

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  const taken = new Set((await api.get('/admin/settings/fees')).schedules.filter((s) => s.category === 'Association').map((s) => s.year));
  year = [2035, 2034, 2033, 2032, 2031, 2029, 2028, 2027].find((y) => !taken.has(y));
});

test.afterAll(async () => {
  if (year) await api.del(`/admin/settings/fees/schedule/Association/${year}`).catch(() => {});
});

test('P5-7: Run lifecycle now is possible only after a preview, and the preview matches the run', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Policies & DB Maintenance/ }).click();
  const panel = page.getByTestId('lifecycle-run-panel');
  await expect(panel).toBeVisible();
  await expect(page.getByText(/Backfill unique IDs/i)).toHaveCount(0);
  await expect(page.getByText(/Root Fail-Safe/i)).toHaveCount(0);

  const runButton = panel.getByRole('button', { name: 'Run lifecycle now' });
  await expect(runButton).toBeDisabled();
  await panel.getByRole('button', { name: 'Preview lifecycle run' }).click();
  const expected = await api.get('/members/lifecycle-preview');
  await expect(panel.getByTestId('lifecycle-preview-count')).toHaveText(`${expected.count} member(s) will change status`);
  await expect(panel.getByTestId('lifecycle-preview-youth')).toContainText(`over ${expected.youthMaxAge}`);

  if (expected.count > 0 || expected.youthToAlumni > 0) {
    await expect(runButton).toBeEnabled();
    await runButton.click();
    await expect(page.getByRole('status').filter({ hasText: 'Lifecycle run completed' })).toHaveCount(1);
    await expect(panel.getByTestId('lifecycle-preview')).toHaveCount(0);
    expect((await api.get('/members/lifecycle-preview')).count).toBe(0);
  } else {
    await expect(runButton).toBeDisabled();
    await expect(panel.getByTestId('lifecycle-preview')).toContainText('Nothing to change');
  }
  expectNoConsoleErrors(errors);
});

test('P5-7: fee matrix: inline API error, reason, last changed and change history with old/new values', async ({ page }) => {
  test.skip(!year, 'no free Association year in the form range');
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Category & Club Fee Matrix/ }).click();
  await page.getByRole('button', { name: 'Add Fee Schedule' }).click();
  const form = page.locator('form').filter({ has: page.getByLabel('Effective from (optional)') });
  await form.locator('select').first().selectOption('Association');
  await form.locator('input[type="number"]').first().fill(String(year));
  await page.getByLabel('Entrance Fee (1-Time) *').fill('2000');
  await page.getByLabel('Subscription Amount *').fill('1500');
  await expect(page.getByTestId('fee-impact')).toContainText('the next bill');

  // An effective date outside the year: the API message shows in the form; nothing is saved.
  await page.getByLabel('Effective from (optional)').fill(`${year - 1}-06-01`);
  await page.getByRole('button', { name: 'Save Fee Schedule' }).click();
  await expect(page.getByTestId('fee-error')).toContainText(`must take effect within ${year}`);
  expect((await api.get('/admin/settings/fees')).schedules.some((s) => s.category === 'Association' && s.year === year)).toBe(false);

  await page.getByLabel('Effective from (optional)').fill('');
  await page.getByLabel('Reason for the change (optional)').fill('Fee e2e: new year');
  await page.getByRole('button', { name: 'Save Fee Schedule' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'New fee schedule added successfully' })).toHaveCount(1);
  await expect(page.getByTestId('fee-last-changed')).toContainText('Last changed by');

  await page.getByRole('button', { name: 'Change history' }).click();
  const history = page.getByTestId('settings-history-Fees');
  await expect(history.locator('li').first()).toContainText('Reason: Fee e2e: new year');
  await expect(history.locator('li').first()).toContainText(`Trade Association & Guild · ${year} · Annual`);
  await expect(history.locator('li').first()).toContainText('Subscription: not set → 1,500');
  // The one expected 400 is the rejected save above (shown inline); anything else is a real error.
  const expected400 = errors.findIndex((e) => e.includes('status of 400'));
  expect(expected400).toBeGreaterThanOrEqual(0);
  errors.splice(expected400, 1);
  expectNoConsoleErrors(errors);
});
