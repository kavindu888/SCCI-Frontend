import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Phase 5 item 3: lifecycle engine. Every status change is on the Membership tab timeline; re-activating a member
// without a payment is an admin waiver with a reason; delete only from Deactivated, with a reason, leaving a protected
// record (no Delete button on it).

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

async function approvedMember() {
  const { appId, participantId } = await draftApplication(api, { category: 'Corporate' });
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'Lifecycle e2e' });
  for (const stage of ['Eligibility', 'Committee', 'Board']) {
    await api.post(`/membership-applications/${appId}/decision`, { stage, decision: 'Approved', meetingNo: 'M-1', overrideReason: 'Lifecycle e2e' });
  }
  return participantId;
}

test('P5-3: deactivate, waiver with a reason, timeline, delete only when deactivated, protected record', async ({ page }) => {
  const errors = await openAs(page, token);
  const participantId = await approvedMember();
  const p = await api.get(`/participants/${participantId}`);

  await page.goto(`/participants/${participantId}`);
  await expect(page.getByTestId('membership-state')).toHaveText('Active member');
  // Active: Delete is not offered.
  await expect(page.getByRole('button', { name: 'Delete' })).toBeDisabled();

  // Deactivate: one state everywhere, and the timeline shows the step.
  await page.getByRole('button', { name: 'Deactivate' }).click();
  await page.getByTestId('app-dialog-confirm').click();
  await expect(page.getByTestId('membership-state')).toHaveText('Deactivated');
  await expect(page.getByTestId('status-step').first()).toContainText('Active → Deactivated');
  await expect(page.getByTestId('status-step').first()).toContainText('User');

  // Re-activate without a payment: the prompt asks for the waiver reason, which lands in the timeline.
  await page.getByRole('button', { name: 'Activate' }).click();
  const dlg = page.getByTestId('app-dialog');
  await expect(dlg).toContainText('admin waiver');
  // Empty reason is blocked and the dialog stays open; Cancel does nothing; a valid reason is accepted.
  await page.getByTestId('app-dialog-confirm').click();
  await expect(page.getByTestId('app-dialog-error')).toBeVisible();
  await page.getByTestId('app-dialog-cancel').click();
  await expect(dlg).toHaveCount(0);
  await expect(page.getByTestId('membership-state')).toHaveText('Deactivated');
  await page.getByRole('button', { name: 'Activate' }).click();
  await page.getByTestId('app-dialog-reason').fill('Board waived the dues');
  await page.getByTestId('app-dialog-confirm').click();
  await expect(page.getByTestId('membership-state')).toHaveText('Active member');
  await expect(page.getByTestId('status-step').first()).toContainText('Deactivated → Active');
  await expect(page.getByTestId('status-step').first()).toContainText('Admin waiver: Board waived the dues');

  // Deactivate again, then delete with a reason.
  await page.getByRole('button', { name: 'Deactivate' }).click();
  await page.getByTestId('app-dialog-confirm').click();
  await expect(page.getByTestId('membership-state')).toHaveText('Deactivated');
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.locator('textarea').last().fill('Lifecycle e2e: left the district');
  await page.getByRole('button', { name: 'Yes, Permanently Delete' }).click();
  await expect(page).toHaveURL(/\/participants$/);

  // The protected record: on the dashboard, with the last status and no delete action.
  const records = await api.get('/participants/purged-records');
  const record = records.find((r) => r.originalParticipantId === participantId);
  expect(record).toMatchObject({ lastStatus: 'Deactivated', reason: 'Lifecycle e2e: left the district' });
  await page.goto('/');
  const row = page.getByRole('row').filter({ hasText: p.displayName });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Deactivated');
  await expect(row.getByRole('button', { name: /Delete/ })).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
