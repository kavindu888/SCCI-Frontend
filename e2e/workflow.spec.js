import { expect, test } from '@playwright/test';
import { login, mainNav, pick, reviewArrears } from './helpers.js';

// One participant is taken all the way from registration to a paid-up member, in the browser.
// Tests share state and must run in order.
test.describe.configure({ mode: 'serial' });

const rnd = Math.random().toString(36).slice(2, 8).toUpperCase();
const NIC = `NIC${rnd}`;
const MEMBERSHIP_NO = `MEM-${rnd}`;

let page;
let participantUrl;
let memberUrl;
const consoleErrors = [];

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
  // 4xx responses are expected in some steps and show up as console errors; anything else is a bug.
  page.on('console', (m) => {
    if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) consoleErrors.push(m.text());
  });
  await login(page);
});

test.afterAll(async () => {
  await page.close();
});

const dialog = () => page.getByRole('dialog');
const toasts = () => page.locator('[role=status]');

test.describe('participant registration and search (BR-002)', () => {
  test('client-side validation blocks an empty or invalid form', async () => {
    await mainNav(page).getByRole('link', { name: 'Search Participant' }).click();
    await page.getByRole('button', { name: 'Register Individual' }).click();
    await dialog().getByRole('button', { name: 'Register individual' }).click();
    await expect(dialog().getByText('NIC is required')).toBeVisible();
    await expect(dialog().getByText('Mobile is required')).toBeVisible();

    await page.fill('#email', 'not-an-email');
    await dialog().getByRole('button', { name: 'Register individual' }).click();
    await expect(dialog().getByText('Enter a valid email')).toBeVisible();
  });

  test('registers an individual and lands on their page, with the birth date un-shifted', async () => {
    await page.fill('#displayName', 'Nimal Perera');
    await page.fill('#nic', NIC);
    await page.fill('#dateOfBirth', '1985-04-12');
    await page.fill('#mobile', '0771234567');
    await page.fill('#email', 'nimal@example.lk');
    await dialog().getByRole('button', { name: 'Register individual' }).click();

    await expect(page).toHaveURL(/\/participants\/[0-9a-f-]{36}$/);
    participantUrl = page.url();
    await expect(page.getByRole('heading', { name: 'Nimal Perera' })).toBeVisible();
    await expect(page.getByText('12 Apr 1985')).toBeVisible();
  });

  test('search shows an empty state, then finds the participant', async () => {
    await page.goto('/participants');
    const box = page.getByLabel('Search by NIC or registration number');
    await box.fill('ZZZNOPE');
    await expect(page.getByText('No participant found for "ZZZNOPE"')).toBeVisible();
    await box.fill(NIC);
    await expect(page.getByTestId('search-results').getByText('Nimal Perera')).toHaveCount(1);
    await page.getByRole('link', { name: 'Open' }).click();
    await expect(page).toHaveURL(participantUrl);
  });
});

test.describe('participant details', () => {
  test('business profile: validation, computed size badge, bank account, compliance', async () => {
    await page.getByRole('tab', { name: 'Businesses' }).click();
    await expect(page.getByText('No businesses yet')).toBeVisible();

    await page.getByRole('button', { name: 'Add Business' }).click();
    await page.fill('#businessRegistrationNo', 'PV 99999');
    await pick(page, 'sectorGroup', 'Manufacturing');
    await page.fill('#applicantEquityPercent', '150');
    await page.fill('#annualTurnoverMillions', '100');
    await page.fill('#employeeCount', '10');
    await dialog().getByRole('button', { name: 'Add business' }).click();
    await expect(dialog().getByText('Must be 0-100')).toBeVisible();

    await page.fill('#applicantEquityPercent', '60');
    await dialog().getByRole('button', { name: 'Add business' }).click();
    await expect(page.locator('tr', { hasText: 'PV 99999' }).getByText('Small')).toBeVisible();

    await page.getByRole('button', { name: 'Expand' }).click();
    await page.getByRole('button', { name: 'Add', exact: true }).first().click();
    await page.fill('#bankName', 'Commercial Bank');
    await dialog().getByRole('button', { name: 'Add bank account' }).click();
    await expect(page.getByText('Commercial Bank')).toBeVisible();

    await page.getByRole('button', { name: 'Add', exact: true }).nth(1).click();
    await pick(page, 'responsibilityType', 'VAT');
    await page.fill('#paidUpToMonth', '3');
    await page.fill('#paidUpToYear', '2026');
    await dialog().getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('paid up to 3/2026')).toBeVisible();
  });

  test('representatives mirror BR-017 and BR-025', async () => {
    await page.getByRole('tab', { name: 'Representatives' }).click();
    await page.getByRole('button', { name: 'Add Representative' }).click();
    await page.fill('#name', 'Sunil Proposer');

    await page.locator('#role').click();
    await expect(page.getByRole('option', { name: 'Partner', exact: true })).toHaveCount(0); // not a Partnership
    await page.getByRole('option', { name: 'Proposer', exact: true }).click();
    await expect(page.locator('#membershipNo')).toBeVisible();

    await dialog().getByRole('button', { name: 'Add representative' }).click();
    await expect(dialog().getByText('A proposer must have a membership no.')).toBeVisible();
    await page.fill('#membershipNo', 'M-0001');
    await dialog().getByRole('button', { name: 'Add representative' }).click();
    await expect(page.getByRole('cell', { name: 'Sunil Proposer' })).toBeVisible();
  });

  test('wings mirror BR-022 and BR-023', async () => {
    await page.getByRole('tab', { name: 'Wings' }).click();
    await page.getByRole('button', { name: 'Enrol in Wing' }).click();
    await expect(page.locator('#disabilityType')).toHaveCount(0);
    await pick(page, 'wingType', 'Differently Abled Network');
    await expect(page.locator('#disabilityType')).toBeVisible();

    await dialog().getByRole('button', { name: 'Enrol' }).click();
    await expect(dialog().getByText('Disability details are required for this wing')).toBeVisible();
    await page.fill('#disabilityType', 'Hearing impairment');
    await dialog().getByRole('button', { name: 'Enrol' }).click();
    await expect(page.getByRole('cell', { name: 'Hearing impairment' })).toBeVisible();

    await page.getByRole('button', { name: 'Enrol in Wing' }).click();
    await pick(page, 'wingType', 'Womens Wing');
    await dialog().getByRole('button', { name: 'Enrol' }).click();
    await expect(page.getByRole('cell', { name: 'Womens Wing' })).toBeVisible();
    await expect(page.locator('tbody tr')).toHaveCount(2); // several wings at once
  });
});

