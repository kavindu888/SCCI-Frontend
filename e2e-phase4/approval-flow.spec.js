import { test, expect } from '@playwright/test';
import { YEAR, apiClient, draftApplication, expectNoConsoleErrors, login, openAs, randomNic, screen, setDate, showAwaitingRow, attachMandatory } from './helpers.js';

// The approval flow: Eligibility, then Committee, then Board. An approved stage stays approved, a resubmission returns
// to the stage that asked, and the current stage can be decided at any time until the Board approves.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const stamp = () => Date.now().toString().slice(-6);
const currentStatus = (page) => page.getByText('Current status:').locator('..');
const progress = (page) => page.getByRole('list', { name: 'Application progress' });
const MEMBER_NO = new RegExp(`Member SCCI-M-${YEAR}-\\d{4} created`);

const form = (page, stage) => page.getByTestId(`${stage.toLowerCase()}-decision`);

async function decide(page, stage, choice, { reason, meeting } = {}) {
  const f = form(page, stage);
  // The current stage's form is never greyed out, whatever the status.
  for (const radio of await f.getByRole('radio').all()) await expect(radio).toBeEnabled();
  await f.getByRole('radio', { name: choice, exact: true }).click();
  if (reason) await f.getByLabel('Reason (required)').fill(reason);
  if (meeting) await f.getByLabel('Meeting reference').fill(meeting);
  await f.getByRole('button', { name: `Record ${stage} decision` }).click();
}

const askedBadge = (page) => page.getByTestId('asked-badge');
const track = (page, key) => page.getByTestId(`track-${key}`);

/** New Intake as a user does it (an Individual); reasons and proposer are added through the API to meet the rules. */
async function intake(page, name) {
  await page.goto('/intake/new');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await setDate(page.getByLabel(/^Date of birth/), '1984-05-20');
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`flow${stamp()}@example.lk`);
  await page.getByRole('button', { name: 'Register General Member' }).last().click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 4 of 5')).toBeVisible();
  await page.getByRole('combobox', { name: 'Membership category' }).click();
  await page.getByRole('option', { name: 'Individual', exact: true }).click();
  const created = page.waitForResponse((r) => r.url().endsWith('/api/membership-applications') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Create draft application' }).click();
  const { id } = await (await created).json();
  for (const reason of ['Business networking', 'Policy advocacy', 'Training programmes']) {
    await api.post(`/membership-applications/${id}/reasons`, { reason });
  }
  await api.post(`/membership-applications/${id}/proposer`, { proposerMembershipNo: 'SCCI-M-2020-0001', proposerName: 'Proposer One' });
  await page.getByRole('button', { name: /Continue to submit/ }).click();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByTestId('submitted-banner')).toContainText('Submitted, awaiting the Eligibility decision');
  return id;
}

test('intake, submit, pending and resubmit at each of the three stages, Board approval, member created', async ({ page }) => {
  test.setTimeout(180_000);
  const name = `Flow Person ${stamp()}`;
  const errors = await openAs(page, token);
  const appId = await intake(page, name);
  await attachMandatory(api, appId); // Release 1.1: Eligible needs the photo and the NIC copy
  await page.goto(`/applications/${appId}`);

  // Eligibility: pending, resubmit, back to Eligibility, Eligible.
  await expect(currentStatus(page)).toContainText('Eligibility screening');
  await expect(track(page, 'Eligibility')).toHaveAttribute('data-state', 'current');
  await decide(page, 'Eligibility', 'Pending further information', { reason: 'Confirm the address', meeting: 'EL 1' });
  await expect(askedBadge(page)).toHaveText('Pending further information (asked by Eligibility)');
  await expect(form(page, 'Eligibility')).toBeVisible();
  await page.getByRole('button', { name: 'Resubmit for review' }).click();
  await expect(currentStatus(page)).toContainText('Eligibility screening');
  await decide(page, 'Eligibility', 'Eligible', { meeting: 'EL 2' });

  // Committee: pending, resubmit, back to the Committee, approve.
  await expect(currentStatus(page)).toContainText('Under review');
  await expect(track(page, 'Eligibility')).toHaveAttribute('data-state', 'approved');
  await decide(page, 'Committee', 'Pending further information', { reason: 'Latest accounts', meeting: 'MDC 1254' });
  await expect(askedBadge(page)).toHaveText('Pending further information (asked by Committee)');
  await expect(page.getByTestId('eligibility-approved')).toContainText('meeting EL 2');
  await page.getByTestId('stage-Committee').waitFor();
  await page.getByRole('button', { name: 'Resubmit for review' }).click();
  await expect(currentStatus(page)).toContainText('Under review');
  await decide(page, 'Committee', 'Approve', { meeting: 'MDC 1255' });

  // Board: pending. The Committee approval stays and is not asked again.
  await expect(currentStatus(page)).toContainText('Committee approved');
  await decide(page, 'Board', 'Pending further information', { reason: 'Signed declaration', meeting: 'BOD 7' });
  await expect(askedBadge(page)).toHaveText('Pending further information (asked by Board)');
  await expect(page.getByTestId('status-timeline')).toContainText('Pending further information (asked by Board)');
  await expect(page.getByTestId('committee-approved')).toContainText('meeting MDC 1255');
  await expect(form(page, 'Committee')).toHaveCount(0);
  await expect(form(page, 'Eligibility')).toHaveCount(0);
  await expect(form(page, 'Board')).toBeVisible();

  // Dashboard and lists say who asked.
  await page.goto('/');
  const row = await showAwaitingRow(page, name);
  await expect(row.getByTestId('stage')).toContainText('Pending further information');
  await expect(row.getByTestId('stage')).toContainText('Asked by Board');
  const counts = await api.get('/dashboard/awaiting-decision');
  await expect(page.getByTestId('awaiting-NeedsMoreInformation').getByTestId('count')).toHaveText(String(counts.needsMoreInformation));
  await page.goto(`/participants?applicationStatus=NeedsMoreInformation`);
  await expect(page.getByRole('listitem').filter({ hasText: name })).toContainText('Pending info (Board)');

  // Resubmit returns to the Board.
  await page.goto(`/applications/${appId}`);
  await progress(page).getByRole('button', { name: /Eligibility & submit/ }).click();
  await expect(page.getByText('It returns the application to the Board, which asked for it.')).toBeVisible();
  await page.getByRole('button', { name: 'Resubmit for review' }).click();
  await expect(currentStatus(page)).toContainText('Committee approved');
  await expect(page.getByTestId('committee-approved')).toContainText('meeting MDC 1255');
  await expect(track(page, 'Committee')).toHaveAttribute('data-state', 'approved');
  await expect(track(page, 'Board')).toHaveAttribute('data-state', 'current');
  await expect(form(page, 'Committee')).toHaveCount(0);
  await expect(page.getByTestId('activity-log')).toContainText('Resubmitted for review, returned to Board');

  await decide(page, 'Board', 'Approve', { meeting: 'BOD 8' });
  await expect(page.getByTestId('approved-summary').first()).toContainText(MEMBER_NO);
  await expect(page.getByRole('radio')).toHaveCount(0);
  const app = await api.get(`/membership-applications/${appId}`);
  expect(app.approvalSteps.filter((s) => s.stepType === 'MembershipDevelopmentCommittee' && s.decision === 'Approved')).toHaveLength(1);
  expectNoConsoleErrors(errors);
});

