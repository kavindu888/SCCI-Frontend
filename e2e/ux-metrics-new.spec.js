// UX click-depth measurement of the NEW flows (after the UX pass). Same journeys, same starting point as
// ux-metrics.spec.js (signed in, standing on the Dashboard), same Meter. Writes ux-metrics/<UX_LABEL>-new.json.
import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { Meter } from './meter.js';
import {
  apiClient, applicationInStatus, approvedMember, authed, createIndividual, mainNav, pick, reviewArrears, uid,
} from './helpers.js';

test.describe.configure({ mode: 'serial' });

const LABEL = process.env.UX_LABEL ?? 'after';
const results = {};
const dialog = (page) => page.getByRole('dialog');
const paletteInput = (page) => page.getByTestId('command-palette').locator('input');

async function startJourney(page, name) {
  await Meter.install(page);
  await authed(page);
  await page.goto('/');
  await expect(page.getByTestId('current-user')).toBeVisible();
  const meter = new Meter(page, name);
  await meter.begin();
  return meter;
}

test.afterAll(() => {
  fs.mkdirSync('ux-metrics', { recursive: true });
  fs.writeFileSync(`ux-metrics/${LABEL}-new.json`, JSON.stringify(results, null, 2));
});

test('Journey A (new): intake wizard, registration to member on one route', async ({ page }) => {
  const meter = await startJourney(page, 'A_wizard');
  const nic = `NIC${uid()}`;

  await mainNav(page).getByRole('link', { name: 'New Intake' }).click(); // -> /intake/new
  await page.fill('#displayName', 'Journey A');
  await page.fill('#nic', nic);
  await page.fill('#dateOfBirth', '1990-01-01');
  await page.fill('#mobile', '0771234567');
  await page.fill('#email', 'a@example.lk');
  await page.getByRole('button', { name: 'Register individual' }).click();
  await expect(page.getByText('Step 2: Business')).toBeVisible();

  await page.fill('#businessRegistrationNo', 'BR-A');
  await page.getByRole('button', { name: 'Add business' }).click();
  await expect(page.getByRole('cell', { name: 'BR-A' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  await page.fill('#name', 'Rep A');
  await pick(page, 'role', 'Owner');
  await page.getByRole('button', { name: 'Add representative' }).click();
  await expect(page.getByTestId('intake-representatives')).toContainText('Rep A');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  await pick(page, 'categoryApplied', 'Individual Normal');
  await page.getByRole('button', { name: 'Create draft application' }).click();
  await page.getByLabel('Reason to join').fill('Networking');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByTestId('reason-chips').getByText('Networking')).toBeVisible();
  await pick(page, 'type', 'National Identity Card');
  await page.fill('#fileReference', 'nic.pdf');
  await page.getByRole('button', { name: 'Save document' }).click();
  await expect(page.getByText('Attached')).toBeVisible();
  await page.getByRole('button', { name: 'Continue to submit' }).click();
  await page.getByRole('button', { name: 'Submit application' }).click();
  await expect(page.getByText('Submitted on')).toBeVisible();

  await pick(page, 'eligibility', 'Eligible');
  await page.getByRole('button', { name: 'Record eligibility' }).click();
  const committee = page.locator('div.rounded-lg.border', { hasText: 'Membership Development Committee' }).first();
  await committee.locator('#meetingNo').fill('MDC-1');
  await committee.locator('button[role=combobox]').click();
  await page.getByRole('option', { name: 'Approved', exact: true }).click();
  await committee.getByRole('button', { name: 'Record decision' }).click();
  await expect(page.getByText('Committee approval recorded.')).toBeVisible();
  const board = page.locator('div.rounded-lg.border', { hasText: 'Board of Directors' }).first();
  await board.locator('#meetingNo').fill('BOD-1');
  await board.locator('button[role=combobox]').click();
  await page.getByRole('option', { name: 'Approved', exact: true }).click();
  await board.getByRole('button', { name: 'Record decision' }).click();
  await expect(page.getByText('Board approval recorded.')).toBeVisible();
  await page.getByLabel('Membership no.').last().fill(`MEM-${uid()}`);
  await page.getByRole('button', { name: 'Approve & create member' }).click();
  await page.getByRole('link', { name: 'Open the new member record' }).click(); // -> /members/:id
  await expect(page).toHaveURL(/\/members\/[0-9a-f-]{36}$/);

  meter.note('Registration to final approval all happened on /intake/new. The separate participant-search step is gone (the server refuses duplicates, and the wizard offers "Already registered").');
  results.A_wizard = await meter.result();
});

test('Journey B (new, via quick-find): existing participant calls; record a payment', async ({ page, request }) => {
  const a = apiClient(request);
  const { participant, member } = await approvedMember(a);
  await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'EntranceFee' });
  const meter = await startJourney(page, 'B_palette');

  await page.keyboard.press('Control+k'); // no navigation to a search page first
  await paletteInput(page).fill(participant.identifier);
  await expect(page.getByTestId('command-palette').getByText(participant.displayName)).toBeVisible();
  await page.keyboard.press('Enter'); // -> /participants/:id
  await page.getByRole('link', { name: member.membershipNo }).click(); // -> /members/:id
  await page.getByRole('button', { name: 'Record Payment' }).click();
  await page.fill('#receiptNo', 'B-1');
  await dialog(page).getByRole('button', { name: 'Record payment' }).click();
  await expect(page.getByRole('cell', { name: 'Paid', exact: true })).toBeVisible();
  results.B_palette = await meter.result();
});

