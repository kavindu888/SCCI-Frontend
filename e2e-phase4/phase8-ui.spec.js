import { test, expect } from '@playwright/test';
import { YEAR, apiClient, expectNoConsoleErrors, login, openAs, randomNic, setFee } from './helpers.js';

// Phase 8a: content + console errors only; screenshots only on failure.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

test('P8-0: New Intake "Fees on approval" follows the selected category (3 states)', async ({ page }) => {
  const errors = await openAs(page, token);
  await setFee(api, 'IndividualNormal', 5000, 2500, YEAR);
  const settings = await api.get('/admin/settings/fees');
  const configured = (c) => settings.schedules.some((s) => s.category === c && Number(s.year) === YEAR && s.isActive !== false);
  const p = await api.post('/participants/individuals', { displayName: `P8 Fee ${Date.now()}`, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura' });
  await page.addInitScript(({ p }) => {
    sessionStorage.setItem('scci_intake_wizard', JSON.stringify({
      participant: { id: p.id, displayName: p.displayName, type: p.type, identifier: p.identifier, scciCode: p.scciCode },
      applicationId: null, step: 3, maxReached: 4, mode: 'new',
    }));
  }, { p });
  await page.goto('/intake/new');
  const fees = page.getByTestId('rail-fees');

  // State 1: no category yet.
  await expect(fees).toContainText('Select a membership category to see the fees.');

  // State 2: a configured category shows the entrance and annual fee at once.
  await page.getByRole('combobox', { name: 'Membership category' }).click();
  await page.getByRole('option', { name: 'General Membership' }).click();
  if (configured('IndividualNormal')) {
    await expect(fees.getByTestId('fee-entrance')).toBeVisible();
    await expect(fees.getByTestId('fee-annual')).toBeVisible();
  } else {
    await expect(fees.getByTestId('fee-not-configured')).toBeVisible();
  }

  // State 3: a category without a schedule shows the warning (otherwise it shows its fees: same rule as the API).
  await page.getByRole('combobox', { name: 'Membership category' }).click();
  await page.getByRole('option', { name: 'Women Entrepreneur' }).click();
  await expect(configured('IndividualWomen') ? fees.getByTestId('fee-entrance') : fees.getByTestId('fee-not-configured')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('P8-1: fee matrix lists every category; unset fees show Not configured; Set fee saves like the schedule form', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Category & Club Fee Matrix/ }).click();
  const matrix = page.getByTestId('fee-matrix');
  await expect(matrix.locator('tbody tr')).toHaveCount(9);
  // A far-away random year has no schedule at all: every row says Not configured.
  await matrix.getByLabel('Matrix year').fill(String(2060 + Math.floor(Math.random() * 39)));
  await expect(matrix.getByTestId('fee-not-configured-cell')).toHaveCount(9);
  await expect(matrix.getByTestId('fee-matrix-row-IndividualWomen')).toContainText('Not configured');
  // Set one: same form and save as the fee schedule; the row then shows the amounts.
  await matrix.getByTestId('fee-matrix-row-Corporate').getByRole('button', { name: 'Set fee' }).click();
  await page.getByLabel('Entrance Fee (1-Time) *').fill('4100');
  await page.getByLabel('Subscription Amount *').fill('2100');
  await page.getByRole('button', { name: 'Save Fee Schedule' }).click();
  await expect(matrix.getByTestId('fee-matrix-row-Corporate')).toContainText('4,100');
  await expect(matrix.getByTestId('fee-not-configured-cell')).toHaveCount(8);
  expectNoConsoleErrors(errors);
});
