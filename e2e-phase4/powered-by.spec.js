import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, login, openAs } from './helpers';

test('the vendor logo is on the login page (the old text line is gone) and the text line is in the app footer', async ({ page, playwright }) => {
  await page.goto('/login');
  await expect(page.getByTestId('powered-by')).toHaveCount(0);
  await expect(page.getByTestId('ceybase-logo').filter({ visible: true }).first()).toBeVisible();
  const errors = await openAs(page, await login(await playwright.request.newContext()));
  await page.goto('/participants');
  await expect(page.locator('footer').getByTestId('powered-by')).toHaveText('Powered by Ceybase IT (Pvt) Ltd');
  expectNoConsoleErrors(errors);
});
