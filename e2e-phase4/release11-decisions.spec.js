import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, randomNic } from './helpers.js';

// Release 1.1: the full checklist in New Intake / member details, and changing a decision after the member exists.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

test('a skipped stage is decided later, the member stays, and the warnings show on the member and the dashboard', async ({ page }) => {
  const name = `Revise Person ${Date.now()}`;
  const p = await api.post('/participants/individuals', { displayName: name, nic: randomNic(), mobile: '0771234567' });
  const app = await api.post('/membership-applications', { participantId: p.id, categoryApplied: 'IndividualNormal' });
  await api.post(`/membership-applications/${app.id}/submit`, {});
  await api.post(`/membership-applications/${app.id}/skip`, { to: 'Board', reason: 'Urgent' });
  await api.post(`/membership-applications/${app.id}/decision`, { stage: 'Board', decision: 'Approved', overrideReason: 'e2e' });

  const errors = await openAs(page, token);
  await page.goto(`/applications/${app.id}?step=3`);
  await page.getByTestId('revise-Committee').click();
  const dialog = page.getByTestId('revise-dialog');
  await dialog.getByRole('radio', { name: 'Not approved' }).click();
  await expect(dialog.getByTestId('revise-save')).toBeDisabled();
  await dialog.locator('#revise-reason').fill('Checked again at the meeting');
  await dialog.getByTestId('revise-save').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('decision-warning')).toContainText('Committee');
  await expect(page.getByTestId('activity-log')).toContainText('Changed later: Checked again at the meeting');

  // The Board approval is taken back only with "given by mistake".
  await page.getByTestId('revise-Board').click();
  await dialog.locator('#revise-reason').fill('Wrong file');
  await expect(dialog.getByTestId('revise-save')).toBeDisabled();
  await dialog.getByTestId('revise-mistake').check();
  await expect(dialog.getByTestId('revise-save')).toBeEnabled();
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  await page.goto(`/participants/${p.id}?tab=documents`);
  await expect(page.getByTestId('documents-tab-alert')).toBeVisible();
  const inTab = page.getByTestId('documents-missing');
  await expect(inTab.getByTestId('documents-checklist-identity')).toHaveAttribute('data-ok', 'false');
  await expect(inTab.getByTestId('documents-checklist-nominee')).toBeVisible();
  await expect(inTab.getByTestId('documents-checklist-decision')).toBeVisible();

  await page.goto('/?tab=alerts');
  await expect(page.getByTestId('alert-missing-documents')).toBeVisible();
  await expect(page.getByTestId('alert-decision-review')).toBeVisible();
  expectNoConsoleErrors(errors);
});
