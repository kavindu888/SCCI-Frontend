import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Phase 5 item 7: Admin Settings (functional only). "Run lifecycle now" shows a preview first; the fee matrix has
// inline API errors, an optional reason, last changed and a change history with old/new values; the removed
// maintenance actions are gone.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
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