test.describe('membership application workflow', () => {
  test('drafting requires a category', async () => {
    await page.getByRole('tab', { name: 'Applications' }).click();
    await expect(page.getByText('No applications yet')).toBeVisible();
    await page.getByRole('tabpanel').getByRole('link', { name: 'New Application' }).click();
    await page.getByRole('button', { name: 'Create draft application' }).click();
    await expect(page.getByText('Select a category')).toBeVisible();

    await pick(page, 'categoryApplied', 'Individual Normal');
    await page.getByRole('button', { name: 'Create draft application' }).click();
    await expect(page).toHaveURL(/\/applications\/[0-9a-f-]{36}$/);
    await expect(page.locator('[data-state=current]')).toHaveCount(2); // Reasons + Documents
  });

  test('reasons are capped at three and the proposer can be nominated', async () => {
    for (const reason of ['Grow my network', 'Access to training', 'Advocacy']) {
      await page.getByLabel('Reason to join').fill(reason);
      await page.getByRole('button', { name: 'Add', exact: true }).click();
      await expect(page.getByTestId('reason-chips').getByText(reason)).toBeVisible();
    }
    await expect(page.getByTestId('reason-chips').locator('> *')).toHaveCount(3);
    await expect(page.getByLabel('Reason to join')).toBeDisabled();

    await page.getByRole('button', { name: 'Nominate Sunil Proposer' }).click();
    await expect(page.getByText('Sunil Proposer (M-0001)')).toBeVisible();
  });

  test('BR-024: Submit stays disabled until every mandatory document has a file', async () => {
    const submit = page.getByRole('button', { name: 'Submit application' });
    await pick(page, 'type', 'National Identity Card');
    await page.getByRole('button', { name: 'Save document' }).click();
    await expect(page.getByText('Required', { exact: true })).toBeVisible();
    await expect(submit).toBeDisabled();

    await pick(page, 'type', 'National Identity Card');
    await page.fill('#fileReference', 'files/nic-nimal.pdf');
    await page.getByRole('button', { name: 'Save document' }).click();
    await expect(page.getByText('Attached')).toBeVisible();
    await expect(submit).toBeEnabled();
  });

  test('submitting moves the stepper on and locks the draft', async () => {
    await page.getByRole('button', { name: 'Submit application' }).click();
    await expect(page.getByText('Submitted on')).toBeVisible();
    await expect(page.locator('[data-state=current]').first()).toContainText('Eligibility');
    await expect(page.getByLabel('Reason to join')).toHaveCount(0);
  });

  test('eligibility: NotEligible needs notes; Eligible moves to Approvals', async () => {
    await pick(page, 'eligibility', 'Not eligible');
    await page.getByRole('button', { name: 'Record eligibility' }).click();
    await expect(page.getByText('Notes are required when the applicant is not eligible')).toBeVisible();

    await pick(page, 'eligibility', 'Eligible');
    await page.getByRole('button', { name: 'Record eligibility' }).click();
    await expect(page.getByText('Waiting for the committee')).toBeVisible();
    await expect(page.locator('[data-state=current]').first()).toContainText('Approvals');
  });

  test('the board form unlocks only after the committee approves', async () => {
    const committee = page.locator('div.rounded-lg.border', { hasText: 'Membership Development Committee' }).first();
    const board = page.locator('div.rounded-lg.border', { hasText: 'Board of Directors' }).first();
    await expect(board.getByRole('button', { name: 'Record decision' })).toBeDisabled();

    await committee.locator('#meetingNo').fill('MDC-01');
    await committee.locator('button[role=combobox]').click();
    await page.getByRole('option', { name: 'Approved', exact: true }).click();
    await committee.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Committee approval recorded.')).toBeVisible();

    await expect(board.getByRole('button', { name: 'Record decision' })).toBeEnabled();
    await board.locator('#meetingNo').fill('BOD-07');
    await board.locator('button[role=combobox]').click();
    await page.getByRole('option', { name: 'Approved', exact: true }).click();
    await board.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Board approval recorded.')).toBeVisible();
  });

  test('final approval creates the member and links to it', async () => {
    await page.getByLabel('Membership no.').last().fill(MEMBERSHIP_NO);
    await page.getByRole('button', { name: 'Approve & create member' }).click();
    await expect(page.getByRole('link', { name: 'View member' })).toBeVisible();
    await page.getByRole('link', { name: 'Open the new member record' }).click();
    await expect(page).toHaveURL(/\/members\/[0-9a-f-]{36}$/);
    memberUrl = page.url();
  });
});

