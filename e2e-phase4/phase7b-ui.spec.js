import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Phase 7b (visual rebuild, part 2): content and console errors, light and dark. Screenshots only on failure.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const sidebarLink = (page, name) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: new RegExp(`^${name} Accounts`) });

test('P7b-1: Applications: header from the sidebar, quick registration, toolbar, rows with type line and codes', async ({
  page,
}) => {
  const draft = await draftApplication(api, { name: `P7b Row ${Date.now().toString().slice(-6)}` });
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => localStorage.setItem('scci_theme', t), theme);
    await page.goto('/participants');
    await expect(page.getByRole('heading', { name: 'Active Accounts' })).toBeVisible();
    for (const b of ['Register General Member', 'Register Corporate', 'Register Association']) {
      await expect(page.getByRole('button', { name: b, exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder(/Search by Name, NIC/)).toBeVisible();
    await expect(page.getByLabel('Membership standing')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Print/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Export Excel/ })).toBeVisible();

    await page.getByPlaceholder(/Search by Name, NIC/).fill(draft.name);
    const row = page.getByTestId('participant-results-list').getByRole('listitem').filter({ hasText: draft.name });
    await expect(row).toHaveAttribute('data-type', 'Organisation');
    expect(await row.evaluate((el) => el.style.boxShadow)).toContain('inset');
    await expect(row).toContainText(/SCCI-A-/);
    await expect(row.getByRole('link', { name: 'Open' })).toBeVisible();

    // Filters panel opens (glass drawer) and closes.
    await page.getByRole('button', { name: /^Filters/ }).click();
    await expect(page.getByText('Directory Filters')).toBeVisible();
    await expect(page.getByLabel('District')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto('/participants');

    // Deactivated view: header switches from the sidebar; no quick registration there.
    await sidebarLink(page, 'Deactivated').click();
    await expect(page.getByRole('heading', { name: 'Deactivated Accounts' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Register General Member', exact: true })).toHaveCount(0);
  }
  expectNoConsoleErrors(errors);
});
