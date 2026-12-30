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

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const file = { name: 'scan.png', mimeType: 'image/png', buffer: PNG };

for (const skipped of [false, true]) {
  test(`${skipped ? 'a skipped' : 'the open'} Eligibility: a missing document is added from the list and the decision comes back`, async ({ page }) => {
    const p = await api.post('/participants/individuals', { displayName: `Return Person ${Date.now()}`, nic: randomNic(), mobile: '0771234567' });
    const app = await api.post('/membership-applications', { participantId: p.id, categoryApplied: 'IndividualNormal' });
    await api.post(`/membership-applications/${app.id}/submit`, {});
    if (skipped) await api.post(`/membership-applications/${app.id}/skip`, { to: 'Committee', reason: 'Urgent' });

    const errors = await openAs(page, token);
    await page.goto(`/applications/${app.id}?step=3`);
    if (skipped) await page.getByTestId('revise-Eligibility').click();
    const form = page.getByTestId(skipped ? 'revise-dialog' : 'eligibility-decision');
    await form.getByTestId('fix-identity').click();

    await expect(page.getByTestId('return-to-decision')).toContainText('Profile photo');
    await page.getByLabel('Upload NIC copy', { exact: true }).setInputFiles(file);
    await expect(page.getByTestId('return-to-decision')).not.toContainText('NIC copy');
    await page.getByLabel('Upload photo').setInputFiles(file);

    await expect(page).toHaveURL(new RegExp(`/applications/${app.id}\\?step=3`));
    await expect(form).toBeVisible();
    await expect(form.getByTestId('fix-identity')).toHaveCount(0);
    await expect(form).not.toContainText('mandatory documents are missing');
    expectNoConsoleErrors(errors);
  });
}

test('a role someone would like to hold is ticked at registration and listed on the Chamber Roles page', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `Interest Person ${Date.now()}`;
  await page.goto('/intake/new');
  const interest = page.getByTestId('role-interest');
  await expect(interest).toBeVisible();
  await expect(page.getByText('Common Chamber Roles:')).toHaveCount(0);
  const p = await api.post('/participants/individuals', { displayName: name, nic: randomNic(), mobile: '0771234567', profileDetails: { interestedRoles: ['Committee Member'] } });
  await page.goto('/chamber-roles');
  await page.getByTestId('roles-view-interested').click();
  const row = page.getByTestId('roles-interested').getByTestId('interested-row').filter({ hasText: name });
  await expect(row).toContainText('Committee Member');
  await row.getByRole('link', { name, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/participants/${p.id}`));
  expectNoConsoleErrors(errors);
});