test.describe('member page', () => {
  test('a new member is PendingActivation with no payments', async () => {
    await expect(page.getByText(MEMBERSHIP_NO).first()).toBeVisible();
    await expect(page.getByText('Pending Activation')).toBeVisible();
    await expect(page.getByText('No payments yet')).toBeVisible();
  });

  test('scheduling the entrance fee creates a Due payment and shows the arrears', async () => {
    await page.getByRole('button', { name: 'Schedule Fee' }).click();
    await pick(page, 'paymentType', 'Entrance Fee');
    await dialog().getByRole('button', { name: 'Schedule fee' }).click();
    await expect(page.getByRole('cell', { name: 'Due', exact: true })).toBeVisible();
    await expect(page.getByTestId('arrears-balance')).toContainText('5,000.00');
  });

  test('an unpriced year surfaces the backend 404 as a toast', async () => {
    await page.getByRole('button', { name: 'Schedule Fee' }).click();
    await pick(page, 'paymentType', 'Annual Fee');
    await page.fill('#feeScheduleYear', '2031');
    await dialog().getByRole('button', { name: 'Schedule fee' }).click();
    await expect(toasts().filter({ hasText: 'No fee schedule' })).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('recording the payment clears the arrears and activates the member', async () => {
    await page.getByRole('button', { name: 'Record Payment' }).click();
    await dialog().getByLabel('Receipt no.').fill('');
    await dialog().getByRole('button', { name: 'Record payment' }).click();
    await expect(dialog().getByText('Receipt no. is required')).toBeVisible();

    await page.fill('#receiptNo', 'RCPT-1');
    await dialog().getByRole('button', { name: 'Record payment' }).click();
    await expect(page.getByRole('cell', { name: 'Paid', exact: true })).toBeVisible();
    await expect(page.getByTestId('arrears-balance')).toContainText('0.00');
    await expect(page.getByText('Active', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Record Payment' })).toHaveCount(0);
  });

  test('close and reopen each ask for confirmation', async () => {
    await page.getByRole('button', { name: 'Close Membership' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('button', { name: 'Close Membership' })).toBeVisible();

    await page.getByRole('button', { name: 'Close Membership' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Close membership' }).click();
    await expect(page.getByRole('button', { name: 'Reopen' })).toBeVisible();
    await expect(page.getByText('Closed', { exact: true }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Reopen' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Reopen membership' }).click();
    await expect(page.getByRole('button', { name: 'Close Membership' })).toBeVisible();
  });
});

test.describe('arrears report', () => {
  test('an overdue fee puts the member on the dashboard count and the report', async () => {
    await page.getByRole('button', { name: 'Schedule Fee' }).click();
    await pick(page, 'paymentType', 'Annual Fee');
    await page.fill('#dueDate', '2026-01-31');
    await dialog().getByRole('button', { name: 'Schedule fee' }).click();
    await expect(page.getByRole('cell', { name: 'Due', exact: true })).toBeVisible();

    // The nightly job has no HTTP trigger, so run the same service function it calls (own process, test DB).
    const result = reviewArrears('2026-09-30');
    expect(result.membersMovedToArrears).toBeGreaterThanOrEqual(1);

    await mainNav(page).getByRole('link', { name: 'Dashboard' }).click();
    await expect(page.getByTestId('arrears-count')).not.toHaveText('0');

    await mainNav(page).getByRole('link', { name: 'Arrears Report' }).click();
    const row = page.getByRole('row', { name: new RegExp(MEMBERSHIP_NO) });
    await expect(row).toContainText('2,000.00');
    await row.getByRole('link').click();
    await expect(page).toHaveURL(memberUrl);
    await expect(page.getByText('Arrears', { exact: true }).first()).toBeVisible();
  });
});

test('no unexpected console or page errors during the whole run', () => {
  expect(consoleErrors).toEqual([]);
});
