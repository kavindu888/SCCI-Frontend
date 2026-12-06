import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs } from './helpers.js';

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

// P7a-2: Active / Deactivated are sidebar sub-links now (the pill tabs were removed).
const tab = (page, name) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: new RegExp(`^${name} Accounts`) });
const results = (page) => page.getByTestId('participant-results-list');
const search = (page) => page.getByPlaceholder(/Search by Name, NIC/);

test('P4-6: Active and Deactivated tabs, search, filter chips, open and activate', async ({ page }) => {
  const stamp = Date.now().toString().slice(-6);
  const active = await draftApplication(api, { name: `Tabcheck Active ${stamp}` });
  const gone = await draftApplication(api, { name: `Tabcheck Gone ${stamp}` });
  await api.patch(`/participants/${gone.participantId}/status`, { isActive: false });
  const errors = await openAs(page, token);

  await page.goto('/participants');
  await expect(page.getByRole('heading', { name: 'Active Accounts' })).toBeVisible();
  await expect(tab(page, 'Active')).toHaveAttribute('aria-current', 'page');

  // Search narrows the active list; the deactivated account is not on it.
  await search(page).fill(`Tabcheck`);
  await expect(results(page)).toContainText(active.name);
  await expect(results(page)).not.toContainText(gone.name);

  // Filter chips: a district filter shows a chip that can be removed.
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByLabel('District').selectOption('Ratnapura');
  await page.getByRole('button', { name: /Apply Filters/ }).click();
  await expect(page.getByText('District: Ratnapura')).toBeVisible();
  await expect(results(page)).toContainText(active.name);
  await page.getByRole('button', { name: 'Remove district filter' }).click();
  await expect(page.getByText('District: Ratnapura')).toHaveCount(0);

  // No match: a clear empty state with a reset.
  await search(page).fill(`Tabcheck nobody ${stamp}`);
  await expect(page.getByText('No active accounts match your search')).toBeVisible();
  await page.getByRole('button', { name: 'Reset All Filters' }).click();
  await expect(search(page)).toHaveValue('');

  // Deactivated tab lists the deactivated account only.
  await tab(page, 'Deactivated').click();
  await expect(page).toHaveURL(/status=inactive/);
  await expect(page.getByRole('heading', { name: 'Deactivated Accounts' })).toBeVisible();
  await search(page).fill(`Tabcheck`);
  const row = results(page).getByRole('listitem').filter({ hasText: gone.name });
  await expect(row).toContainText('Deactivated');
  await expect(results(page)).not.toContainText(active.name);

  // Activate keeps the user on the Deactivated tab; the account moves to Active.
  await row.getByRole('button', { name: 'Activate' }).click();
  await page.getByTestId('app-dialog-confirm').click();
  await expect(page.getByText('No deactivated accounts match your search')).toBeVisible();
  await expect(page).toHaveURL(/status=inactive/);

  // Back on Active: Open goes to the record.
  await tab(page, 'Active').click();
  await search(page).fill(gone.name);
  await results(page).getByRole('listitem').filter({ hasText: gone.name }).getByRole('link', { name: 'Open' }).click();
  await expect(page).toHaveURL(new RegExp(`/participants/${gone.participantId}$`));
  await expect(page.getByRole('heading', { name: gone.name })).toBeVisible();
  expectNoConsoleErrors(errors);
});
