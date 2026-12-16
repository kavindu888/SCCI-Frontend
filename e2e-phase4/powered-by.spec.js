import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, login, openAs } from './helpers';

test('the vendor line is on the login page and in the app footer', async ({ page, playwright }) => {
  await page.goto('/login');
  await expect(page.getByTestId('powered-by')).toHaveText('Powered by Ceybase IT (Pvt) Ltd');
  const errors = await openAs(page, await login(await playwright.request.newContext()));
  await page.goto('/participants');
  await expect(page.locator('footer').getByTestId('powered-by')).toHaveText('Powered by Ceybase IT (Pvt) Ltd');
  expectNoConsoleErrors(errors);
});
