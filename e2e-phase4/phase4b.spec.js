import { test, expect } from '@playwright/test';
import { YEAR, apiClient, expectNoConsoleErrors, login, openAs, randomNic, setFee } from './helpers.js';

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

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const money = (n) => `LKR ${Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const stamp = () => Date.now().toString().slice(-6);
const currentStatus = (page) => page.getByText('Current status:').locator('..');
const progress = (page) => page.getByRole('list', { name: 'Application progress' });

/** New Intake step 1 as a user does it: an Individual, optionally with the NIC copy, then steps 2 and 3 skipped. */
async function registerIndividualInIntake(page, { name, withNic }) {
  await page.goto('/intake/new');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('1984-05-20');
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`p4b${stamp()}@example.lk`);
  if (withNic) {
    await page.getByLabel('NIC / ID card copy').setInputFiles({ name: 'nic-front.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.getByText('nic-front.png')).toBeVisible();
  }
  await page.getByRole('button', { name: 'Register General Member' }).last().click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 4 of 5')).toBeVisible();
}

async function draftGeneralMembership(page) {
  await page.getByRole('combobox', { name: 'Membership category' }).click();
  await page.getByRole('option', { name: 'General Membership' }).click();
  await page.getByRole('button', { name: 'Create draft application' }).click();
  await expect(page.getByText('Category Application Criteria: General Membership')).toBeVisible();
}

const documentsCheck = (page) => page.getByTestId('eligibility-checks').getByRole('listitem').filter({ hasText: 'Required documents' });

/** An Individual's draft General Membership application, made through the API (for the decision tests). */
async function individualDraft(name) {
  const p = await api.post('/participants/individuals', { displayName: name, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura' });
  const app = await api.post('/membership-applications', { participantId: p.id, categoryApplied: 'IndividualNormal' });
  return { participantId: p.id, appId: app.id };
}

test('P4b-8: an Individual is offered only General Membership and Women Entrepreneur', async ({ page }) => {
  const errors = await openAs(page, token);
  await registerIndividualInIntake(page, { name: `P4b Category ${stamp()}`, withNic: false });

  await page.getByRole('combobox', { name: 'Membership category' }).click();
  const options = page.getByRole('option');
  await expect(options).toHaveText(['General Membership', 'Women Entrepreneur']);
  for (const notOffered of ['Corporate Enterprise', 'Association', 'Approved Association']) {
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

test('P4b-9: the NIC from step 1 shows as attached in step 4 and passes the documents rule in step 5', async ({ page }) => {
  const errors = await openAs(page, token);
  await registerIndividualInIntake(page, { name: `P4b NIC ${stamp()}`, withNic: true });
  await draftGeneralMembership(page);

  await expect(page.getByTestId('core-identity-status')).toHaveText('NIC attached');
  await expect(page.getByText('On file: NIC copy on the participant record.')).toBeVisible();

  await page.getByRole('button', { name: /Continue to submit/ }).click();
  await expect(documentsCheck(page)).toContainText('All required documents are attached.');
  await expect(page.getByTestId('eligibility-checks')).not.toContainText('NIC or passport copy');
  expectNoConsoleErrors(errors);
});

test('P4b-9: a NIC attached in step 4 counts in step 5 at once (it used to stay "Missing")', async ({ page }) => {
  const errors = await openAs(page, token);
  await registerIndividualInIntake(page, { name: `P4b Late NIC ${stamp()}`, withNic: false });
  await draftGeneralMembership(page);

  // Without a NIC the card no longer pretends it is there.
  await expect(page.getByTestId('core-identity-status')).toHaveText('NIC missing');
  await page.getByRole('button', { name: /Continue to submit/ }).click();
  await expect(documentsCheck(page)).toContainText('Missing: NIC or passport copy.');

  await page.getByRole('button', { name: 'Back to application' }).click();
  await page.getByLabel('Attach NIC or passport copy').setInputFiles({ name: 'nic.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByTestId('core-identity-status')).toHaveText('NIC attached');

  await page.getByRole('button', { name: /Continue to submit/ }).click();
  await expect(documentsCheck(page)).toContainText('All required documents are attached.');
  expectNoConsoleErrors(errors);
});
