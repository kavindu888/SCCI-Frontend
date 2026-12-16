import { test, expect } from '@playwright/test';
import { YEAR, apiClient, expectNoConsoleErrors, login, openAs, randomNic, setFee, setDate, screen, attachMandatory } from './helpers.js';

// Phase 4b addendum (items 8-12). The approval flow is locked by the client:
// Intake -> Submit (eligibility) -> Committee -> Board -> Approved (member code + bill), with "Not approved" and
// "Pending further information" as valid outcomes, every step logged.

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

/** New Intake step 1 as a user does it: an Individual, then steps 2 and 3 skipped. */
async function registerIndividualInIntake(page, { name }) {
  await page.goto('/intake/new');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await setDate(page.getByLabel(/^Date of birth/), '1984-05-20');
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`p4b${stamp()}@example.lk`);
  await page.getByRole('button', { name: 'Register General Member' }).last().click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 4 of 5')).toBeVisible();
}

async function draftGeneralMembership(page) {
  await page.getByRole('combobox', { name: 'Membership category' }).click();
  await page.getByRole('option', { name: 'Individual', exact: true }).click();
  await page.getByRole('button', { name: 'Create draft application' }).click();
  await expect(page.getByText('Category Application Criteria: Individual')).toBeVisible();
}


/** An Individual's draft General Membership application, made through the API (for the decision tests). */
async function individualDraft(name) {
  const p = await api.post('/participants/individuals', { displayName: name, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura' });
  const app = await api.post('/membership-applications', { participantId: p.id, categoryApplied: 'IndividualNormal' });
  return { participantId: p.id, appId: app.id };
}

test('P4b-8: an Individual is offered only the Individual category', async ({ page }) => {
  const errors = await openAs(page, token);
  await registerIndividualInIntake(page, { name: `P4b Category ${stamp()}` });

  await page.getByRole('combobox', { name: 'Membership category' }).click();
  const options = page.getByRole('option');
  await expect(options).toHaveText(['Individual']);
  for (const notOffered of ['Corporate', 'Association', 'Women Entrepreneur']) {
    await expect(page.getByRole('option', { name: notOffered, exact: true })).toHaveCount(0);
  }
  await page.keyboard.press('Escape');

  // The API refuses it too, so no other screen can create a corporate application for an individual.
  const participants = await api.get(`/participants?search=${encodeURIComponent('P4b Category')}&pageSize=50`);
  const someone = participants.items[0];
  const refused = await fetch(`${process.env.E2E_API_URL || 'http://localhost:5100/api'}/membership-applications`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ participantId: someone.id, categoryApplied: 'Corporate' }),
  });
  expect(refused.status).toBe(400);
  expectNoConsoleErrors(errors);
});

// P4b-9 (NIC copy as a required document) was replaced in Phase 5: see phase5-documents.spec.js.

