import { test, expect } from '@playwright/test';
import { YEAR, apiClient, draftApplication, expectNoConsoleErrors, feeLine, login, openAs, setFee, addFees } from './helpers.js';

// Admin Settings, Fees: 3 main categories and 4 clubs; change history; payment status; Dashboard blocks; Life Membership.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

async function approved(name) {
  const { appId, participantId } = await draftApplication(api, { category: 'Corporate', name });
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'Fees e2e' });
  for (const stage of ['Eligibility', 'Committee', 'Board']) {
    await api.post(`/membership-applications/${appId}/decision`, { stage, decision: 'Approved', meetingNo: 'F-1', overrideReason: 'Fees e2e' });
  }
  const p = await api.get(`/participants/${participantId}`);
  return { participantId, name, member: p.member };
}

async function openFees(page) {
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByTestId('admin-tab-fees').click();
  await expect(page.getByTestId('fees-panel')).toBeVisible();
  return errors;
}

test('FEES-1: three main categories and four clubs, one amount for Life Membership, nothing else', async ({ page }) => {
  const errors = await openFees(page);
  const panel = page.getByTestId('fees-panel');
  await expect(panel.locator('[data-testid^="fee-row-"]')).toHaveCount(7);
  for (const code of ['IndividualNormal', 'Corporate', 'Association', 'YouthBusinessClub', 'WomensWing', 'DifferentlyAbledNetwork', 'LifeMember']) {
    await expect(page.getByTestId(`fee-row-${code}`)).toBeVisible();
  }
  await expect(page.getByTestId('fee-row-LifeMember')).toContainText('Life Membership fee (one time)');
  await expect(page.getByTestId('fee-row-LifeMember')).toContainText('No yearly fee');
  for (const gone of ['Monthly', 'Quarterly', 'Effective from', 'Fee Matrix for', 'Add Fee Schedule', 'Approved Trade Association']) {
    await expect(panel).not.toContainText(gone);
  }
  await expect(panel.getByRole('button', { name: /Delete/ })).toHaveCount(0);

  await page.getByRole('button', { name: 'Edit Life Members Wing' }).click();
  const dialog = page.getByTestId('fee-edit-dialog');
  await expect(dialog.getByLabel('Life Membership fee (one time)')).toBeVisible();
  await expect(dialog.getByRole('spinbutton', { name: 'Yearly subscription' })).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('FEES-2: edit, save, reload; change history shows who and when', async ({ page }) => {
  await setFee(api, 'YouthBusinessClub', 1000, 500);
  const errors = await openFees(page);
  await page.getByRole('button', { name: 'Edit Youth Business Club' }).click();
  const dialog = page.getByTestId('fee-edit-dialog');
  await dialog.getByLabel('Entrance fee (one time)').fill('1250.50');
  await dialog.getByRole('spinbutton', { name: 'Yearly subscription' }).fill('650');
  await dialog.getByLabel('Reason (optional)').fill('Fees e2e change');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Youth Business Club saved.' })).toBeVisible();
  await expect(page.getByTestId('fee-row-YouthBusinessClub')).toContainText('1,250.50');
  await page.reload();
  await page.getByTestId('admin-tab-fees').click();
  await expect(page.getByTestId('fee-row-YouthBusinessClub')).toContainText('650');

  await page.getByRole('button', { name: 'Change history' }).click();
  const first = page.getByTestId('fee-history-row').first();
  await expect(first).toContainText('Youth Business Club');
  await expect(first).toContainText('Yearly subscription 500 -> 650');
  await expect(first).toContainText('Reason: Fees e2e change', { ignoreCase: true });
  await expect(first).toContainText(/\d{2}\/\d{2}\/\d{4}.*(AM|PM) by .+/i);
  await expect(first).toContainText(/issued bills? unchanged/);
  expect((await feeLine(api, 'YouthBusinessClub')).yearlyFee).toBe(650);
  await setFee(api, 'YouthBusinessClub', 1000, 500);
  expectNoConsoleErrors(errors);
});

test('FEES-3: Payment status lists paid and unpaid members; the Dashboard shows the same numbers', async ({ page }) => {
  const stamp = Date.now().toString().slice(-6);
  const paid = await approved(`Fees Paid ${stamp}`);
  const unpaid = await approved(`Fees Unpaid ${stamp}`);
  for (const m of [paid, unpaid]) await addFees(api, m.member.id);
  paid.member = (await api.get(`/participants/${paid.participantId}`)).member;
  for (const bill of paid.member.payments) {
    await api.post(`/members/${paid.member.id}/payments/${bill.id}/record`, { receiptNo: `FEE-${stamp}`, paymentMethod: 'Cash' });
  }

  const errors = await openFees(page);
  await page.getByRole('button', { name: 'Payment status' }).click();
  const dialog = page.getByTestId('payment-status-dialog');
  await dialog.getByLabel('Search member').fill(stamp);
  const rows = dialog.getByTestId('payment-status-table').locator('tbody tr');
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: paid.name })).toContainText('Paid');
  await expect(rows.filter({ hasText: paid.name })).toContainText(/admin/i);
  await expect(rows.filter({ hasText: unpaid.name })).toContainText('Not paid');
  await expect(dialog.getByTestId('ps-count-paid')).toContainText('1');
  await expect(dialog.getByTestId('ps-count-notPaid')).toContainText('1');

  const analytics = await api.get('/dashboard/analytics');
  const all = await api.get('/fees/payment-status?status=Unpaid&pageSize=1');
  expect(analytics.fees.unpaidCount).toBe(all.total);

  await page.goto('/dashboard');
  await expect(page.getByTestId('dash-unpaid-count')).toHaveText(String(all.total));
  await expect(page.getByTestId('dash-ending')).toBeVisible();
  await page.getByTestId('dash-unpaid').getByRole('button', { name: 'View all' }).click();
  await expect(page.getByTestId('payment-status-dialog').getByTestId('ps-total')).toHaveText(`${all.total} rows`);
  expectNoConsoleErrors(errors);
});

