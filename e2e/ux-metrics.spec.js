// UX click-depth measurement. Each journey is driven through the REAL UI while a Meter counts full page
// navigations (route changes) and real user clicks. Re-searches and dead ends are annotated at the step where
// the design forces them. Results are written to ux-metrics/<UX_LABEL>.json (default "current").
import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { Meter } from './meter.js';
import {
  apiClient, applicationInStatus, approvedMember, authed, createIndividual, mainNav, pick, uid,
} from './helpers.js';

test.describe.configure({ mode: 'serial' });

const LABEL = process.env.UX_LABEL ?? 'current';
const results = {};
const dialog = (page) => page.getByRole('dialog');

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
  fs.writeFileSync(`ux-metrics/${LABEL}.json`, JSON.stringify(results, null, 2));
});

// ---------------------------------------------------------------------------------------------------
// CURRENT flows (the app as it was before the UX pass). These stay valid after the pass because the detail
// pages are kept intact, so they double as a regression check that the old paths still work.
// ---------------------------------------------------------------------------------------------------
test.describe('CURRENT flows', () => {
  test('Journey A: register a new individual and take them all the way to a member', async ({ page }) => {
    const meter = await startJourney(page, 'A');
    const nic = `NIC${uid()}`;

    await mainNav(page).getByRole('link', { name: 'Search Participant' }).click(); // -> /participants
    await page.getByLabel('Search by NIC or registration number').fill(nic);
    await expect(page.getByText(`No participant found for "${nic}"`)).toBeVisible();

    await page.getByRole('button', { name: 'Register Individual' }).click();
    await page.fill('#displayName', 'Journey A');
    await page.fill('#nic', nic);
    await page.fill('#dateOfBirth', '1990-01-01');
    await page.fill('#mobile', '0771234567');
    await page.fill('#email', 'a@example.lk');
    await dialog(page).getByRole('button', { name: 'Register individual' }).click(); // -> /participants/:id
    await expect(page.getByRole('heading', { name: 'Journey A' })).toBeVisible();

    await page.getByRole('tab', { name: 'Businesses' }).click();
    await page.getByRole('button', { name: 'Add Business' }).click();
    await page.fill('#businessRegistrationNo', 'BR-A');
    await dialog(page).getByRole('button', { name: 'Add business' }).click();
    await expect(page.getByRole('cell', { name: 'BR-A' })).toBeVisible();

    await page.getByRole('tab', { name: 'Representatives' }).click();
    await page.getByRole('button', { name: 'Add Representative' }).click();
    await page.fill('#name', 'Rep A');
    await pick(page, 'role', 'Owner');
    await dialog(page).getByRole('button', { name: 'Add representative' }).click();
    await expect(page.getByRole('cell', { name: 'Rep A' })).toBeVisible();

    await page.getByRole('tab', { name: 'Applications' }).click();
    await page.getByRole('tabpanel').getByRole('link', { name: 'New Application' }).click(); // -> /applications/new
    await pick(page, 'categoryApplied', 'Individual Normal');
    await page.getByRole('button', { name: 'Create draft application' }).click(); // -> /applications/:id
    await expect(page).toHaveURL(/\/applications\/[0-9a-f-]{36}$/);

    await page.getByLabel('Reason to join').fill('Networking');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByTestId('reason-chips').getByText('Networking')).toBeVisible();
    await pick(page, 'type', 'National Identity Card');
    await page.fill('#fileReference', 'nic.pdf');
    await page.getByRole('button', { name: 'Save document' }).click();
    await expect(page.getByText('Attached')).toBeVisible();
    await page.getByRole('button', { name: 'Submit application' }).click();
    await expect(page.getByText('Submitted on')).toBeVisible();

    await pick(page, 'eligibility', 'Eligible');
    await page.getByRole('button', { name: 'Record eligibility' }).click();
    await expect(page.getByText('Waiting for the committee')).toBeVisible();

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

    meter.note('Context is re-established on every route: participant -> new-application (participantId in URL) -> application -> member.');
    results.A = await meter.result();
  });

  test('Journey B: existing participant calls; check status and record a payment', async ({ page, request }) => {
    const a = apiClient(request);
    const { participant, member } = await approvedMember(a);
    await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'EntranceFee' });
    const meter = await startJourney(page, 'B');

    await mainNav(page).getByRole('link', { name: 'Search Participant' }).click(); // -> /participants
    await page.getByLabel('Search by NIC or registration number').fill(participant.identifier);
    await page.getByRole('link', { name: 'Open' }).click(); // -> /participants/:id
    await expect(page.getByRole('heading', { name: participant.displayName })).toBeVisible();
    // the member record is only reachable through a link inside the Profile tab
    await page.getByRole('link', { name: member.membershipNo }).click(); // -> /members/:id
    await expect(page.getByText('Payments')).toBeVisible();
    await page.getByRole('button', { name: 'Record Payment' }).click();
    await page.fill('#receiptNo', 'B-1');
    await dialog(page).getByRole('button', { name: 'Record payment' }).click();
    await expect(page.getByRole('cell', { name: 'Paid', exact: true })).toBeVisible();

    meter.note('Payment row had to be located on the member page; the membership link is inside the Profile tab.');
    results.B = await meter.result();
  });

  test('Journey C: a committee just approved someone; record it', async ({ page, request }) => {
    const a = apiClient(request);
    const { participant } = await applicationInStatus(a, 'UnderReview');
    const meter = await startJourney(page, 'C');

    meter.note('There is no way to find an application except through its participant, so the officer must know the participant\'s NIC / registration no.');
    await mainNav(page).getByRole('link', { name: 'Search Participant' }).click(); // -> /participants
    await page.getByLabel('Search by NIC or registration number').fill(participant.identifier);
    await page.getByRole('link', { name: 'Open' }).click(); // -> /participants/:id
    await page.getByRole('tab', { name: 'Applications' }).click();
    await page.getByRole('link', { name: 'Open' }).click(); // -> /applications/:id
    const committee = page.locator('div.rounded-lg.border', { hasText: 'Membership Development Committee' }).first();
    await committee.locator('#meetingNo').fill('MDC-C');
    await committee.locator('button[role=combobox]').click();
    await page.getByRole('option', { name: 'Approved', exact: true }).click();
    await committee.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Committee approval recorded.')).toBeVisible();
    results.C = await meter.result();
  });

  test('Journey D: check who is in arrears today', async ({ page }) => {
    const meter = await startJourney(page, 'D');
    await mainNav(page).getByRole('link', { name: 'Arrears Report' }).click(); // -> /arrears
    await expect(page.getByRole('heading', { name: 'Arrears report' })).toBeVisible();
    results.D = await meter.result();
  });

  test('Journey E: add a second business to an existing participant', async ({ page, request }) => {
    const a = apiClient(request);
    const participant = await createIndividual(a);
    await a.post(`/participants/${participant.id}/business-profiles`, { businessRegistrationNo: 'FIRST', sector: 'Tea' });
    const meter = await startJourney(page, 'E');

    await mainNav(page).getByRole('link', { name: 'Search Participant' }).click(); // -> /participants
    await page.getByLabel('Search by NIC or registration number').fill(participant.identifier);
    await page.getByRole('link', { name: 'Open' }).click(); // -> /participants/:id
    await page.getByRole('tab', { name: 'Businesses' }).click();
    await page.getByRole('button', { name: 'Add Business' }).click();
    await page.fill('#businessRegistrationNo', 'SECOND');
    await dialog(page).getByRole('button', { name: 'Add business' }).click();
    await expect(page.getByRole('cell', { name: 'SECOND' })).toBeVisible();
    results.E = await meter.result();
  });
});