test('Board pending: the Board approves without a resubmission, from the Applications tab; light theme and phone width', async ({ page }) => {
  // These checks start from the dark look; the app default is light, so the test asks for dark once (a choice made later is kept).
  await page.addInitScript(() => { if (!localStorage.getItem('scci_theme_default_light')) { localStorage.setItem('scci_theme', 'dark'); localStorage.setItem('scci_theme_default_light', '1'); } });
  const { appId, participantId } = await draftApplication(api, { name: `Direct Co ${stamp()}` });
  await api.post(`/membership-applications/${appId}/submit`, {});
  await screen(api, appId);
  await api.post(`/membership-applications/${appId}/decision`, { stage: 'Committee', decision: 'Approved', meetingNo: 'MDC 9' });
  await api.post(`/membership-applications/${appId}/decision`, { stage: 'Board', decision: 'NeedsMoreInformation', reason: 'Signed form', meetingNo: 'BOD 1' });
  const errors = await openAs(page, token);

  await page.goto(`/participants/${participantId}`);
  await page.getByRole('tab', { name: 'Applications' }).click();
  const ticks = page.getByTestId('stage-ticks');
  await expect(ticks).toContainText('Eligibility: approved');
  await expect(ticks).toContainText('Committee: approved');
  await expect(ticks).toContainText('Board: pending further information');
  await expect(page.getByRole('tabpanel')).toContainText('Asked by Board. Reason: Signed form');

  // The quick dialog offers the Board form too.
  await page.getByRole('button', { name: /^Actions for/ }).click();
  await page.getByRole('menuitem', { name: 'Record approval' }).click();
  await expect(page.getByRole('dialog').getByTestId('board-decision')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: 'Process Approvals' }).click();
  await expect(form(page, 'Board')).toBeVisible();

  // The same in the light theme and at phone width, without sideways scrolling.
  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveClass(/light/);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(askedBadge(page)).toBeVisible();
  await expect(form(page, 'Board')).toBeVisible();
  await expect(page.getByTestId('committee-approved')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);

  await decide(page, 'Board', 'Approve', { meeting: 'BOD 2' });
  await expect(page.getByTestId('approved-summary').first()).toContainText(MEMBER_NO);
  await expect(page.getByTestId('activity-log')).toContainText('Pending further information → Board approved');
  expectNoConsoleErrors(errors);
});

test('the dashboard counts follow the three stages', async ({ page }) => {
  const { appId } = await draftApplication(api, { name: `Counted Co ${stamp()}` });
  await api.post(`/membership-applications/${appId}/submit`, {});
  const errors = await openAs(page, token);
  const check = async () => {
    const a = await api.get('/dashboard/awaiting-decision');
    await page.goto('/');
    for (const [status, n] of [['Draft', a.draft], ['EligibilityReview', a.pendingEligibility], ['UnderReview', a.underReview], ['CommitteeApproved', a.committeeApproved], ['NeedsMoreInformation', a.needsMoreInformation]]) {
      await expect(page.getByTestId(`awaiting-${status}`).getByTestId('count'), status).toHaveText(String(n));
    }
    expect(a.draft + a.pendingEligibility + a.underReview + a.committeeApproved + a.needsMoreInformation).toBe(a.total);
    return a;
  };
  const before = await check();
  await screen(api, appId);
  const after = await check();
  expect(after.pendingEligibility).toBe(before.pendingEligibility - 1);
  expect(after.underReview).toBe(before.underReview + 1);
  expectNoConsoleErrors(errors);
});
