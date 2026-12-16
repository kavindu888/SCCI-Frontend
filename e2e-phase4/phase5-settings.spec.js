import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Phase 5 items 1 and 7: settings sections in Admin Settings: inline validation, preview impact (dry run), save,
// last changed by/at, change history. The values are put back at the end.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

async function openPolicies(page) {
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Policies & DB Maintenance/ }).click();
}

test('P5-1/7: Youth Club settings: inline error, preview, save with reason, last changed and history', async ({ page }) => {
  const original = (await api.get('/settings/YouthClub')).value;
  const errors = await openAs(page, token);
  try {
    await openPolicies(page);
    const panel = page.getByTestId('settings-panel-YouthClub');
    await expect(panel.getByLabel('Maximum age')).toHaveValue(String(original.maxAge));
    await expect(panel.getByTestId('settings-last-changed-YouthClub')).toContainText('Last changed by');

    // Inline, per-field validation from the API; nothing is saved.
    await panel.getByLabel('Maximum age').fill('12');
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(panel.locator('[data-field-error="maxAge"]')).toBeVisible();
    expect((await api.get('/settings/YouthClub')).value.maxAge).toBe(original.maxAge);

    // Preview impact is a dry run with the changed field.
    await panel.getByLabel('Maximum age').fill(String(original.maxAge - 1));
    await panel.getByRole('button', { name: 'Preview impact' }).click();
    const preview = panel.getByTestId('settings-preview-YouthClub');
    await expect(preview).toContainText('Preview: nothing is saved yet.');
    await expect(preview).toContainText(`Maximum age: ${original.maxAge} → ${original.maxAge - 1}`);
    await expect(preview.getByTestId('preview-count-activeYouthMembers')).toBeVisible();
    expect((await api.get('/settings/YouthClub')).value.maxAge).toBe(original.maxAge);

    // Save with a reason: one toast, last changed shows the admin, history lists the change and the reason.
    await panel.getByLabel(/Reason for the change/).fill('E2E check');
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Youth Club saved.' })).toHaveCount(1);
    await expect(panel.getByTestId('settings-last-changed-YouthClub')).toContainText('admin');
    expect((await api.get('/settings/YouthClub')).value.maxAge).toBe(original.maxAge - 1);
    await panel.getByRole('button', { name: 'Change history' }).click();
    const history = panel.getByTestId('settings-history-YouthClub');
    await expect(history.getByRole('listitem').first()).toContainText('Reason: E2E check');
    await expect(history.getByRole('listitem').first()).toContainText(`Maximum age: ${original.maxAge} → ${original.maxAge - 1}`);
  } finally {
    const current = await api.get('/settings/YouthClub');
    await api.put('/settings/YouthClub', { value: original, reason: 'E2E: restore', version: current.version });
  }
  expectNoConsoleErrors(errors);
});

test('P5-1/6: chamber details and signatories warn until configured', async ({ page }) => {
  const errors = await openAs(page, token);
  const chamber = await api.get('/settings/Chamber');
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Chamber Institutional Info/ }).click();
  const panel = page.getByTestId('settings-panel-Chamber');
  if (chamber.value.name) {
    await expect(panel.getByTestId('settings-warning-Chamber')).toHaveCount(0);
  } else {
    await expect(panel.getByTestId('settings-warning-Chamber')).toContainText('not configured');
  }
  await page.getByRole('button', { name: /Signatures & Chamber Seal/ }).click();
  await expect(page.getByTestId('settings-panel-Signatories').getByLabel('Name (signatory 1)')).toBeVisible();
  expectNoConsoleErrors(errors);
});
