import { test, expect } from '@playwright/test';
import { ADMIN_PASSWORD, apiClient, expectNoConsoleErrors, login, openAs } from './helpers.js';

// The password change screen: the current password is verified first; the new-password fields appear only after that.

test('Security Hub: new password fields stay hidden until the current password is verified', async ({ page, playwright }) => {
  const request = await playwright.request.newContext();
  const token = await login(request);
  apiClient(request, token); // signed in
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Password & Security Hub/ }).click();

  // Locked: no new / confirm fields before the check.
  await expect(page.getByText('New Password *', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Confirm New Password *')).toHaveCount(0);
  await expect(page.getByTestId('verify-current')).toBeDisabled();

  // Wrong password: refused, still locked.
  await page.getByTestId('current-password').fill('not-my-password');
  await page.getByTestId('verify-current').click();
  await expect(page.getByTestId('verify-error')).toBeVisible();
  await expect(page.getByText('New Password *', { exact: true })).toHaveCount(0);

  // Right password: verified, the fields appear and the current one is locked.
  await page.getByTestId('current-password').fill(ADMIN_PASSWORD);
  await page.getByTestId('verify-current').click();
  await expect(page.getByTestId('current-verified')).toBeVisible();
  await expect(page.getByText('New Password *', { exact: true })).toBeVisible();
  await expect(page.getByText('Confirm New Password *')).toBeVisible();
  await expect(page.getByTestId('current-password')).toHaveAttribute('readonly', '');

  // "Change it" goes back to the locked state.
  await page.getByRole('button', { name: 'Change it' }).click();
  await expect(page.getByText('New Password *', { exact: true })).toHaveCount(0);
  // The wrong-password check is a deliberate 400; nothing else may log an error.
  expectNoConsoleErrors(errors.filter((e) => !/status of 400/.test(e)));
});
