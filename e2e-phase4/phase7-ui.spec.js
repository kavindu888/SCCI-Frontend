import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Phase 7a (visual rebuild): content and console errors only, in light and dark. No screenshots unless a test fails.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

test('P7a-1: theme tokens, fonts, glass panels; the theme choice persists after a reload', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveClass(/dark/);
  await expect(page.locator('body')).toHaveClass(/shell-canvas/);

  const fonts = await page.evaluate(() => ({
    body: getComputedStyle(document.body).fontFamily,
    h1: getComputedStyle(document.querySelector('h1')).fontFamily,
    blue: getComputedStyle(document.documentElement).getPropertyValue('--brand-blue').trim(),
    bg: getComputedStyle(document.documentElement).getPropertyValue('--app-bg').trim(),
  }));
  expect(fonts.body).toContain('Inter');
  expect(fonts.h1).toContain('Plus Jakarta Sans');
  expect(fonts.blue.toUpperCase()).toBe('#1B3E9C');
  expect(fonts.bg.toUpperCase()).toBe('#0F121B');

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(html).toHaveClass(/light/);
  await page.reload();
  await expect(html).toHaveClass(/light/);
  await expect(html).not.toHaveClass(/(^|\s)dark(\s|$)/);
  expect(await page.evaluate(() => localStorage.getItem('scci_theme'))).toBe('light');

  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  expectNoConsoleErrors(errors);
});
