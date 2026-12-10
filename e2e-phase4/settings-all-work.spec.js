import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, YEAR } from './helpers.js';

// Every Admin Settings card: change a value on screen, Save, reload the page, see the value and the history entry.
// Each test puts the original value back.

let token;
let api;
const original = {};
const SECTIONS = ['Chamber', 'Signatories', 'Membership', 'Lifecycle', 'YouthClub', 'Alerts', 'Scale'];

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  for (const s of SECTIONS) original[s] = (await api.get(`/settings/${s}`)).value;
});

test.afterAll(async () => {
  for (const s of SECTIONS) await api.put(`/settings/${s}`, { value: original[s], reason: 'All-work e2e: restore' });
});

async function open(page, tab) {
  await page.goto('/admin/settings');
  await page.getByTestId(`admin-tab-${tab}`).click();
}

/** change(panel) edits the form; check(panel) asserts the new value; lines = text the history entry must show. */
async function roundTrip(page, { tab, section, change, check, lines, confirm = false }) {
  await open(page, tab);
  const panel = page.getByTestId(`settings-panel-${section}`);
  const before = (await api.get(`/settings/${section}`)).version;
  await change(panel);
  const reason = `All-work ${section} ${Date.now()}`;
  await panel.getByLabel(/Reason for the change/).fill(reason);
  await expect(panel.getByTestId(`settings-unsaved-${section}`)).toBeVisible();
  if (confirm) await panel.getByRole('button', { name: 'Preview impact' }).click();
  await panel.getByRole('button', { name: confirm ? 'Confirm and save' : 'Save', exact: true }).click();
  await expect(panel.getByTestId(`settings-save-success-${section}`)).toContainText(`version ${before + 1}`);
  await expect(panel.getByTestId(`settings-last-changed-${section}`)).toContainText(`(version ${before + 1})`);

  await page.reload();
  await page.getByTestId(`admin-tab-${tab}`).click();
  await check(panel);
  await panel.getByRole('button', { name: 'Change history' }).click();
  const entry = panel.getByTestId(`settings-history-${section}`).locator('li').filter({ hasText: reason }).first();
  await expect(entry).toBeVisible();
  for (const line of lines) await expect(entry).toContainText(line);
}

const number = (label, value) => ({
  change: (p) => p.getByLabel(label).fill(String(value)),
  check: (p) => expect(p.getByLabel(label)).toHaveValue(String(value)),
});

test('Youth Club: the reported case (40 -> 25, alert 180 -> 90, "by admin") saves and shows in the history', async ({ page }) => {
  await api.put('/settings/YouthClub', { value: { ...original.YouthClub, maxAge: 40, nearAgeOutAlertDays: 180 }, reason: 'All-work e2e start' });
  const errors = await openAs(page, token);
  await open(page, 'policy');
  const panel = page.getByTestId('settings-panel-YouthClub');
  const before = (await api.get('/settings/YouthClub')).version;
  await panel.getByLabel('Maximum age').fill('25');
  await panel.getByLabel('Alert before age-out (days)').fill('90');
  await panel.getByLabel(/Reason for the change/).fill('by admin');
  await panel.getByRole('button', { name: 'Preview impact' }).click();
  const preview = panel.getByTestId('settings-preview-YouthClub');
  await expect(preview).toContainText('Maximum age: 40 → 25');
  await expect(preview).toContainText('Alert before age-out (days): 180 → 90');
  await expect(preview).not.toContainText('maxAge');
  await panel.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(panel.getByTestId('settings-save-success-YouthClub')).toContainText(`Youth Club saved (version ${before + 1}).`);
  await expect(panel.getByTestId('settings-last-changed-YouthClub')).toContainText(/on \d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} (AM|PM)/);
  await panel.getByRole('button', { name: 'Change history' }).click();
  const first = panel.getByTestId('settings-history-YouthClub').locator('li').first();
  await expect(first).toContainText(`Version ${before + 1}`);
  await expect(first).toContainText('Reason: by admin');
  await expect(first).toContainText('Maximum age: 40 → 25');
  await page.reload();
  await page.getByTestId('admin-tab-policy').click();
  await expect(panel.getByLabel('Maximum age')).toHaveValue('25');
  await expect(panel.getByLabel('Alert before age-out (days)')).toHaveValue('90');
  expectNoConsoleErrors(errors);
});