test('P4b-10/11: fresh Individual: override submit, Committee, Board, member code and no bill; logs in three groups', async ({ page }) => {
  await setFee(api, 'IndividualNormal', 2000, 1500);

  const name = `P4b Flow ${stamp()}`;
  const errors = await openAs(page, token);
  await registerIndividualInIntake(page, { name });
  await draftGeneralMembership(page);
  await page.getByRole('button', { name: /Continue to submit/ }).click();

  // Submit: rules are not met (no proposer, reasons, ...); they are advice until the Eligibility decision.
  await page.getByRole('button', { name: 'Submit for review' }).click();

  // Item 10: the intake says what happens next and opens the review screen.
  const banner = page.getByTestId('submitted-banner');
  await expect(banner).toContainText('Submitted, awaiting the Eligibility decision');
  await banner.getByRole('link', { name: 'Open application review' }).click();
  await expect(page).toHaveURL(/\/applications\/[0-9a-f-]{36}$/);
  const appId = page.url().split('/').pop();
  // Eligible needs the photo and the NIC copy, and the override reason the other rules need.
  await attachMandatory(api, appId);
  await page.reload();
  const screening = page.getByTestId('eligibility-decision');
  await screening.getByLabel(/Administrator override reason/).fill('Founding member of the Ratnapura traders; papers verified');
  await screening.getByRole('button', { name: 'Record Eligibility decision' }).click();
  await expect(currentStatus(page)).toContainText('Under review');

  // Committee approves (meeting number and date), with the override reason the rules still need.
  const committee = page.getByTestId('committee-decision');
  await committee.getByLabel('Meeting reference').fill('MDC 04/2026');
  await setDate(committee.getByLabel('Meeting date'), '2026-12-02');
  await committee.getByLabel(/Administrator override reason/).fill('Committee accepts the paper records');
  await committee.getByRole('button', { name: 'Record Committee decision' }).click();
  await expect(currentStatus(page)).toContainText('Committee approved');

  // Board approves: member code SCCI-M-YYYY-NNNN. No bill is created.
  const board = page.getByTestId('board-decision');
  await board.getByLabel('Meeting reference').fill('BOD 12/2026');
  await setDate(board.getByLabel('Meeting date'), '2026-12-03');
  await board.getByLabel(/Administrator override reason/).fill('Board confirms the Committee decision');
  await board.getByRole('button', { name: 'Record Board decision' }).click();
  const summary = page.getByTestId('approved-summary').first();
  await expect(summary).toContainText(new RegExp(`Member SCCI-M-${YEAR}-\\d{4} created`));
  await expect(summary).toContainText('No bill is created automatically');
  const memberCode = (await summary.textContent()).match(new RegExp(`SCCI-M-${YEAR}-\\d{4}`))[0];

  // Item 11: participant page, Applications tab, "Logs (n)" shows the real ApprovalSteps in three groups.
  const app = await api.get(`/membership-applications/${appId}`);
  const n = app.approvalSteps.length; // submit, override, eligibility, override, committee, override, board, billing
  expect(n).toBe(8);
  await page.goto(`/participants/${app.participantId}`);
  await page.getByRole('tab', { name: 'Applications' }).click();
  await page.getByRole('button', { name: `Logs (${n})` }).click();

  const eligibility = page.getByTestId('audit-group-eligibility');
  await expect(eligibility.getByRole('heading')).toHaveText('1. Eligibility screening');
  await expect(eligibility).toContainText('Submitted for review');
  await expect(eligibility).toContainText('Admin override reason: Founding member of the Ratnapura traders; papers verified (on Eligibility approval)');
  await expect(eligibility).toContainText('Admin override reason: Committee accepts the paper records (on Committee approval)');
  await expect(eligibility).toContainText('Rules not met: BR-025');

  const committeeLog = page.getByTestId('audit-group-committee');
  await expect(committeeLog.getByRole('heading')).toHaveText('2. Committee deliberations');
  await expect(committeeLog).toContainText('Committee: approved');
  await expect(committeeLog).toContainText('Meeting MDC 04/2026');
  await expect(committeeLog).toContainText('Under review → Committee approved');

  const boardLog = page.getByTestId('audit-group-board');
  await expect(boardLog.getByRole('heading')).toHaveText('3. Board governance');
  await expect(boardLog).toContainText('Board: approved');
  await expect(boardLog).toContainText('Meeting BOD 12/2026');
  await expect(boardLog).toContainText(`Result: Member ${memberCode} created. No bill is created automatically`);

  // Every entry names the user and the time.
  const entries = page.getByTestId('audit-entry');
  await expect(entries).toHaveCount(n);
  for (let i = 0; i < n; i++) await expect(entries.nth(i)).toContainText(/By .*admin.* · \d/);
  expectNoConsoleErrors(errors);
});

