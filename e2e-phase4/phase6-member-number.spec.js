import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, randomNic, YEAR, showAwaitingRow, screen } from './helpers.js';

// P6: the member number rule. The application has only its request number (SCCI-A-YYYY-NNNN) while Draft, Under
// review, Pending further information and Committee approved; the member number SCCI-M-YYYY-NNNN appears on the
// Dashboard and Applications only after Board approval. Not approved never shows one.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const REQUEST_NO = /^SCCI-A-\d{4}-\d{4}$/;
const MEMBER_NO = new RegExp(`^SCCI-M-${YEAR}-\\d{4}$`);

const decide = (id, stage, decision, reason) =>
  api.post(`/membership-applications/${id}/decision`, { stage, decision, reason, meetingNo: 'P6' });

/** The number badge in the application page header. */
async function applicationPageNumber(page, appId) {
  await page.goto(`/applications/${appId}`);
  const badge = page.getByTestId('application-number').first();
  await expect(badge).toBeVisible();
  return badge;
}

/** The number badge of the application on the participant's Applications tab. */
async function participantTabNumber(page, participantId) {
  await page.goto(`/participants/${participantId}`);
  await page.getByRole('tab', { name: 'Applications' }).click();
  const badge = page.getByRole('tabpanel').getByTestId('application-number').first();
  await expect(badge).toBeVisible();
  return badge;
}

/** The application's row on the Dashboard's "awaiting decision" list (null when it is not listed). */
function dashboardRow(page, name) {
  return page.getByTestId('recent-applications').getByRole('row').filter({ hasText: name });
}

async function expectRequestNumber(badge, requestNo) {
  await expect(badge).toHaveAttribute('data-number-type', 'request');
  await expect(badge.getByTestId('application-number-value')).toHaveText(requestNo);
  await expect(badge).not.toContainText('SCCI-M-');
}

test('P6: request number at every stage before the Board; member number appears only after Board approval', async ({ page }) => {
  const stamp = Date.now().toString().slice(-6);
  const { appId, participantId, name } = await draftApplication(api, { name: `Numbering Co ${stamp}` });
  const requestNo = (await api.get(`/membership-applications/${appId}`)).requestNo;
  expect(requestNo).toMatch(REQUEST_NO);
  const errors = await openAs(page, token);

  // Draft.
  await expectRequestNumber(await applicationPageNumber(page, appId), requestNo);
  await expect(page.getByRole('link', { name: /View Membership Record/ })).toHaveCount(0);
  await expectRequestNumber(await participantTabNumber(page, participantId), requestNo);

  // Under review, Pending further information and Committee approved: request number on the Dashboard too.
  const stages = [
    ['EligibilityReview', () => api.post(`/membership-applications/${appId}/submit`, {})],
    ['UnderReview', () => screen(api, appId)],
    ['NeedsMoreInformation', () => decide(appId, 'Committee', 'NeedsMoreInformation', 'Send the latest BR copy')],
    ['CommitteeApproved', async () => {
      await api.post(`/membership-applications/${appId}/submit`, {});
      await decide(appId, 'Committee', 'Approved');
    }],
  ];
  for (const [status, step] of stages) {
    await step();
    expect((await api.get(`/membership-applications/${appId}`)).status).toBe(status);

    await expectRequestNumber(await applicationPageNumber(page, appId), requestNo);
    await expect(page.getByRole('link', { name: /View Membership Record/ })).toHaveCount(0);
    await expectRequestNumber(await participantTabNumber(page, participantId), requestNo);

    await page.goto('/');
    await showAwaitingRow(page, name);
    const row = dashboardRow(page, name);
    await expect(row, `${status}: listed on the Dashboard`).toHaveCount(1);
    await expectRequestNumber(row.getByTestId('application-number'), requestNo);
  }

  // Board approval generates the member number.
  const board = await decide(appId, 'Board', 'Approved');
  expect(board.membershipNo).toMatch(MEMBER_NO);

  const badge = await applicationPageNumber(page, appId);
  await expect(badge).toHaveAttribute('data-number-type', 'member');
  await expect(badge.getByTestId('application-number-value')).toHaveText(board.membershipNo);
  await expect(page.getByRole('link', { name: /View Membership Record/ })).toBeVisible();

  const tabBadge = await participantTabNumber(page, participantId);
  await expect(tabBadge).toHaveAttribute('data-number-type', 'member');
  await expect(tabBadge.getByTestId('application-number-value')).toHaveText(board.membershipNo);

  // Decided, so it leaves the Dashboard's awaiting list.
  await page.goto('/');
  await expect(page.getByTestId('recent-applications')).toBeVisible();
  await showAwaitingRow(page, name);
  await expect(dashboardRow(page, name)).toHaveCount(0);

  // The number never changes.
  expect((await api.get(`/membership-applications/${appId}`)).resultingMembershipNo).toBe(board.membershipNo);
  expectNoConsoleErrors(errors);
});

for (const stage of ['Eligibility', 'Committee', 'Board']) {
  test(`P6: Not approved by the ${stage} never shows a member number`, async ({ page }) => {
    const stamp = Date.now().toString().slice(-6);
    const { appId, participantId } = await draftApplication(api, { name: `Declined ${stage} ${stamp}` });
    await api.post(`/membership-applications/${appId}/submit`, {});
    if (stage !== 'Eligibility') await screen(api, appId);
    if (stage === 'Board') await decide(appId, 'Committee', 'Approved');
    const r = await decide(appId, stage, 'NotApproved', 'Outside the province');
    expect(r.membershipNo ?? null).toBeNull();
    const { requestNo } = await api.get(`/membership-applications/${appId}`);
    const errors = await openAs(page, token);

    await expectRequestNumber(await applicationPageNumber(page, appId), requestNo);
    await expect(page.getByRole('link', { name: /View Membership Record/ })).toHaveCount(0);
    await expectRequestNumber(await participantTabNumber(page, participantId), requestNo);
    expectNoConsoleErrors(errors);
  });
}

test('P6: a club affiliate applying shows its request number, not its club billing reference', async ({ page }) => {
  const stamp = Date.now().toString().slice(-6);
  const aff = await api.post('/participants/club-affiliate', {
    displayName: `Club Applicant ${stamp}`, wingType: 'WomensWing', gender: 'Female', nic: randomNic(), mobile: '0771234567',
  });
  const errors = await openAs(page, token);

  // "Apply for Chamber Membership" starts an application; no member and no member number.
  await page.goto(`/participants/${aff.participantId}`);
  await page.getByRole('button', { name: 'Apply for Chamber Membership' }).first().click();
  await page.locator('input[name="businessName"]').fill(`Her Shop ${stamp}`);
  await page.getByRole('button', { name: 'Start membership application' }).click();
  await expect(page).toHaveURL(/\/applications\/[0-9a-f-]{36}$/);

  const appId = page.url().split('/').pop();
  const app = await api.get(`/membership-applications/${appId}`);
  expect(app.status).toBe('Draft');
  expect(app.resultingMembershipNo ?? null).toBeNull();
  await expectRequestNumber(await applicationPageNumber(page, appId), app.requestNo);
  await expect(page.getByTestId('application-number')).not.toContainText('SCCI-AFF');
  await expect(page.getByRole('link', { name: /View Membership Record/ })).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
