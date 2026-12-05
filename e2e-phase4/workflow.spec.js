import { test, expect } from '@playwright/test';
import { YEAR, apiClient, draftApplication, expectNoConsoleErrors, login, openAs, setFee } from './helpers.js';

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const progress = (page) => page.getByRole('list', { name: 'Application progress' });

test('P4-7: the dashboard shows "Role: Admin"', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/');
  const line = page.getByText(/Role:/).first();
  await expect(line).toContainText('Role: Admin');
  await expect(line).not.toContainText('AdminAdmin');
  expectNoConsoleErrors(errors);
});

test('P4-2/P4-4: submit, Committee asks for information, resubmit, Committee and Board approve, member and bill', async ({ page }) => {
  await setFee(api, 'Corporate', 10000, 4000);
  const { appId } = await draftApplication(api, { category: 'Corporate' });
  const errors = await openAs(page, token);
  await page.goto(`/applications/${appId}`);

  await progress(page).getByRole('button', { name: /Eligibility & submit/ }).click();
  await expect(page.getByTestId('eligibility-checks')).toContainText('All eligibility rules are met.');
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByTestId('status-timeline')).toBeVisible();
  await expect(page.getByText('Current status:').locator('..')).toContainText('Under review');

  // "Pending further information" needs a reason.
  const committee = page.getByTestId('committee-decision');
  await committee.getByRole('radio', { name: 'Pending further information' }).click();
  const record = committee.getByRole('button', { name: 'Record Committee decision' });
  await expect(record).toBeDisabled();
  await committee.getByLabel('Reason (required)').fill('Bank statement older than six months');
  await committee.getByLabel('Meeting reference').fill('MDC 12/2026');
  await record.click();
  const timeline = page.getByTestId('status-timeline');
  await expect(timeline).toContainText('Pending further information');
  await expect(timeline).toContainText('Reason: Bank statement older than six months');

  // Resubmit from the eligibility step.
  await progress(page).getByRole('button', { name: /Eligibility & submit/ }).click();
  await page.getByRole('button', { name: 'Resubmit for review' }).click();
  await expect(page.getByText('Current status:').locator('..')).toContainText('Under review');

  // Committee approves, then the Board.
  await page.getByTestId('committee-decision').getByRole('button', { name: 'Record Committee decision' }).click();
  await expect(page.getByText('Current status:').locator('..')).toContainText('Committee approved');
  await page.getByTestId('board-decision').getByLabel('Meeting reference').fill('BOD 01/2027');
  await page.getByTestId('board-decision').getByRole('button', { name: 'Record Board decision' }).click();

  const summary = page.getByTestId('approved-summary').first();
  await expect(summary).toContainText(new RegExp(`Member SCCI-M-${YEAR}-\\d{4} created`));
  // The configured fee (10,000 + 4,000 unless this year was already billed, e.g. by seed-demo: BR-008).
  const fees = await api.get('/admin/settings/fees');
  const fee = (fees.schedules ?? fees.feeSchedules ?? fees).find((s) => s.category === 'Corporate' && s.year === YEAR);
  const bill = (Number(fee.entranceFee) + Number(fee.annualFee)).toLocaleString('en-US', { minimumFractionDigits: 2 });
  await expect(summary).toContainText(`First bill: LKR ${bill}`);
  await expect(page.getByText('Fee not configured')).toHaveCount(0);

  // Audit log: every change with user and time.
  const log = page.getByTestId('activity-log');
  await expect(log).toContainText('Submitted for review');
  await expect(log).toContainText('Committee: pending further information');
  await expect(log).toContainText('Resubmitted for review');
  await expect(log).toContainText('Committee: approved');
  await expect(log).toContainText('Board: approved');
  await expect(log).toContainText('Member created and billed');
  await expect(log.getByText(/^By .*admin/).first()).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('P4-3: failing rules block submit; an admin override needs a reason and is logged', async ({ page }) => {
  const { appId } = await draftApplication(api, { complete: false });
  const errors = await openAs(page, token);
  await page.goto(`/applications/${appId}`);
  await progress(page).getByRole('button', { name: /Eligibility & submit/ }).click();

  const checks = page.getByTestId('eligibility-checks');
  await expect(checks).toContainText('4 of 4 eligibility rules not met.');
  for (const t of ['Proposer', 'Three reasons for joining', 'One year in Sabaragamuwa', 'Required documents']) {
    await expect(checks).toContainText(t);
  }
  const submit = page.getByRole('button', { name: 'Submit for review with override' });
  await expect(submit).toBeDisabled();
  await page.getByLabel(/Administrator override reason/).fill('Re-joining member; documents verified on paper');
  await submit.click();

  await expect(page.getByText('Current status:').locator('..')).toContainText('Under review');
  const log = page.getByTestId('activity-log');
  await expect(log).toContainText('Eligibility override');
  await expect(log).toContainText('Reason: Re-joining member; documents verified on paper');
  await expect(log).toContainText('BR-025');
  expectNoConsoleErrors(errors);
});

test('P4-2: Not approved needs a reason and shows it on the timeline', async ({ page }) => {
  const { appId } = await draftApplication(api);
  await api.post(`/membership-applications/${appId}/submit`, {});
  const errors = await openAs(page, token);
  await page.goto(`/applications/${appId}`);

  const committee = page.getByTestId('committee-decision');
  await committee.getByRole('radio', { name: 'Not approved' }).click();
  await expect(committee.getByRole('button', { name: 'Record Committee decision' })).toBeDisabled();
  await committee.getByLabel('Reason (required)').fill('Business is not based in the province');
  await committee.getByRole('button', { name: 'Record Committee decision' }).click();

  const timeline = page.getByTestId('status-timeline');
  await expect(timeline).toContainText('Not approved');
  await expect(timeline).toContainText('Reason: Business is not based in the province');
  await expect(page.getByTestId('board-decision')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('P4-4: no fee configured bills 0 and warns without blocking', async ({ page }) => {
  const { appId } = await draftApplication(api, { category: 'ApprovedAssociation' });
  const billed = await api.get('/admin/settings/fees/billed');
  test.skip(billed.some((b) => b.category === 'ApprovedAssociation' && b.year === YEAR), 'ApprovedAssociation fee already billed in this database');
  const fees = await api.get('/admin/settings/fees');
  if ((fees.schedules ?? fees.feeSchedules ?? []).some((s) => s.category === 'ApprovedAssociation' && s.year === YEAR)) {
    await api.del(`/admin/settings/fees/schedule/ApprovedAssociation/${YEAR}`);
  }
  await api.post(`/membership-applications/${appId}/submit`, {});
  await api.post(`/membership-applications/${appId}/decision`, { stage: 'Committee', decision: 'Approved' });

  const errors = await openAs(page, token);
  await page.goto(`/applications/${appId}`);
  await page.getByTestId('board-decision').getByRole('button', { name: 'Record Board decision' }).click();
  const alert = page.getByRole('alert').filter({ hasText: 'Fee not configured' });
  await expect(alert).toBeVisible();
  await expect(alert).toContainText('the bill is 0');
  await expect(page.getByTestId('approved-summary').first()).toContainText('First bill: LKR 0.00');
  expectNoConsoleErrors(errors);
});
