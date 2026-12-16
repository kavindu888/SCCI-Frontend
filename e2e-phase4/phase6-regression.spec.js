import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, YEAR, fillFeeApproval } from './helpers.js';

// P6-14: one regression pass over the four Release 1 screens (Dashboard, New Intake, Applications, Admin Settings),
// with zero console errors. Throwaway database only (see playwright.config.js).

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const progress = (page) => page.getByRole('list', { name: 'Application progress' });
const status = (page) => page.getByText('Current status:').locator('..');

test('P6-14 regression: Dashboard tabs, Intake to Approved, participant detail from both lists, Admin Settings', async ({ page }) => {
  test.setTimeout(300_000);
  const errors = await openAs(page, token);
  const stamp = Date.now().toString().slice(-6);

  // 1. Dashboard: every tab shows the API's numbers.
  const a = await api.get('/dashboard/analytics');
  await page.goto('/');
  await expect(page.getByTestId('kpi-chamber-roll').getByTestId('value')).toHaveText(String(a.kpis.chamberRoll));
  await page.getByTestId('dashboard-tab-sectors').click();
  await expect(page.getByTestId('cross-total')).toHaveText(String(a.crossTab.total));
  await page.getByTestId('dashboard-tab-wings').click();
  await expect(page.getByTestId('club-card-YouthBusinessClub').getByTestId('count')).toHaveText(
    String(a.clubs.find((c) => c.code === 'YouthBusinessClub').total));
  await page.getByTestId('dashboard-tab-alerts').click();
  await expect(page.getByTestId('alert-urgent').getByTestId('count')).toHaveText(String(a.alerts.grace + a.alerts.arrears));
  await page.getByTestId('dashboard-tab-templates').click();
  await expect(page.getByTestId('download-assoc-xlsx')).toBeVisible();

  // 2. New Intake opens; an applicant goes Submit -> Committee -> Board -> Approved in the application screen.
  await page.goto('/intake/new');
  await expect(page.getByRole('heading').first()).toBeVisible();
  const { appId, participantId, name } = await draftApplication(api, { name: `Regression Co ${stamp}` });
  await page.goto(`/applications/${appId}`);
  await progress(page).getByRole('button', { name: /Eligibility & submit/ }).click();
  await expect(page.getByTestId('eligibility-checks')).toContainText('All eligibility rules are met.');
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await page.getByTestId('eligibility-decision').getByRole('button', { name: 'Record Eligibility decision' }).click();
  await expect(status(page)).toContainText('Under review');
  await page.getByTestId('committee-decision').getByRole('button', { name: 'Record Committee decision' }).click();
  await expect(status(page)).toContainText('Committee approved');
  await page.getByTestId('board-decision').getByLabel('Meeting reference').fill(`BOD ${stamp}`);
  await page.getByTestId('board-decision').getByRole('button', { name: 'Record Board decision' }).click();
  await expect(page.getByTestId('approved-summary').first()).toContainText(new RegExp(`Member SCCI-M-${YEAR}-\\d{4} created`));
  await page.goto('/');
  await expect(page.getByTestId('kpi-chamber-roll').getByTestId('value')).toHaveText(String(a.kpis.chamberRoll + 1));

  // 3. Applications: participant detail opens from the Active and the Deactivated list.
  const list = page.getByTestId('participant-results-list');
  const searchBox = page.getByPlaceholder(/Search by Name, NIC/);
  await page.goto('/participants');
  await searchBox.fill(name);
  await list.getByRole('listitem').filter({ hasText: name }).getByRole('link', { name: 'Open' }).click();
  await expect(page).toHaveURL(new RegExp(`/participants/${participantId}$`));
  await expect(page.getByRole('heading', { name })).toBeVisible();

  const gone = await draftApplication(api, { name: `Regression Gone ${stamp}` });
  await api.patch(`/participants/${gone.participantId}/status`, { isActive: false });
  await page.goto('/participants?status=inactive');
  await expect(page.getByRole('heading', { name: 'Deactivated Accounts' })).toBeVisible();
  await searchBox.fill(gone.name);
  await list.getByRole('listitem').filter({ hasText: gone.name }).getByRole('link', { name: 'Open' }).click();
  await expect(page).toHaveURL(new RegExp(`/participants/${gone.participantId}$`));
  await expect(page.getByRole('heading', { name: gone.name })).toBeVisible();

  // 4. Admin Settings: each tab saves and the value is there after a reload.
  const openSettings = async (tab) => {
    await page.goto('/admin/settings');
    await page.getByRole('button', { name: tab }).click();
  };
  const saveSection = async (section, title, label, value) => {
    const panel = page.getByTestId(`settings-panel-${section}`);
    await panel.getByLabel(label, { exact: true }).fill(String(value));
    await panel.getByLabel(/Reason for the change/).fill('P6 regression');
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status').filter({ hasText: `${title} saved.` })).toHaveCount(1);
  };
  const reloadAndCheck = async (tab, section, label, value) => {
    await page.reload();
    await page.getByRole('button', { name: tab }).click();
    await expect(page.getByTestId(`settings-panel-${section}`).getByLabel(label, { exact: true })).toHaveValue(String(value));
  };
  const originals = {};
  for (const s of ['Chamber', 'Signatories', 'Lifecycle', 'Scale']) originals[s] = (await api.get(`/settings/${s}`)).value;

  try {
    // Admin profile: save, reload.
    await openSettings(/Admin Profile & Avatar/);
    await page.getByRole('button', { name: 'Save Profile Changes' }).click();
    await expect(page.getByText('Administrator profile updated successfully')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Save Profile Changes' })).toBeVisible();

    // Password & security: the form is there (changing the test admin's password is covered by global-setup).
    await openSettings(/Password & Security Hub/);
    await expect(page.getByText('Current Administrative Password *')).toBeVisible();

    // Chamber details and signatories.
    await openSettings(/Chamber Institutional Info/);
    await saveSection('Chamber', 'Chamber details', 'Hotline', `0452${stamp}`);
    await reloadAndCheck(/Chamber Institutional Info/, 'Chamber', 'Hotline', `0452${stamp}`);
    await page.getByRole('button', { name: /Signatures & Chamber Seal/ }).click();
    await page.getByTestId('settings-panel-Signatories').getByLabel('Title (signatory 2)', { exact: true }).fill('Treasurer');
    await saveSection('Signatories', 'Signatories and seal', 'Name (signatory 2)', `T. Treasurer ${stamp}`);
    await reloadAndCheck(/Signatures & Chamber Seal/, 'Signatories', 'Name (signatory 2)', `T. Treasurer ${stamp}`);

    // Fees: a saved amount is still there after a reload.
    await openSettings(/Fee Matrix/);
    await page.getByRole('button', { name: 'Edit Association' }).click();
    await page.getByLabel('Entrance fee (one time)').fill('2100');
    await page.getByRole('spinbutton', { name: 'Yearly subscription' }).fill('1100');
    await fillFeeApproval(page.getByTestId('fee-edit-dialog'), 'Regression fee edit');
    await page.getByTestId('fee-edit-dialog').getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Association saved.' })).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: /Fee Matrix/ }).click();
    await expect(page.getByTestId('fee-row-Association')).toContainText('2,100');

    // Enterprise scale: the "to be confirmed" flag (no business changes tier); preview, then confirm.
    await openSettings(/Enterprise Scale Thresholds/);
    const scale = page.getByTestId('settings-panel-Scale');
    const flag = scale.getByLabel(/national SME framework defaults/);
    const wasChecked = await flag.isChecked();
    await flag.setChecked(!wasChecked);
    await scale.getByRole('button', { name: 'Preview impact' }).click();
    const scaleReason = scale.getByLabel(/Reason for the change/);
    if (await scaleReason.count()) await scaleReason.fill('P6 regression');
    await scale.getByRole('button', { name: 'Confirm and save' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Enterprise Scale saved.' })).toHaveCount(1);
    await page.reload();
    await page.getByRole('button', { name: /Enterprise Scale Thresholds/ }).click();
    if (wasChecked) await expect(page.getByTestId('settings-panel-Scale').getByLabel(/national SME framework defaults/)).not.toBeChecked();
    else await expect(page.getByTestId('settings-panel-Scale').getByLabel(/national SME framework defaults/)).toBeChecked();

    // Policies: the expiry alert window (Membership lifecycle).
    await openSettings(/Policies & DB Maintenance/);
    const days = originals.Lifecycle.expiryAlertDays === 45 ? 46 : 45;
    await saveSection('Lifecycle', 'Membership lifecycle', 'Renewal notice window (days before valid-until)', days);
    await reloadAndCheck(/Policies & DB Maintenance/, 'Lifecycle', 'Renewal notice window (days before valid-until)', days);

    // User accounts: the list loads with the administrator.
    await openSettings(/User Accounts & Roles/);
    await expect(page.getByRole('row').filter({ hasText: 'Administrator' }).first()).toContainText('Active');
  } finally {
    for (const s of ['Chamber', 'Signatories', 'Lifecycle', 'Scale']) {
      const current = await api.get(`/settings/${s}`);
      await api.put(`/settings/${s}`, { value: originals[s], reason: 'P6 regression: restore', version: current.version });
    }
  }
  expectNoConsoleErrors(errors);
});