test('A failed save shows the real message in red next to Save', async ({ page }) => {
  await openAs(page, token);
  await open(page, 'policy');
  const panel = page.getByTestId('settings-panel-YouthClub');
  await panel.getByLabel('Maximum age').fill('12');
  await panel.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(panel.getByTestId('settings-save-error-YouthClub')).toContainText('Maximum age must be between 15 and 80.');

  // The server refuses (here: faked 500) - never silent.
  await page.route('**/api/settings/YouthClub', (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: { name: 'ServerError', message: 'The database is not reachable.' } }) })
      : route.continue());
  await panel.getByLabel('Maximum age').fill('33');
  await panel.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(panel.getByTestId('settings-save-error-YouthClub')).toContainText('The database is not reachable.');
});

test('Membership: validity, life years and the districts wording', async ({ page }) => {
  const errors = await openAs(page, token);
  await open(page, 'policy');
  const panel = page.getByTestId('settings-panel-Membership');
  await expect(panel.getByText('Districts counted as Sabaragamuwa (for the residence warning only)').first()).toBeVisible();
  await expect(panel.getByText('Applicants from other districts can still be registered. Only a warning is shown, nothing is blocked.')).toBeVisible();
  await roundTrip(page, {
    tab: 'policy', section: 'Membership',
    change: async (p) => {
      await p.getByLabel('Membership validity (years)').fill('2');
      await p.getByLabel('Years of membership before Life Membership').fill('4');
      await p.getByTestId('multiselect-sabaragamuwaDistricts').getByLabel('Colombo').check();
    },
    check: async (p) => {
      await expect(p.getByLabel('Membership validity (years)')).toHaveValue('2');
      await expect(p.getByLabel('Years of membership before Life Membership')).toHaveValue('4');
      await expect(p.getByTestId('multiselect-sabaragamuwaDistricts').getByLabel('Colombo')).toBeChecked();
    },
    lines: ['Membership validity (years)', '→ 2', 'Years of membership before Life Membership', 'Colombo'],
  });
  expectNoConsoleErrors(errors);
});

test('Lifecycle: every field saves, reloads and is in the history in words', async ({ page }) => {
  await api.put('/settings/Lifecycle', {
    value: { ...original.Lifecycle, gracePeriodDays: 90, graceKeepsMemberBenefits: true, deactivateAfterYearsUnpaid: 3, deactivationMode: 'RequireAdminConfirmation', reactivationRule: 'PayAllArrears', renewalAnchor: 'FromPreviousExpiry', expiryAlertDays: 90, annualBillingEnabled: true, allowDeleteOnlyWhenDeactivated: true },
    reason: 'All-work e2e start',
  });
  const errors = await openAs(page, token);
  await roundTrip(page, {
    tab: 'policy', section: 'Lifecycle',
    change: async (p) => {
      await p.getByLabel('Grace period after expiry (days)').fill('45');
      await p.getByLabel('Members keep their benefits during the grace period').uncheck();
      await p.getByLabel('Deactivate after unpaid years').fill('2');
      await p.getByLabel('Deactivation', { exact: true }).selectOption('Automatic');
      await p.getByLabel('Reactivation rule').selectOption('PayCurrentYearOnly');
      await p.getByLabel('A renewal runs').selectOption('FromPaymentDate');
      await p.getByLabel('Expiry alert (days before)').fill('60');
      await p.getByLabel('Bill the annual fee every year').uncheck();
      await p.getByLabel('Allow deleting a record only when it is deactivated').uncheck();
    },
    check: async (p) => {
      await expect(p.getByLabel('Grace period after expiry (days)')).toHaveValue('45');
      await expect(p.getByLabel('Members keep their benefits during the grace period')).not.toBeChecked();
      await expect(p.getByLabel('Deactivate after unpaid years')).toHaveValue('2');
      await expect(p.getByLabel('Deactivation', { exact: true })).toHaveValue('Automatic');
      await expect(p.getByLabel('Reactivation rule')).toHaveValue('PayCurrentYearOnly');
      await expect(p.getByLabel('A renewal runs')).toHaveValue('FromPaymentDate');
      await expect(p.getByLabel('Expiry alert (days before)')).toHaveValue('60');
      await expect(p.getByLabel('Bill the annual fee every year')).not.toBeChecked();
      await expect(p.getByLabel('Allow deleting a record only when it is deactivated')).not.toBeChecked();
    },
    lines: [
      'Grace period after expiry (days): 90 → 45', 'Members keep their benefits during the grace period: Yes → No',
      'Deactivate after unpaid years: 3 → 2', 'Deactivation: An administrator confirms each deactivation → Automatic',
      'Reactivation rule: Pay all arrears → Pay the current year only', 'A renewal runs: From the previous expiry date → From the payment date',
      'Expiry alert (days before): 90 → 60', 'Bill the annual fee every year: Yes → No',
    ],
  });
  expectNoConsoleErrors(errors);
});

