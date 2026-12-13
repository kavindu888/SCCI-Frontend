import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, setFee } from './helpers.js';

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

test('P5-2: Record payment takes its amount from the Fees screen', async ({ page }) => {
  await setFee(api, 'Corporate', 10000, 4000);
  const errors = await openAs(page, token);
  const { appId, participantId } = await draftApplication(api, { category: 'Corporate' });
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'Fee e2e' });
  for (const stage of ['Eligibility', 'Committee', 'Board']) {
    await api.post(`/membership-applications/${appId}/decision`, { stage, decision: 'Approved', meetingNo: 'M-1', overrideReason: 'Fee e2e' });
  }

  await page.goto(`/participants/${participantId}`);
  await page.getByRole('tab', { name: /Billing/ }).click();
  await page.getByRole('button', { name: /Record payment/ }).click();
  await expect(page.locator('input[type="number"][min="1"]').first()).toHaveValue(/^(10000|4000)$/);
  await expect(page.getByTestId('fee-not-set')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