test('Journey B (new, member is in arrears): record the payment from the arrears table', async ({ page, request }) => {
  const a = apiClient(request);
  const name = `Arrears B ${uid()}`;
  const { member } = await approvedMember(a, { displayName: name });
  const entrance = await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'EntranceFee' });
  await a.post(`/members/${member.id}/payments/${entrance.id}/record`, { receiptNo: 'E-1' });
  await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'AnnualFee', dueDate: '2026-01-31' });
  reviewArrears('2026-09-30');
  const meter = await startJourney(page, 'B_arrears');

  await mainNav(page).getByRole('link', { name: 'Arrears Report' }).click(); // -> /arrears
  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Record payment' }).click();
  await page.fill('#receiptNo', 'B-2');
  await dialog(page).getByRole('button', { name: 'Record payment' }).click();
  await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(0);
  meter.note('Only applies when the member is actually in arrears; the oldest overdue payment is pre-selected.');
  results.B_arrears = await meter.result();
});

test('Journey C (new, dashboard widget): record the committee decision from the dashboard', async ({ page, request }) => {
  const a = apiClient(request);
  const { participant, app } = await applicationInStatus(a, 'UnderReview');
  // the officer created / opened this application earlier on this device: that is what puts it on the widget
  await Meter.install(page);
  await authed(page);
  await page.goto(`/applications/${app.id}`);
  await expect(page.getByText('The Membership Development Committee approves first')).toBeVisible();
  await page.goto('/');
  await expect(page.getByTestId('recent-applications').getByRole('link', { name: participant.displayName })).toBeVisible();
  const meter = new Meter(page, 'C_widget');
  await meter.begin();

  await page.getByRole('button', { name: `Actions for ${participant.displayName}` }).click();
  await page.getByRole('menuitem', { name: 'Record approval' }).click();
  await page.fill('#meetingNo', 'MDC-C');
  await pick(page, 'decision', 'Approved');
  await dialog(page).getByRole('button', { name: 'Record decision' }).click();
  await expect(dialog(page)).toHaveCount(0);
  meter.note('Depends on the application having been created or opened on this device (there is no "list applications" endpoint).');
  results.C_widget = await meter.result();
});

test('Journey C (new, application not on the widget): quick-find + row action', async ({ page, request }) => {
  const a = apiClient(request);
  const { participant } = await applicationInStatus(a, 'UnderReview');
  const meter = await startJourney(page, 'C_palette');

  await page.keyboard.press('Control+k');
  await paletteInput(page).fill(participant.identifier);
  await expect(page.getByTestId('command-palette').getByText(participant.displayName)).toBeVisible();
  await page.keyboard.press('Enter'); // -> /participants/:id
  await page.getByRole('tab', { name: 'Applications' }).click();
  await page.getByRole('button', { name: /Actions for .* application/ }).click();
  await page.getByRole('menuitem', { name: 'Record approval' }).click();
  await page.fill('#meetingNo', 'MDC-C2');
  await pick(page, 'decision', 'Approved');
  await dialog(page).getByRole('button', { name: 'Record decision' }).click();
  await expect(dialog(page)).toHaveCount(0);
  results.C_palette = await meter.result();
});

test('Journey D (unchanged): who is in arrears today', async ({ page }) => {
  const meter = await startJourney(page, 'D_after');
  await mainNav(page).getByRole('link', { name: 'Arrears Report' }).click();
  await expect(page.getByRole('heading', { name: 'Arrears report' })).toBeVisible();
  meter.note('Already one click and one navigation; nothing to remove.');
  results.D_after = await meter.result();
});

test('Journey E (new, via quick-find): add a second business', async ({ page, request }) => {
  const a = apiClient(request);
  const participant = await createIndividual(a);
  await a.post(`/participants/${participant.id}/business-profiles`, { businessRegistrationNo: 'FIRST', sector: 'Tea' });
  const meter = await startJourney(page, 'E_palette');

  await page.keyboard.press('Control+k');
  await paletteInput(page).fill(participant.identifier);
  await expect(page.getByTestId('command-palette').getByText(participant.displayName)).toBeVisible();
  await page.keyboard.press('Enter'); // -> /participants/:id
  await page.getByRole('tab', { name: 'Businesses' }).click();
  await page.getByRole('button', { name: 'Add Business' }).click();
  await page.fill('#businessRegistrationNo', 'SECOND');
  await dialog(page).getByRole('button', { name: 'Add business' }).click();
  await expect(page.getByRole('cell', { name: 'SECOND' })).toBeVisible();
  results.E_palette = await meter.result();
});