test('Youth Club: minimum age and on age-out', async ({ page }) => {
  await api.put('/settings/YouthClub', { value: { ...original.YouthClub, minAge: 18, onAgeOut: 'MoveToAlumni' }, reason: 'All-work e2e start' });
  const errors = await openAs(page, token);
  await roundTrip(page, {
    tab: 'policy', section: 'YouthClub',
    change: async (p) => {
      await p.getByLabel('Minimum age').fill('19');
      await p.getByLabel('On age-out').selectOption('FlagOnly');
    },
    check: async (p) => {
      await expect(p.getByLabel('Minimum age')).toHaveValue('19');
      await expect(p.getByLabel('On age-out')).toHaveValue('FlagOnly');
    },
    lines: ['Minimum age: 18 → 19', 'On age-out: Move to Alumni → Flag only'],
  });
  expectNoConsoleErrors(errors);
});

test('Dashboard alerts: all four', async ({ page }) => {
  await api.put('/settings/Alerts', { value: { showExpiryAlerts: true, showArrearsAlerts: true, showYouthAgeOutAlerts: true, staleApplicationDays: 30 }, reason: 'All-work e2e start' });
  const errors = await openAs(page, token);
  const boxes = ['Show expiry alerts on the dashboard', 'Show arrears alerts on the dashboard', 'Show Youth Club age-out alerts on the dashboard'];
  await roundTrip(page, {
    tab: 'policy', section: 'Alerts',
    change: async (p) => {
      for (const b of boxes) await p.getByLabel(b).uncheck();
      await p.getByLabel('Flag applications waiting longer than (days)').fill('7');
    },
    check: async (p) => {
      for (const b of boxes) await expect(p.getByLabel(b)).not.toBeChecked();
      await expect(p.getByLabel('Flag applications waiting longer than (days)')).toHaveValue('7');
    },
    lines: [`${boxes[0]}: Yes → No`, 'Flag applications waiting longer than (days): 30 → 7'],
  });
  expectNoConsoleErrors(errors);
});

test('Chamber details, signatories and scale thresholds', async ({ page }) => {
  const errors = await openAs(page, token);
  await roundTrip(page, { tab: 'metadata', section: 'Chamber', ...number('Hotline', '+94 45 222 7788'), lines: ['Hotline', '+94 45 222 7788'] });
  const name = `All Work Signatory ${Date.now()}`;
  await roundTrip(page, {
    tab: 'signatories', section: 'Signatories',
    change: async (p) => {
      await p.getByLabel('Name (signatory 1)').fill(name);
      await p.getByLabel('Title (signatory 1)').fill('President');
    },
    check: (p) => expect(p.getByLabel('Name (signatory 1)')).toHaveValue(name),
    lines: ['Name (signatory 1)', name],
  });
  const next = original.Scale.thresholds.Services.micro.maxEmployees + 1;
  await roundTrip(page, {
    tab: 'scale', section: 'Scale', confirm: true,
    change: (p) => p.getByLabel('Micro: employees up to').nth(1).fill(String(next)),
    check: (p) => expect(p.getByLabel('Micro: employees up to').nth(1)).toHaveValue(String(next)),
    lines: ['Services, Micro: employees up to'],
  });
  expectNoConsoleErrors(errors);
});

