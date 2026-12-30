import { test, expect } from '@playwright/test';
import { YEAR, addFees, apiClient, draftApplication, expectNoConsoleErrors, feeLine, login, openAs, randomNic, screen, setFee } from './helpers.js';

// The Fee Matrix Active / Inactive switch, the Life Member rule, locked bill amounts, ledger statuses and the club fee
// dues on the Wings tab.

let token;
let api;
const before = {};
const CODES = ['IndividualNormal', 'YouthBusinessClub', 'WomensWing', 'DifferentlyAbledNetwork', 'LifeMember'];
const stamp = () => `${Date.now()}`.slice(-7);
const lkr = (n) => `LKR ${Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  for (const code of CODES) before[code] = await feeLine(api, code);
  await setFee(api, 'IndividualNormal', 2000, 1500);
  await setFee(api, 'YouthBusinessClub', 1100, 600);
  await setFee(api, 'WomensWing', 800, 400);
  await setFee(api, 'DifferentlyAbledNetwork', 300, 200);
  await setFee(api, 'LifeMember', 25000, null);
});

test.afterAll(async () => {
  for (const code of CODES) {
    await setFee(api, code, before[code].entranceFee ?? 0, before[code].yearlyFee ?? 0);
    await api.put(`/fees/${code}`, { entranceActive: true, yearlyActive: true });
  }
});

/** A paper-file Individual member (still valid) in the given clubs; no bill. */
async function person(label, ...clubs) {
  const name = `${label} ${stamp()}`;
  const p = await api.post('/participants/individuals', { existingMember: true, displayName: name, nic: randomNic(), mobile: '0771234567', dateOfBirth: '2000-01-01', gender: 'Female', district: 'Ratnapura' });
  const saved = await api.post(`/participants/${p.id}/existing-member`, { memberSince: '2015-06-06', category: 'IndividualNormal', nomineeName: 'Kamala Perera', nomineeRelationship: 'Mother', nomineeContact: '0712223334', validUntil: day(200) });
  for (const wingType of clubs) await api.post(`/participants/${p.id}/wing-enrollments`, { wingType, enrolledDate: day(0) });
  return { participantId: p.id, id: saved.memberId, name };
}

const ledger = async (m) => (await api.get(`/participants/${m.participantId}`)).member.payments;
const options = (page) => page.getByTestId('add-fee-dialog').locator('#add-fee-type option');

async function openFees(page) {
  await page.goto('/admin/settings');
  await page.getByTestId('admin-tab-fees').click();
  await expect(page.getByTestId('fees-panel')).toBeVisible();
}

test('FA-1: every row has its switches; switching off saves, is in the history and takes the fees out of Add fee', async ({ page }) => {
  const m = await person('Switch', 'DifferentlyAbledNetwork');
  const errors = await openAs(page, token);
  await openFees(page);
  const panel = page.getByTestId('fees-panel');
  await expect(panel.getByRole('switch')).toHaveCount(13); // two per row, one for the Life Members Wing
  await expect(panel).not.toContainText(/Monthly|Quarterly/);

  const name = 'Differently-Abled Business Network';
  const row = page.getByTestId('fee-row-DifferentlyAbledNetwork');
  const toggle = row.getByRole('switch', { name: `Entrance fee active: ${name}` });
  const yearly = row.getByRole('switch', { name: `Yearly subscription active: ${name}` });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await expect(yearly).toHaveAttribute('aria-checked', 'true');
  await yearly.click();
  await expect(yearly).toHaveAttribute('aria-checked', 'false');
  await expect(row.getByText('Inactive - not charged')).toHaveCount(2);
  await expect(row).toContainText('300');

  await page.getByRole('button', { name: 'Change history' }).click();
  const first = page.getByTestId('fee-history-row').first();
  await expect(first).toContainText(name);
  await expect(first).toContainText('Yearly subscription: Active -> Inactive');
  await expect(page.getByTestId('fee-history-row').nth(1)).toContainText('Entrance fee: Active -> Inactive');
  await expect(first).toContainText(/\d{2}\/\d{2}\/\d{4}.*by .+/);
  await page.keyboard.press('Escape');

  await page.goto(`/participants/${m.participantId}?tab=billing&addFee=1`);
  await expect(page.getByTestId('add-fee-form')).toBeVisible();
  await expect(options(page).filter({ hasText: 'Differently-Abled' })).toHaveCount(0);
  await expect(options(page).filter({ hasText: 'Chamber annual' })).toHaveCount(1);
  await expect(api.post(`/members/${m.id}/fees`, { type: 'DifferentlyAbledNetworkSubscription', year: YEAR })).rejects.toThrow(/switched off in Settings/);

  // Back on from the Edit dialog, with a reason.
  await openFees(page);
  await page.getByRole('button', { name: `Edit ${name}` }).click();
  const dialog = page.getByTestId('fee-edit-dialog');
  await dialog.getByRole('checkbox', { name: 'Entrance fee active' }).check();
  await dialog.getByRole('checkbox', { name: 'Yearly subscription active' }).check();
  await dialog.getByLabel('Reason (optional)').fill('Charged again');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await page.goto(`/participants/${m.participantId}?tab=billing&addFee=1`);
  await expect(options(page).filter({ hasText: 'Differently-Abled' })).toHaveCount(2);
  expectNoConsoleErrors(errors);
});

test('FA-2: a Life Member is offered another club yearly fee, not the chamber or Life Members Wing one', async ({ page }) => {
  const m = await person('Life Wing', 'WomensWing');
  const asked = await api.post(`/participants/${m.participantId}/life-membership/requests`, {});
  await api.post(`/life-membership/requests/${asked.id}/grant`, { reason: 'Fee active e2e' });
  const errors = await openAs(page, token);
  await page.goto(`/participants/${m.participantId}?tab=billing&addFee=1`);
  const dialog = page.getByTestId('add-fee-dialog');
  await expect(dialog.locator('option[value="WomensWingSubscription"]')).toBeEnabled();
  await expect(dialog.locator('option[value="WomensWingEntranceFee"]')).toBeEnabled();
  await expect(dialog.locator('option[value="AnnualFee"]')).toBeDisabled();
  await expect(dialog.locator('option[value="LifeMemberSubscription"]')).toHaveCount(0);
  await dialog.locator('#add-fee-type').selectOption('WomensWingSubscription');
  await dialog.getByTestId('add-fee-save').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('ledger-club')).toContainText("Women Entrepreneurs' Wing");
  expectNoConsoleErrors(errors);
});

test('FA-3: the ledger shows every fee with its status; a paid fee is not due; the amount is read-only', async ({ page }) => {
  const m = await person('Ledger', 'YouthBusinessClub');
  const [entrance, annual, clubEntrance, clubYearly] = await addFees(api, m.id, ['EntranceFee', 'AnnualFee', 'YouthBusinessClubEntranceFee', 'YouthBusinessClubSubscription']);
  await api.put(`/members/${m.id}/payments/${clubYearly.id}`, { dueDate: day(-9), status: 'Due' });
  await api.post(`/members/${m.id}/payments/${annual.id}/record`, { receiptNo: `FA-${stamp()}`, paymentMethod: 'Cash' });

  const errors = await openAs(page, token);
  await page.goto(`/participants/${m.participantId}?tab=billing`);
  const row = (bill) => page.locator(`[id="payment-${bill.id}"]`);
  await expect(row(entrance)).toContainText('Due');
  await expect(row(entrance)).not.toContainText('Overdue');
  await expect(row(annual)).toContainText('Paid');
  await expect(row(annual)).not.toContainText(/Due|Overdue/);
  await expect(row(annual).getByTestId('ledger-paid-on')).toContainText(/\d{2}\/\d{2}\/\d{4}/);
  await expect(row(clubYearly)).toContainText('Overdue');
  await expect(row(clubYearly).getByTestId('ledger-overdue-days')).toContainText(/\d+ days overdue/);
  await expect(row(clubEntrance).getByTestId('ledger-club')).toContainText('Youth Business Club');
  await expect(page.getByText(lkr(2000 + 1100 + 600), { exact: true })).toBeVisible(); // outstanding: not the paid annual fee
  await expect(page.locator('main, body').first()).not.toContainText(/Monthly|Quarterly/);

  await row(entrance).getByTitle('Edit billing item').click();
  const amount = page.getByLabel('Amount', { exact: true });
  await expect(amount).toHaveAttribute('readonly', '');
  await expect(amount).toHaveValue('2000');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect.poll(async () => Number((await ledger(m)).find((p) => p.id === entrance.id).amount)).toBe(2000);
  await expect(api.put(`/members/${m.id}/payments/${entrance.id}`, { amount: 1, dueDate: day(10), status: 'Due' })).rejects.toThrow(/cannot be changed/);
  expectNoConsoleErrors(errors);
});

test('FA-4: the Wings tab shows the club dues of the Unpaid and overdue list; a switched-off club is not charged', async ({ page }) => {
  const m = await person('Club Dues', 'WomensWing');
  await addFees(api, m.id, ['EntranceFee', 'WomensWingEntranceFee', 'WomensWingSubscription']);
  const analytics = await api.get('/dashboard/analytics');
  const wing = analytics.clubDues.clubs.find((c) => c.code === 'WomensWing');
  const listed = analytics.fees.unpaid.filter((r) => r.line === 'WomensWing');
  expect(wing.total).toBe(listed.reduce((sum, r) => sum + r.amountDue - r.amountPaid, 0));
  expect(wing.members).toBe(new Set(listed.map((r) => r.memberId)).size);

  const errors = await openAs(page, token);
  await page.goto('/?tab=wings');
  const card = page.getByTestId('club-dues-WomensWing');
  await expect(card.getByTestId('club-dues-members')).toHaveText(String(wing.members));
  await expect(card.getByTestId('club-dues-total')).toHaveText(lkr(wing.total));
  const list = page.getByTestId('club-dues-list');
  await list.getByLabel('Filter by club').selectOption('WomensWing');
  const count = analytics.clubDues.rows.filter((r) => r.club === 'WomensWing').length;
  await expect(list).toContainText(`Club fees unpaid / overdue: ${count}`);
  await expect(list.locator('tbody tr')).toHaveCount(Math.min(5, count));
  await expect(list.locator('tbody tr').first()).toContainText("Women Entrepreneurs' Wing");

  await api.put('/fees/DifferentlyAbledNetwork', { entranceActive: false, yearlyActive: false });
  await page.reload();
  await expect(page.getByTestId('club-dues-DifferentlyAbledNetwork')).toContainText('Fee not charged');
  await api.put('/fees/DifferentlyAbledNetwork', { entranceActive: true, yearlyActive: true });

  await page.reload();
  await list.getByLabel('Filter by club').selectOption('WomensWing');
  await list.getByLabel('Per page').selectOption('20').catch(() => {}); // no page size control for a short list
  await list.locator('tbody tr').filter({ hasText: m.name }).first().getByTestId('club-dues-add-fee').click();
  await expect(page).toHaveURL(new RegExp(`/participants/${m.participantId}\\?tab=billing`));
  await expect(page.getByTestId('add-fee-dialog')).toBeVisible();
  expectNoConsoleErrors(errors);
});

for (const theme of ['light', 'dark']) {
  test(`FA-5: Fee Matrix and Wings tab at 390 px, ${theme}: no overflow`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    const errors = await openAs(page, token);
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await openFees(page);
    await expect(page.getByTestId('fees-panel').getByRole('switch').first()).toBeVisible();
    expect(await fits()).toBeLessThanOrEqual(0);
    await page.goto('/?tab=wings');
    await expect(page.getByTestId('club-dues-list')).toBeVisible();
    expect(await fits()).toBeLessThanOrEqual(0);
    expectNoConsoleErrors(errors);
  });
}