test('FEES-4: Life Membership: request, warning and reason for too few years, grant bills nothing, the fee is added once; decline', async ({ page }) => {
  await setFee(api, 'LifeMember', 25000, null);
  const stamp = Date.now().toString().slice(-6);
  const young = await approved(`Fees Life ${stamp}`);
  const refused = await approved(`Fees Declined ${stamp}`);
  const errors = await openAs(page, token);

  await page.goto(`/participants/${young.participantId}?tab=membership`);
  const card = page.getByTestId('life-membership-card');
  await expect(card.getByTestId('life-years')).toContainText('Years completed: 0');
  await card.getByRole('button', { name: 'Life Membership request' }).click();
  await expect(card).toContainText('is pending');
  await expect(card).toContainText('Enter a reason to grant anyway.');
  await expect(card.getByRole('button', { name: 'Grant Life Membership' })).toBeDisabled();

  await page.goto('/dashboard');
  await expect(page.getByTestId('dash-life-requests')).toContainText(young.name);

  await page.goto(`/participants/${young.participantId}?tab=membership`);
  await card.getByLabel(/Reason/).fill('Founding member, paper records seen');
  await card.getByRole('button', { name: 'Grant Life Membership' }).click();
  await expect(card).toContainText('Life Member. No yearly chamber fee.');
  await expect(card.getByTestId('life-history')).toContainText('Founding member, paper records seen', { ignoreCase: true });
  const granted = (await api.get(`/participants/${young.participantId}`)).member;
  expect(granted.payments).toHaveLength(0);
  await addFees(api, granted.id, ['LifeMemberEntranceFee']);
  await expect(addFees(api, granted.id, ['LifeMemberEntranceFee'])).rejects.toThrow(/409|already/);
  const after = (await api.get(`/participants/${young.participantId}`)).member;
  const bills = after.payments.filter((b) => (b.type ?? b.paymentType) === 'LifeMemberEntranceFee');
  expect(bills).toHaveLength(1);
  expect(Number(bills[0].amount)).toBe(25000);

  await page.goto(`/participants/${refused.participantId}?tab=membership`);
  await card.getByRole('button', { name: 'Life Membership request' }).click();
  await card.getByLabel(/Reason/).fill('Not enough years yet');
  await card.getByRole('button', { name: 'Decline' }).click();
  await expect(card.getByTestId('life-history')).toContainText('Declined');
  await expect(card.getByTestId('life-history')).toContainText('Not enough years yet', { ignoreCase: true });
  expectNoConsoleErrors(errors);
});