test('Master lists: add, rename and delete appear in the change history', async ({ page }) => {
  const errors = await openAs(page, token);
  await open(page, 'policy');
  const lists = page.getByTestId('master-lists');
  const name = `All Work ${Date.now()}`;
  await lists.getByTestId('master-ds-input').fill(name);
  await lists.getByTestId('master-ds-add').click();
  await expect(lists.getByRole('button', { name: `Rename ${name}` })).toBeVisible();
  await lists.getByRole('button', { name: `Rename ${name}` }).click();
  await lists.getByLabel(`New name for ${name}`).fill(`${name} B`);
  await lists.getByRole('button', { name: 'Save name' }).click();
  await page.reload();
  await page.getByTestId('admin-tab-policy').click();
  await expect(lists.getByRole('button', { name: `Delete ${name} B` })).toBeVisible();
  await lists.getByRole('button', { name: `Delete ${name} B` }).click();
  await expect(lists.getByRole('button', { name: `Delete ${name} B` })).toHaveCount(0);
  await lists.getByRole('button', { name: 'Change history' }).click();
  const history = lists.getByTestId('settings-history-Geography');
  await expect(history).toContainText(`added the DS division '${name}'`);
  await expect(history).toContainText(`renamed the DS division '${name}' to '${name} B'`);
  await expect(history).toContainText(`deleted the unused DS division '${name} B'`);
  expectNoConsoleErrors(errors);
});

test('Fee matrix: a billed fee is edited with a reason; amber note, no BR-008; history in words', async ({ page }) => {
  const { appId } = await draftApplication(api, { category: 'Corporate' });
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'All-work e2e' });
  for (const stage of ['Committee', 'Board'])
    await api.post(`/membership-applications/${appId}/decision`, { stage, decision: 'Approved', meetingNo: 'M-1', overrideReason: 'All-work e2e' });
  const row = async () => (await api.get('/admin/settings/fees')).schedules.find((s) => s.category === 'Corporate' && s.year === YEAR);
  if (!(await row()))
    await api.put('/admin/settings/fees', { schedules: [{ category: 'Corporate', year: YEAR, entranceFee: 10000, annualFee: 4000, isActive: true, billingTenure: 'Annual', feeGroup: 'Category' }] });
  const before = await row();

  const errors = await openAs(page, token);
  await open(page, 'fees');
  await page.getByTestId('fee-matrix-row-Corporate').getByRole('button', { name: 'Edit' }).click();
  await expect(page.getByTestId('fee-billed-note')).toContainText('already issued for this category and year');
  await expect(page.getByText('BR-008')).toHaveCount(0);
  const entrance = Number(before.entranceFee) + 500;
  await page.getByLabel('Entrance Fee (1-Time) *').fill(String(entrance));
  await page.getByLabel('Reason for the change (optional)').fill('All-work fee edit');
  await page.getByRole('button', { name: 'Save Fee Schedule' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Fee schedule updated successfully' })).toHaveCount(1);
  await page.reload();
  await page.getByTestId('admin-tab-fees').click();
  await expect(page.getByTestId('fee-matrix-row-Corporate')).toContainText(entrance.toLocaleString('en-US'));
  await page.getByRole('button', { name: 'Change history' }).click();
  const entry = page.getByTestId('settings-history-Fees').locator('li').filter({ hasText: 'All-work fee edit' }).first();
  await expect(entry).toContainText(`Corporate Enterprise · ${YEAR} · Annual`);
  await expect(entry).toContainText(`Entrance fee: ${Number(before.entranceFee).toLocaleString('en-US')} → ${entrance.toLocaleString('en-US')}`);
  await expect(entry).toContainText(/issued bills? unchanged/);
  await api.put('/admin/settings/fees', { schedules: [{ ...before, entranceFee: before.entranceFee }], reason: 'All-work e2e: restore' });
  expectNoConsoleErrors(errors);
});

test('Run lifecycle now: preview first, in words, then the run', async ({ page }) => {
  const errors = await openAs(page, token);
  await open(page, 'policy');
  const panel = page.getByTestId('lifecycle-run-panel');
  await panel.getByRole('button', { name: 'Preview lifecycle run' }).click();
  await expect(panel.getByTestId('lifecycle-preview-count')).toContainText('member(s) will change status');
  await expect(panel.getByTestId('lifecycle-preview')).not.toContainText('PendingDeactivation');
  const run = panel.getByRole('button', { name: 'Run lifecycle now' });
  if (await run.isEnabled()) {
    await run.click();
    await expect(page.getByRole('status').filter({ hasText: 'Lifecycle run completed' })).toHaveCount(1);
  }
  expectNoConsoleErrors(errors);
});