test('P4b-10: Pending further information needs a reason, then the application is resubmitted', async ({ page }) => {
  const { appId } = await individualDraft(`P4b Info ${stamp()}`);
  await attachMandatory(api, appId); // Release 1.1: Eligible needs the photo and the NIC copy
  const errors = await openAs(page, token);
  await page.goto(`/applications/${appId}`);

  await progress(page).getByRole('button', { name: /Eligibility & submit/ }).click();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  const screening = page.getByTestId('eligibility-decision');
  await screening.getByLabel(/Administrator override reason/).fill('Walk-in applicant, documents to follow');
  await screening.getByRole('button', { name: 'Record Eligibility decision' }).click();
  await expect(currentStatus(page)).toContainText('Under review');

  const committee = page.getByTestId('committee-decision');
  await committee.getByRole('radio', { name: 'Pending further information' }).click();
  const record = committee.getByRole('button', { name: 'Record Committee decision' });
  await expect(record).toBeDisabled();
  await committee.getByLabel('Reason (required)').fill('Provide six months of bank statements');
  await record.click();
  await expect(currentStatus(page)).toContainText('Pending further information');
  await expect(page.getByTestId('status-timeline')).toContainText('Reason: Provide six months of bank statements');

  // Resubmit: optional, and it goes back to the Committee, which asked.
  await page.getByRole('button', { name: 'Resubmit for review' }).click();
  await expect(currentStatus(page)).toContainText('Under review');
  await expect(page.getByTestId('activity-log')).toContainText('Resubmitted for review, returned to Committee');
  expectNoConsoleErrors(errors);
});

test('P4b-10: Not approved needs a reason and closes the application', async ({ page }) => {
  const { appId } = await individualDraft(`P4b Closed ${stamp()}`);
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'Test applicant' });
  await screen(api, appId);
  const errors = await openAs(page, token);
  await page.goto(`/applications/${appId}`);

  const committee = page.getByTestId('committee-decision');
  await committee.getByRole('radio', { name: 'Not approved' }).click();
  const record = committee.getByRole('button', { name: 'Record Committee decision' });
  await expect(record).toBeDisabled();
  await committee.getByLabel('Reason (required)').fill('Applicant is not based in Sabaragamuwa');
  await record.click();

  await expect(currentStatus(page)).toContainText('Not approved');
  await expect(page.getByTestId('status-timeline')).toContainText('Reason: Applicant is not based in Sabaragamuwa');
  // Closed: no decision forms, no way to submit again.
  await expect(page.getByTestId('committee-decision')).toHaveCount(0);
  await expect(page.getByTestId('board-decision')).toHaveCount(0);
  await progress(page).getByRole('button', { name: /Eligibility & submit/ }).click();
  await expect(page.getByRole('button', { name: /Submit for review|Resubmit for review/ })).toHaveCount(0);
  await expect(api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'again' })).rejects.toThrow(/409/);
  expectNoConsoleErrors(errors);
});

test('P4b-12: the dashboard "Awaiting decision" counts are real and open the filtered Applications list', async ({ page }) => {
  // One applicant waiting for the Board.
  const name = `P4b Board Wait ${stamp()}`;
  const { appId } = await individualDraft(name);
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'Test applicant' });
  await screen(api, appId);
  await api.post(`/membership-applications/${appId}/decision`, { stage: 'Committee', decision: 'Approved', overrideReason: 'Test applicant' });
  const counts = await api.get('/dashboard/awaiting-decision');
  expect(counts.committeeApproved).toBeGreaterThanOrEqual(1);

  const errors = await openAs(page, token);
  await page.goto('/');
  const card = page.getByTestId('awaiting-decision-card');
  await expect(card.getByRole('heading', { name: 'Awaiting decision' })).toBeVisible();
  await expect(card.getByTestId('awaiting-UnderReview').getByTestId('count')).toHaveText(String(counts.underReview));
  await expect(card.getByTestId('awaiting-CommitteeApproved').getByTestId('count')).toHaveText(String(counts.committeeApproved));
  await expect(card.getByTestId('awaiting-NeedsMoreInformation').getByTestId('count')).toHaveText(String(counts.needsMoreInformation));

  await card.getByTestId('awaiting-CommitteeApproved').click();
  await expect(page).toHaveURL(/\/participants\?applicationStatus=CommitteeApproved$/);
  await expect(page.getByTestId('application-stage-chip')).toContainText('Application: Awaiting Board');
  await page.getByPlaceholder(/search/i).first().fill(name);
  await expect(page.getByText(name).first()).toBeVisible();

  // Removing the chip shows every active account again.
  await page.getByRole('button', { name: 'Remove application stage filter' }).click();
  await expect(page).toHaveURL(/\/participants$/);
  await expect(page.getByTestId('application-stage-chip')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
