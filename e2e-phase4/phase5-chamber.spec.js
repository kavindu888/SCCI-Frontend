import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Phase 5 item 6: chamber name / address / signatories come from the settings. A name change appears on the data
// sheet PDF, the dashboard header and the login page; an empty name shows a "not configured" warning to admins.

let token;
let api;
let original;
let originalSignatories;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  original = (await api.get('/settings/Chamber')).value;
  originalSignatories = (await api.get('/settings/Signatories')).value;
});

test.afterAll(async () => {
  if (original) await api.put('/settings/Chamber', { value: original, reason: 'Chamber e2e: restore' });
  if (originalSignatories) await api.put('/settings/Signatories', { value: originalSignatories, reason: 'Chamber e2e: restore' });
});

const rnd = () => Math.random().toString(36).slice(2, 7).toUpperCase();

test('P5-6: a chamber name change appears on the data sheet PDF, the dashboard and the login page', async ({ page, browser }) => {
  const name = `E2E Test Chamber ${rnd()}`;
  await api.put('/settings/Chamber', {
    value: { ...original, name, headOffice: '1 Test Road, Test Town', loginText: 'Members portal (e2e)' },
    reason: 'Chamber e2e',
  });
  const sig = structuredClone(originalSignatories);
  sig.signatories[0] = { ...sig.signatories[0], name: 'A. Tester', title: 'President' };
  await api.put('/settings/Signatories', { value: sig, reason: 'Chamber e2e' });

  const { participantId } = await draftApplication(api, { category: 'Corporate' });
  const errors = await openAs(page, token);
  await page.goto('/');
  await expect(page.getByText(name).first()).toBeVisible();
  await expect(page.getByTestId('chamber-not-configured')).toHaveCount(0);

  await page.goto(`/participants/${participantId}`);
  await page.getByRole('button', { name: 'Download Data Sheet (PDF)' }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download Full Dossier/ }).click();
  const download = await downloadPromise;
  const pdf = fs.readFileSync(await download.path()).toString('latin1');
  expect(pdf).toContain(name.toUpperCase());
  expect(pdf).not.toContain('SABARAGAMUWA');
  expectNoConsoleErrors(errors);

  // The login page reads the name and login text without signing in.
  const anon = await browser.newPage();
  await anon.goto('/login');
  await expect(anon.getByTestId('login-chamber-name')).toHaveText(name);
  await expect(anon.getByTestId('login-text')).toHaveText('Members portal (e2e)');
  await anon.close();
});

test('P5-6: an empty chamber name shows "not configured" to admins instead of a hard-coded name', async ({ page }) => {
  await api.put('/settings/Chamber', { value: { ...original, name: '', headOffice: '' }, reason: 'Chamber e2e: empty' });
  const errors = await openAs(page, token);
  await page.goto('/');
  await expect(page.getByTestId('chamber-not-configured')).toContainText('chamber name');
  await expect(page.getByText('Chamber name not configured').first()).toBeVisible();
  await expect(page.getByText(/Sabaragamuwa Chamber/)).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
