import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs } from './helpers.js';

// QA part 1: settings that had no visible effect. Each test changes the setting through the API and checks the screen.

let token;
let api;
const saved = {};

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  for (const s of ['Chamber', 'Alerts']) saved[s] = (await api.get(`/settings/${s}`)).value;
});

test.afterAll(async () => {
  for (const [s, v] of Object.entries(saved)) await api.put(`/settings/${s}`, { value: v, reason: 'QA1 e2e: restore' });
});

test('QA1: the chamber name above every page title follows the Chamber settings', async ({ page }) => {
  const name = `QA1 Chamber ${Math.random().toString(36).slice(2, 6)}`;
  await api.put('/settings/Chamber', { value: { ...saved.Chamber, name, shortName: '' }, reason: 'QA1 e2e' });
  const errors = await openAs(page, token);
  await page.goto('/participants');
  await expect(page.getByTestId('page-header-chamber').first()).toHaveText(name);
  await api.put('/settings/Chamber', { value: { ...saved.Chamber, name, shortName: 'QA1 Short' }, reason: 'QA1 e2e short' });
  await page.goto('/participants');
  await expect(page.getByTestId('page-header-chamber').first()).toHaveText('QA1 Short');
  await expect(page.getByText('Sabaragamuwa Chamber of Commerce & Industry')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('QA1: "Forgot password?" on the login page names the chamber contact email from the settings', async ({ browser }) => {
  await api.put('/settings/Chamber', { value: { ...saved.Chamber, email: 'qa1-contact@example.lk' }, reason: 'QA1 e2e email' });
  const anon = await browser.newPage();
  await anon.goto('/login');
  await anon.getByText('Forgot password?').click();
  await expect(anon.getByText(/qa1-contact@example\.lk/)).toBeVisible();
  await expect(anon.getByText(/admin@saborachamber\.lk/)).toHaveCount(0);
  await anon.close();
});

test('QA1: switching the dashboard alerts off in Admin Settings hides them on the Alerts tab', async ({ page }) => {
  const errors = await openAs(page, token);
  const openAlerts = async () => {
    await page.goto('/');
    await page.getByTestId('dashboard-tab-alerts').click();
    await expect(page.getByTestId('alerts-tab')).toBeVisible();
  };

  await api.put('/settings/Alerts', { value: { ...saved.Alerts, showExpiryAlerts: true, showArrearsAlerts: true, showYouthAgeOutAlerts: true }, reason: 'QA1 e2e on' });
  await openAlerts();
  for (const id of ['alert-renewal-horizon', 'alert-urgent', 'alert-pending-deactivation', 'alert-age-out', 'validity-register', 'age-out-register'])
    await expect(page.getByTestId(id)).toBeVisible();

  await api.put('/settings/Alerts', { value: { ...saved.Alerts, showExpiryAlerts: true, showArrearsAlerts: false, showYouthAgeOutAlerts: false }, reason: 'QA1 e2e arrears+youth off' });
  await openAlerts();
  await expect(page.getByTestId('alert-urgent')).toHaveCount(0);
  await expect(page.getByTestId('alert-pending-deactivation')).toHaveCount(0);
  await expect(page.getByTestId('alert-age-out')).toHaveCount(0);
  await expect(page.getByTestId('age-out-register')).toHaveCount(0);
  await expect(page.getByTestId('alert-renewal-horizon')).toBeVisible();

  await api.put('/settings/Alerts', { value: { ...saved.Alerts, showExpiryAlerts: false, showArrearsAlerts: true, showYouthAgeOutAlerts: true }, reason: 'QA1 e2e expiry off' });
  await openAlerts();
  await expect(page.getByTestId('alert-renewal-horizon')).toHaveCount(0);
  await expect(page.getByTestId('validity-register')).toHaveCount(0);
  await expect(page.getByTestId('alert-urgent')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('QA1: "flag applications waiting longer than N days" marks the waiting rows on the dashboard', async ({ page }) => {
  const errors = await openAs(page, token);
  const waiting = (await api.get('/dashboard/awaiting-decision')).rows.filter((r) => r.daysWaiting >= 2);
  test.skip(waiting.length === 0, 'needs an application waiting 2+ days (run with E2E_SEED=full)');

  await api.put('/settings/Alerts', { value: { ...saved.Alerts, staleApplicationDays: 1 }, reason: 'QA1 e2e stale 1' });
  await page.goto('/');
  await expect(page.getByTestId('stale-flag').first()).toBeVisible();
  // The table shows 5 rows at a time, longest waiting first, so the waiting ones fill the first page(s).
  await expect(page.getByTestId('stale-flag')).toHaveCount(Math.min(5, waiting.length));
  await page.getByTestId('recent-applications').getByLabel('Per page').selectOption('20');
  await expect.poll(() => page.getByTestId('stale-flag').count()).toBeGreaterThanOrEqual(Math.min(20, waiting.length));

  await api.put('/settings/Alerts', { value: { ...saved.Alerts, staleApplicationDays: 365 }, reason: 'QA1 e2e stale 365' });
  await page.goto('/');
  await expect(page.getByTestId('recent-applications')).toBeVisible();
  await expect(page.getByTestId('stale-flag')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
