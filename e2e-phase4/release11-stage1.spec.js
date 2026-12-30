import { test, expect } from '@playwright/test';
import {
  apiClient, approvalRecord, attachMandatory, draftApplication, expectNoConsoleErrors, fillFeeApproval, login, openAs,
  randomNic, setFee, API, NOMINEE, YEAR,
} from './helpers.js';

// Release 1.1 stage 1: stage skip, mandatory documents, checklist / Missing details, existing-member additions,
// the age-out filter and fee years with an approval record.

let token;
let api;
let request;

test.beforeAll(async ({ playwright }) => {
  request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  await setFee(api, 'Corporate', 10000, 4000);
});

const stamp = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(-8);
const status = async (method, path, data) =>
  (await request[method](`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, data })).status();

async function submittedIndividual(name) {
  const p = await api.post('/participants/individuals', { displayName: name, nic: randomNic(), mobile: '0771234567' });
  const app = await api.post('/membership-applications', { participantId: p.id, categoryApplied: 'IndividualNormal' });
  await api.post(`/membership-applications/${app.id}/submit`, { overrideReason: 'R1.1 e2e' });
  return { appId: app.id, participantId: p.id, name };
}

async function submittedCompany() {
  const a = await draftApplication(api);
  await api.post(`/membership-applications/${a.appId}/submit`, {});
  return a;
}

const setSkip = async (on) => {
  const { value } = await api.get('/settings/Membership');
  await api.put('/settings/Membership', { value: { ...value, allowSkipApprovalStages: on }, reason: 'R1.1 e2e skip setting' });
};

test.describe('1. Skipping approval stages', () => {
  test.afterAll(() => setSkip(true));

  test('Eligibility is skipped with the missing items listed and a reason; then the Committee is skipped; the number comes only from the Board', async ({ page }) => {
    const { appId } = await submittedIndividual(`Skip Person ${stamp()}`);
    const errors = await openAs(page, token);
    await page.goto(`/applications/${appId}`);

    await page.getByTestId('skip-to-Committee').click();
    const dialog = page.getByTestId('skip-dialog');
    await expect(dialog.getByTestId('skip-missing')).toContainText(/photo/i);
    await expect(dialog.getByTestId('skip-missing')).toContainText(/NIC/);
    await expect(dialog.getByTestId('skip-confirm')).toBeDisabled();
    await dialog.locator('#skip-reason').fill('Papers are with the secretary');
    await dialog.getByTestId('skip-confirm').click();
    await expect(dialog).toHaveCount(0);

    const skipped = page.getByTestId('track-skipped');
    await expect(skipped).toHaveCount(1);
    await expect(skipped).toContainText('Reason: Papers are with the secretary');
    await expect(skipped).toContainText(/Skipped \d{2}\/\d{2}\/\d{4} by /);
    let app = await api.get(`/membership-applications/${appId}`);
    expect(app.resultingMembershipNo ?? null).toBeNull();

    await page.getByTestId('skip-to-Board').click();
    await page.locator('#skip-reason').fill('Urgent Board sitting');
    await page.getByTestId('skip-confirm').click();
    await expect(page.getByTestId('track-skipped')).toHaveCount(2);
    app = await api.get(`/membership-applications/${appId}`);
    expect(app.resultingMembershipNo ?? null).toBeNull();

    const decided = await api.post(`/membership-applications/${appId}/decision`, { stage: 'Board', decision: 'Approved', meetingNo: 'BD 1', overrideReason: 'Accepted by the Board' });
    expect(decided.membershipNo).toMatch(/^SCCI-M-\d{4}-\d{4}$/);
    expectNoConsoleErrors(errors);
  });

  test('a reason is required, and Not approved stays final', async () => {
    const { appId } = await submittedCompany();
    expect(await status('post', `/membership-applications/${appId}/skip`, { to: 'Committee', reason: '  ' })).toBe(400);
    await api.post(`/membership-applications/${appId}/decision`, { stage: 'Eligibility', decision: 'NotApproved', reason: 'Outside the province', comments: 'Outside the province', meetingNo: 'EL 1' });
    expect(await status('post', `/membership-applications/${appId}/skip`, { to: 'Board', reason: 'Try again' })).toBeGreaterThanOrEqual(400);
  });

  test('with the setting off the buttons are hidden and the API refuses', async ({ page }) => {
    const { appId } = await submittedCompany();
    const errors = await openAs(page, token);
    await page.goto('/admin/settings');
    await page.getByTestId('admin-tab-policy').click();
    const panel = page.getByTestId('settings-panel-Membership');
    const toggle = panel.getByLabel(/Allow skipping approval stages/);
    await toggle.click();
    await panel.getByLabel(/Reason for the change/).fill('Board asked for no skips');
    await panel.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(panel.getByTestId('settings-save-success-Membership')).toBeVisible();
    expect((await api.get('/settings/Membership')).value.allowSkipApprovalStages).toBe(false);
    await panel.getByRole('button', { name: 'Change history' }).click();
    await expect(panel.getByTestId('settings-history-Membership')).toContainText('Board asked for no skips');

    await page.goto(`/applications/${appId}`);
    await expect(page.getByTestId('eligibility-checklist')).toBeVisible();
    await expect(page.getByTestId('skip-actions')).toHaveCount(0);
    expect(await status('post', `/membership-applications/${appId}/skip`, { to: 'Board', reason: 'No' })).toBe(403);
    expectNoConsoleErrors(errors);
  });
});

test.describe('2 and 3. Mandatory documents and the checklist', () => {
  test('an individual cannot be marked Eligible until the photo and the NIC copy are attached, even with an override reason', async ({ page }) => {
    const { appId, participantId } = await submittedIndividual(`Docs Person ${stamp()}`);
    const decision = { stage: 'Eligibility', decision: 'Approved', meetingNo: 'EL 1', overrideReason: 'Please' };
    expect(await status('post', `/membership-applications/${appId}/decision`, decision)).toBe(422);

    const errors = await openAs(page, token);
    await page.goto(`/applications/${appId}`);
    await expect(page.getByTestId('mandatory-documents-block')).toBeVisible();
    const list = page.getByTestId('eligibility-checklist');
    await expect(list.getByTestId('checklist-photo')).toHaveAttribute('data-ok', 'false');
    await expect(list.getByTestId('checklist-identity')).toHaveAttribute('data-ok', 'false');
    await list.getByTestId('checklist-identity').getByRole('link').click();
    await expect(page).toHaveURL(new RegExp(`/participants/${participantId}\\?tab=documents`));
    await expect(page.getByTestId('identity-slot-NIC copy')).toBeVisible();
    await expect(page.getByTestId('missing-details-card')).toBeVisible();

    await attachMandatory(api, appId);
    await page.goto(`/applications/${appId}`);
    await expect(page.getByTestId('eligibility-checklist').getByTestId('checklist-photo')).toHaveAttribute('data-ok', 'true');
    await expect(page.getByTestId('mandatory-documents-block')).toHaveCount(0);
    await api.post(`/membership-applications/${appId}/decision`, decision);
    expectNoConsoleErrors(errors);
  });

  test('a proposer item opens the application step where it is entered', async ({ page }) => {
    const { appId } = await submittedIndividual(`Proposer Person ${stamp()}`);
    const errors = await openAs(page, token);
    await page.goto(`/applications/${appId}`);
    await page.getByTestId('eligibility-checklist').getByTestId('checklist-proposer').getByRole('link').click();
    await expect(page).toHaveURL(new RegExp(`/applications/${appId}\\?step=0`));
    expectNoConsoleErrors(errors);
  });

  test('Dashboard: Missing details shows the count, five per page, and links to the record', async ({ page }) => {
    for (let i = 0; i < 6; i += 1) await submittedIndividual(`Missing List ${i} ${stamp()}`);
    const data = await api.get('/dashboard/missing-details?page=1&pageSize=5');
    expect(data.total).toBeGreaterThanOrEqual(6);
    const errors = await openAs(page, token);
    await page.goto('/');
    await page.getByTestId('dashboard-tab-alerts').click();
    const list = page.getByTestId('missing-details-list');
    await expect(list).toContainText(`Missing details (${data.total})`);
    await expect(list.getByTestId('missing-details-row')).toHaveCount(5);
    await list.getByTestId('missing-details-row').first().getByRole('link').first().click();
    await expect(page).toHaveURL(new RegExp(`/participants/${data.rows[0].participantId}`));
    expectNoConsoleErrors(errors);
  });
});

test.describe('4. Existing member additions', () => {
  test('the nominee is optional but never half filled; nominee, additional details and number history are shown and editable', async ({ page }) => {
    const p = await api.post('/participants/individuals', { existingMember: true, displayName: `Paper Person ${stamp()}`, nic: randomNic(), mobile: '0771234567' });
    const entry = { memberSince: '2015-06-06', category: 'IndividualNormal', validUntil: `${YEAR + 1}-06-30` };
    expect(await status('post', `/participants/${p.id}/existing-member`, { ...entry, nomineeName: 'Only A Name' })).toBe(400);
    const history = 'Old book: No. 117\nThen 44/B (1998)';
    const saved = await api.post(`/participants/${p.id}/existing-member`, { ...entry, ...NOMINEE, additionalDetails: 'Founding committee\nLine two', numberHistory: history });
    expect(saved.memberId).toBeTruthy();

    const errors = await openAs(page, token);
    await page.goto(`/participants/${p.id}`);
    const card = page.getByTestId('record-details-card');
    await expect(card).toContainText(NOMINEE.nomineeName);
    await expect(card).toContainText('Founding committee');
    await expect(card).toContainText('Old book: No. 117');
    await expect(card).toContainText('Then 44/B (1998)');
    // Photo and NIC copy are optional for an existing member: listed as warnings.
    const missing = page.getByTestId('missing-details-card');
    await expect(missing.getByTestId('checklist-photo')).toContainText('Warning');
    await expect(missing.getByTestId('checklist-identity')).toContainText('Warning');

    await page.goto(`/participants/${p.id}?edit=nominee`);
    const section = page.getByTestId('nominee-section');
    await section.getByLabel(/^Nominee name/).fill('Sunil Perera');
    await page.getByTestId('record-notes-section').locator('textarea').first().fill('Changed in Edit Profile');
    await page.getByRole('dialog').getByRole('button', { name: /^Save/ }).click();
    await expect(page.getByTestId('record-details-card')).toContainText('Sunil Perera');
    await expect(page.getByTestId('record-details-card')).toContainText('Changed in Edit Profile');
    expectNoConsoleErrors(errors);
  });
});

test.describe('5. Youth age-out filter', () => {
  test('opens on club affiliates and offers chamber members and all', async ({ page }) => {
    const errors = await openAs(page, token);
    await page.goto('/');
    await page.getByTestId('dashboard-tab-alerts').click();
    const filter = page.getByTestId('age-out-filter');
    await expect(filter).toHaveValue('affiliates');
    await expect(filter.locator('option')).toHaveText(['Club affiliates (non-members)', 'Chamber members', 'All']);
    expectNoConsoleErrors(errors);
  });
});

test.describe('6. Fee years with approval', () => {
  test('an amount cannot change without the approval record; the history shows it', async ({ page }) => {
    expect(await status('put', '/fees/Corporate', { entranceFee: 11111, yearlyFee: 4000, year: YEAR, reason: 'No approval' })).toBe(400);
    const errors = await openAs(page, token);
    await page.goto('/admin/settings');
    await page.getByTestId('admin-tab-fees').click();
    await expect(page.getByTestId('fee-year-select')).toHaveValue(String(YEAR));
    await page.getByRole('button', { name: 'Edit Corporate' }).click();
    const dialog = page.getByTestId('fee-edit-dialog');
    await dialog.getByLabel('Entrance fee (one time)').fill('10500');
    await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
    const reason = `Approved rise ${stamp()}`;
    await fillFeeApproval(dialog, reason);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByTestId('fee-row-Corporate')).toContainText('10,500');

    await page.getByTestId('fee-year-select').selectOption(String(YEAR - 1));
    await expect(page.getByTestId('fee-row-Corporate')).toContainText('10,000');

    await page.getByTestId('fee-year-select').selectOption(String(YEAR));
    await page.getByRole('button', { name: 'Change history' }).click();
    const row = page.getByTestId('fee-history-row').filter({ hasText: reason }).first();
    await expect(row).toContainText('10,000 -> 10,500');
    await expect(row.getByTestId('fee-history-approval')).toContainText('Approved by: Board of Directors');
    await expect(row.getByTestId('fee-history-approval')).toContainText('E2E Approver, President');
    await setFee(api, 'Corporate', 10000, 4000);
    expectNoConsoleErrors(errors);
  });

  test('Add fee year needs the approval record; a year without a matrix is refused when adding a fee', async ({ page }) => {
    const { years } = await api.get('/fees');
    const fresh = Math.max(...years) + 1;
    expect(await status('post', '/fees/years', { year: fresh, reason: 'No approval' })).toBe(400);

    const { appId, participantId } = await submittedCompany();
    for (const stage of ['Eligibility', 'Committee', 'Board']) {
      await api.post(`/membership-applications/${appId}/decision`, { stage, decision: 'Approved', meetingNo: 'M-1' });
    }
    const memberId = (await api.get(`/participants/${participantId}`)).member.id;
    const refused = await request.post(`${API}/members/${memberId}/fees`, { headers: { Authorization: `Bearer ${token}` }, data: { type: 'AnnualFee', paymentType: 'AnnualFee', year: fresh } });
    expect(refused.status()).toBe(409);
    expect(await refused.text()).toContain(`No fee set for ${fresh}`);

    const errors = await openAs(page, token);
    await page.goto('/admin/settings');
    await page.getByTestId('admin-tab-fees').click();
    await page.getByTestId('fee-add-year').click();
    const dialog = page.getByTestId('fee-year-dialog');
    await expect(dialog.getByTestId('fee-year-save')).toBeDisabled();
    await fillFeeApproval(dialog, 'New year approved');
    await dialog.getByTestId('fee-year-save').click();
    await expect(dialog).toHaveCount(0);
    expect((await api.get('/fees')).years).toContain(fresh);
    expectNoConsoleErrors(errors);
  });
});

for (const theme of ['light', 'dark']) {
  for (const size of [{ name: 'desktop', width: 1366, height: 900 }, { name: 'phone', width: 390, height: 844 }]) {
    test(`new screens fit: ${size.name}, ${theme}`, async ({ page }) => {
      const { appId, participantId } = await submittedIndividual(`Fit ${size.name} ${theme} ${stamp()}`);
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
      const errors = await openAs(page, token);
      const noOverflow = async (what) =>
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), what).toBeLessThanOrEqual(1);

      await page.goto(`/applications/${appId}`);
      await expect(page.getByTestId('eligibility-checklist')).toBeVisible();
      await expect(page.getByTestId('skip-actions')).toBeVisible();
      await noOverflow('application checklist');
      await page.getByTestId('skip-to-Board').click();
      await expect(page.getByTestId('skip-dialog')).toBeVisible();
      await noOverflow('skip dialog');
      await page.keyboard.press('Escape');

      await page.goto(`/participants/${participantId}`);
      await expect(page.getByTestId('missing-details-card')).toBeVisible();
      await noOverflow('missing details card');

      await page.goto('/');
      await page.getByTestId('dashboard-tab-alerts').click();
      await expect(page.getByTestId('missing-details-list')).toBeVisible();
      await expect(page.getByTestId('age-out-filter')).toBeVisible();
      await noOverflow('dashboard alerts');

      await page.goto('/admin/settings');
      await page.getByTestId('admin-tab-fees').click();
      await expect(page.getByTestId('fee-year-select')).toBeVisible();
      await noOverflow('fee matrix');
      await page.getByTestId('fee-add-year').click();
      await expect(page.getByTestId('fee-year-dialog')).toBeVisible();
      await noOverflow('add fee year dialog');
      expectNoConsoleErrors(errors);
    });
  }
}
