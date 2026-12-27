import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, feeLine, login, openAs, randomNic, screen, setFee } from './helpers.js';

// No bill is created automatically: an administrator adds each fee on Billing & Ledger (amount from the Fees screen),
// can remove a pending one with a reason, and the Dashboard lists members whose renewal nobody recorded.

let token;
let api;
const before = {};
const CODES = ['IndividualNormal', 'Corporate', 'YouthBusinessClub', 'LifeMember'];
const stamp = () => `${Date.now()}`.slice(-7);
const lkr = (n) => `LKR ${Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  for (const code of CODES) before[code] = await feeLine(api, code);
  await setFee(api, 'Corporate', 10000, 4000);
  await setFee(api, 'YouthBusinessClub', 1100, 600);
  await setFee(api, 'LifeMember', 25000, null);
});

test.afterAll(async () => {
  for (const code of CODES) await setFee(api, code, before[code].entranceFee ?? 0, before[code].yearlyFee ?? 0);
});

async function approved(name, category = 'Corporate') {
  const { appId, participantId } = await draftApplication(api, { category, name });
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'Manual fee e2e' });
  await screen(api, appId);
  for (const stageName of ['Committee', 'Board']) {
    await api.post(`/membership-applications/${appId}/decision`, { stage: stageName, decision: 'Approved', meetingNo: 'MF-1', overrideReason: 'Manual fee e2e' });
  }
  const p = await api.get(`/participants/${participantId}`);
  return { participantId, name, id: p.member.id, memberNo: p.member.membershipNo };
}

const ledger = async (m) => (await api.get(`/participants/${m.participantId}`)).member.payments;
const dialogOf = (page) => page.getByTestId('add-fee-dialog');

async function addThroughDialog(page, type, amount, year) {
  await page.getByTestId('add-fee').click();
  const dialog = dialogOf(page);
  await dialog.locator('#add-fee-type').selectOption(type);
  if (year) await dialog.locator('#add-fee-year').fill(String(year)); // Release 1.1: an entrance fee starts on the join year
  await expect(dialog.getByTestId('add-fee-amount')).toHaveText(lkr(amount));
  await expect(dialog.locator('input[type="number"]')).toHaveCount(1); // the year only: the amount cannot be typed
  await dialog.getByTestId('add-fee-save').click();
  await expect(dialog).toHaveCount(0);
}

/** Turns the Renewals overdue pager until the member's row is shown. */
async function overdueRow(page, name) {
  const block = page.getByTestId('renewals-overdue');
  await expect(block).toBeVisible();
  const row = block.locator('tbody tr').filter({ hasText: name });
  const size = block.getByLabel('Per page');
  if (await size.count()) await size.selectOption('20');
  const next = block.getByRole('button', { name: 'Next page' });
  while (!(await row.count()) && (await next.count()) && (await next.getAttribute('aria-disabled')) !== 'true') await next.click();
  return row;
}

async function alertsTab(page) {
  await page.goto('/');
  await page.getByTestId('dashboard-tab-alerts').click();
  await expect(page.getByTestId('renewals-overdue')).toBeVisible();
}

test('MF-1: a new member has an empty ledger; every fee is added by hand at the Settings amount', async ({ page }) => {
  const m = await approved(`Manual ${stamp()}`);
  const errors = await openAs(page, token);
  await page.goto(`/participants/${m.participantId}?tab=billing`);
  await expect(page.getByTestId('ledger-empty')).toBeVisible();

  await addThroughDialog(page, 'EntranceFee', 10000);
  await addThroughDialog(page, 'AnnualFee', 4000);

  // A second time: refused, with a link to the record.
  await page.getByTestId('add-fee').click();
  await dialogOf(page).locator('#add-fee-type').selectOption('AnnualFee');
  // This year is billed, so the next one is offered; asking for this year again is refused.
  await expect(dialogOf(page).locator('#add-fee-year')).toHaveValue(String(new Date().getFullYear() + 1));
  await dialogOf(page).locator('#add-fee-year').fill(String(new Date().getFullYear()));
  await expect(dialogOf(page).getByTestId('add-fee-duplicate')).toContainText('already in the ledger');
  await expect(dialogOf(page).getByTestId('add-fee-save')).toBeDisabled();
  await dialogOf(page).getByRole('button', { name: 'Show the existing record' }).click();
  await expect(dialogOf(page)).toHaveCount(0);

  // A changed setting applies to the next bill only.
  await setFee(api, 'Corporate', 10000, 4500);
  await page.reload();
  await page.getByTestId('add-fee').click();
  await dialogOf(page).locator('#add-fee-type').selectOption('AnnualFee');
  await dialogOf(page).locator('#add-fee-year').fill(String(new Date().getFullYear() + 1));
  await expect(dialogOf(page).getByTestId('add-fee-amount')).toHaveText(lkr(4500));
  await dialogOf(page).getByTestId('add-fee-save').click();
  await expect(dialogOf(page)).toHaveCount(0);
  const amounts = (await ledger(m)).filter((p) => p.type === 'AnnualFee').map((p) => Number(p.amount)).sort();
  expect(amounts).toEqual([4000, 4500]);
  await setFee(api, 'Corporate', 10000, 4000);

  // Record payment settles the pending bill of the same fee; no second record appears.
  await page.getByTestId('record-payment').click();
  await page.getByLabel('Fee type').selectOption('EntranceFee');
  await page.getByLabel('Amount received').fill('10000');
  await page.getByLabel('Receipt / Voucher No').fill(`MF-R-${stamp()}`);
  await page.getByRole('button', { name: 'Save payment' }).click();
  await expect.poll(async () => (await ledger(m)).filter((p) => p.status === 'Paid').map((p) => p.type)).toEqual(['EntranceFee']);
  expect(await ledger(m)).toHaveLength(3);
  expectNoConsoleErrors(errors);
});

test('MF-2: club fees for a person; a pending record is removed with a reason; Mark Paid and Record payment still work', async ({ page }) => {
  const name = `Manual Youth ${stamp()}`;
  await setFee(api, 'IndividualNormal', 2000, 1500);
  const person = await api.post('/participants/individuals', { existingMember: true, displayName: name, nic: randomNic(), mobile: '0771234567', dateOfBirth: '2000-01-01', gender: 'Female', district: 'Ratnapura' });
  const next = new Date(Date.now() + 200 * 86400000).toISOString().slice(0, 10);
  const saved = await api.post(`/participants/${person.id}/existing-member`, { memberSince: '2015-06-06', category: 'IndividualNormal', nomineeName: 'Kamala Perera', nomineeRelationship: 'Mother', nomineeContact: '0712223334', validUntil: next });
  const m = { participantId: person.id, id: saved.memberId };
  await api.post(`/participants/${m.participantId}/wing-enrollments`, { wingType: 'YouthBusinessClub', enrolledDate: new Date().toISOString().slice(0, 10) });
  expect(await ledger(m)).toHaveLength(0);

  const errors = await openAs(page, token);
  await page.goto(`/participants/${m.participantId}?tab=billing`);
  await addThroughDialog(page, 'YouthBusinessClubEntranceFee', 1100, new Date().getFullYear());
  await addThroughDialog(page, 'YouthBusinessClubSubscription', 600);
  await addThroughDialog(page, 'EntranceFee', 2000, new Date().getFullYear());

  // Remove the club subscription: a reason is required.
  await page.getByRole('button', { name: /^Remove Youth.*Subscription/i }).click();
  const confirm = page.getByTestId('app-dialog');
  await confirm.getByTestId('app-dialog-confirm').click();
  await expect(confirm).toBeVisible();
  await confirm.getByTestId('app-dialog-reason').fill('Added by mistake');
  await confirm.getByTestId('app-dialog-confirm').click();
  await expect(page.getByRole('status').filter({ hasText: 'removed from the ledger' })).toHaveCount(1);
  await expect.poll(async () => (await ledger(m)).length).toBe(2);

  // Mark Paid.
  await page.getByRole('button', { name: 'Mark Paid' }).first().click();
  await page.getByPlaceholder('e.g. REC-2026-0091').fill(`MF-${stamp()}`);
  await page.getByRole('button', { name: 'Confirm Settlement' }).click();
  await expect.poll(async () => (await ledger(m)).filter((p) => p.status === 'Paid').length).toBe(1);

  // A paper-file member's other pending bill is settled the same way (their "Record payment" adds a historical one).
  await page.getByRole('button', { name: 'Mark Paid' }).first().click();
  await page.getByPlaceholder('e.g. REC-2026-0091').fill(`MF-2-${stamp()}`);
  await page.getByRole('button', { name: 'Confirm Settlement' }).click();
  await expect.poll(async () => (await ledger(m)).filter((p) => p.status === 'Paid').length).toBe(2);
  expect(await ledger(m)).toHaveLength(2);
  await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0); // paid records cannot be removed
  expectNoConsoleErrors(errors);
});

test('MF-3: Life Membership: no bill on grant; the one fee is added by hand; no yearly fee', async ({ page }) => {
  const m = await approved(`Manual Life ${stamp()}`);
  const asked = await api.post(`/participants/${m.participantId}/life-membership/requests`, {});
  await api.post(`/life-membership/requests/${asked.id}/grant`, { reason: 'Manual fee e2e' });
  expect(await ledger(m)).toHaveLength(0);

  const errors = await openAs(page, token);
  await page.goto(`/participants/${m.participantId}?tab=billing`);
  await page.getByTestId('add-fee').click();
  await expect(dialogOf(page)).toContainText('Life Members pay no yearly membership or Life Members Wing fee.');
  await dialogOf(page).getByRole('button', { name: 'Cancel' }).click();
  await addThroughDialog(page, 'LifeMemberEntranceFee', 25000);
  await expect(api.post(`/members/${m.id}/fees`, { type: 'AnnualFee' })).rejects.toThrow(/400/);
  expectNoConsoleErrors(errors);
});

test('MF-4: an unpaid renewal is on the Dashboard until it is paid; the row opens Add fee; counts agree', async ({ page }) => {
  const name = `Manual Lapsed ${stamp()}`;
  const p = await api.post('/participants/individuals', { existingMember: true, displayName: name, nic: randomNic(), mobile: '0771234567' });
  const lapsed = new Date(Date.now() - 20 * 86400000).toISOString().slice(0, 10);
  const saved = await api.post(`/participants/${p.id}/existing-member`, { memberSince: '2006-06-06', category: 'IndividualNormal', nomineeName: 'Kamala Perera', nomineeRelationship: 'Mother', nomineeContact: '0712223334', validUntil: lapsed });
  await api.post('/members/evaluate-lifecycle');
  const m = { participantId: p.id, id: saved.memberId };
  expect(await ledger(m)).toHaveLength(0);

  const analytics = await api.get('/dashboard/analytics');
  const list = analytics.alerts.renewalsOverdue;
  expect(list.map((r) => r.participantId)).toContain(p.id);
  expect((await api.get('/fees/payment-status?status=NoRenewal&pageSize=1')).total).toBe(list.length);

  const errors = await openAs(page, token);
  await page.goto('/');
  await expect(page.getByTestId('dash-renewals-count')).toHaveText(String(list.length));
  await alertsTab(page);
  await expect(page.getByTestId('renewals-overdue')).toContainText(`Renewals overdue: ${list.length}`);
  let row = await overdueRow(page, name);
  await expect(row).toHaveCount(1);
  await row.getByTestId('overdue-add-fee').click();
  await expect(page).toHaveURL(new RegExp(`/participants/${p.id}\\?tab=billing`));
  const dialog = dialogOf(page);
  await dialog.locator('#add-fee-type').selectOption('AnnualFee');
  await dialog.getByTestId('add-fee-save').click();
  await expect(dialog).toHaveCount(0);

  // Still overdue while unpaid; gone once the payment renews the membership.
  await alertsTab(page);
  await expect(await overdueRow(page, name)).toHaveCount(1);
  const [bill] = await ledger(m);
  await api.post(`/members/${m.id}/payments/${bill.id}/record`, { receiptNo: `MF-${stamp()}`, paymentMethod: 'Cash' });
  await alertsTab(page);
  row = await overdueRow(page, name);
  await expect(row).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('MF-5: the renewal notice window is a saved setting that drives Subscriptions ending soon', async () => {
  const original = (await api.get('/settings/Lifecycle')).value;
  const m = await approved(`Manual Window ${stamp()}`);
  const valid = (await api.get(`/participants/${m.participantId}`)).member.validUntil.slice(0, 10);
  const left = Math.round((Date.parse(valid) - Date.parse(new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10))) / 86400000);
  const listed = async () => (await api.get('/dashboard/analytics')).fees.endingSoon.some((r) => r.memberId === m.id);
  for (const days of [30, 365]) {
    await api.put('/settings/Lifecycle', { value: { ...original, expiryAlertDays: days }, reason: 'Manual fee e2e window' });
    expect(await listed()).toBe(left <= days);
  }
  await api.put('/settings/Lifecycle', { value: original, reason: 'Manual fee e2e window: restore' });
});

for (const theme of ['light', 'dark']) {
  test(`MF-6: Add fee and Renewals overdue at 390 px, ${theme}: no overflow`, async ({ page }) => {
    const m = await approved(`Manual Narrow ${theme} ${stamp()}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    const errors = await openAs(page, token);
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await page.goto(`/participants/${m.participantId}?tab=billing&addFee=1`);
    await expect(dialogOf(page).getByTestId('add-fee-form')).toBeVisible();
    const box = await dialogOf(page).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
    await page.keyboard.press('Escape');
    expect(await fits()).toBeLessThanOrEqual(0);
    await alertsTab(page);
    expect(await fits()).toBeLessThanOrEqual(0);
    expectNoConsoleErrors(errors);
  });
}
