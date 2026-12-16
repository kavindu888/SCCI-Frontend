import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, randomNic, YEAR, setDate, screen, fillNominee } from './helpers.js';

// P6b: existing (paper-file) members entered through New Intake in "Existing member" mode. Saved directly as members
// (SCCI-M-<member-since year>-NNNN), with the "Historical entry" chip; no Committee, Board or fee invoice. The normal
// new-application flow is unchanged.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const iso = (d) => d.toISOString().slice(0, 10);
const daysFromNow = (n) => iso(new Date(Date.now() + n * 86_400_000));
const rnd = () => Math.floor(100000 + Math.random() * 899999);

async function pick(page, label, option) {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

/** Steps 2 and 3: nothing to add (or continue after an API-added wing). */
async function throughBusinessAndWings(page) {
  await page.getByRole('button', { name: /Skip this step|Continue to Representatives/ }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await page.getByRole('button', { name: /^(Continue|Skip this step)$/ }).click();
  await expect(page.getByText('Step 4 of 5')).toBeVisible();
}

async function membershipStep(page, { since, category, validUntil, oldNo, paper }) {
  await expect(page.getByTestId('existing-membership-step')).toBeVisible();
  await setDate(page.getByLabel('Member since (required)'), since);
  await page.getByLabel('Membership category (required)').selectOption({ label: category });
  await page.getByLabel('Valid until (optional)').fill(validUntil);
  if (oldNo) await page.getByLabel('Old paper member number (optional)').fill(oldNo);
  if (paper) await page.getByLabel('Paper file reference (optional)').fill(paper);
  if (category === 'Individual') await fillNominee(page);
  await page.getByRole('button', { name: 'Continue to Save' }).click();
  await expect(page.getByText('Step 5 of 5')).toBeVisible();
}

/** The participant the wizard is working on (its state is kept in sessionStorage). */
const wizardParticipantId = (page) =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem('scci_intake_wizard') ?? '{}').participant?.id);

test('P6b-1..4: three existing members (General, Corporate, Association) appear in Applications with status and chip', async ({ page }) => {
  const stamp = Date.now().toString().slice(-6);
  const general = `Paper General ${stamp}`;
  const corporate = `Paper Corporate ${stamp}`;
  const association = `Paper Association ${stamp}`;
  const errors = await openAs(page, token);
  await page.goto('/intake/new');

  // ── 1. General member, Valid until in the past (Grace), a wing joined in 2005, saved with "Save and add another".
  await page.getByTestId('intake-mode-existing').click();
  await expect(page.getByTestId('intake-mode-existing')).toHaveAttribute('aria-checked', 'true');
  await page.getByLabel('Full name').fill(general);
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await pick(page, 'Gender', 'Male');
  await setDate(page.getByLabel(/^Date of birth/), '1965-04-12');
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`general${stamp}@example.lk`);
  await pick(page, 'District', 'Ratnapura');
  { const joined = page.getByLabel('Member since (date joined)'); if (await joined.count()) await setDate(joined, '2004-05-10'); }
  await page.getByRole('button', { name: 'Register General Member' }).click();
  await expect(page.getByTestId('intake-applicant')).toContainText(general, { ignoreCase: true });
  await expect(page.getByTestId('intake-mode-new')).toBeDisabled(); // the mode is fixed for this intake

  // A wing joined long ago (past date; the youth age limit is information only for an existing member).
  const g = await api.get(`/participants/${await wizardParticipantId(page)}`);
  const ids = { [general]: g.id };
  await api.post(`/participants/${g.id}/wing-enrollments`, { wingType: 'YouthBusinessClub', enrolledDate: '2005-03-01' });
  await throughBusinessAndWings(page);
  await membershipStep(page, {
    since: '1998-06-15', category: 'Individual', validUntil: daysFromNow(-30), oldNo: `R/${stamp}`, paper: 'Cabinet 2 / File 7',
  });
  await page.getByRole('button', { name: 'Save and add another' }).click();
  await expect(page.getByText(new RegExp(`Saved (Mr\. )?${general} SCCI-M-1998-\\d{4}`, 'i'))).toBeVisible();
  // The form is cleared and the mode is kept.
  await expect(page.getByTestId('intake-mode-existing')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('Step 1 of 5')).toHaveCount(0);
  await expect(page.getByLabel('Full name')).toHaveValue('');

  // ── 2. Corporate member, valid (Active).
  await page.getByRole('tab', { name: 'Register Corporate / Corporation' }).click();
  await page.getByLabel('Display Name / Trading Name').fill(corporate);
  await page.getByLabel('Business Registration Number').fill(`PV ${rnd()}`);
  await page.getByLabel('Registered Corporate / Legal Name').fill(`${corporate} (Private) Limited`);
  await pick(page, 'Legal Status', 'Private Limited');
  await page.getByLabel('Official Mobile / Contact').fill('0771234567');
  await page.getByLabel('Official Email').fill(`corp${stamp}@example.lk`);
  await pick(page, 'District', 'Ratnapura');
  await page.getByLabel('Contact name').fill('Corporate Contact');
  await page.getByLabel('Contact mobile').fill('0771234568');
  { const joined = page.getByLabel('Member since (date joined)'); if (await joined.count()) await setDate(joined, '2004-05-10'); }
  await page.getByRole('button', { name: 'Register Corporate / Corporation' }).click();
  await expect(page.getByTestId('intake-applicant')).toContainText(corporate, { ignoreCase: true });
  ids[corporate] = await wizardParticipantId(page);
  await throughBusinessAndWings(page);
  await membershipStep(page, { since: '2010-01-20', category: 'Corporate', validUntil: daysFromNow(200) });
  await page.getByRole('button', { name: 'Save as existing member' }).click();
  await expect(page.getByTestId('existing-saved')).toBeVisible();
  await expect(page.getByTestId('existing-member-no')).toHaveText(/^SCCI-M-2010-\d{4}$/);
  await expect(page.getByTestId('existing-member-status')).toHaveText('Active');
  await page.getByRole('button', { name: 'Enter next existing member' }).click();

  // ── 3. Association member, long expired (Arrears).
  await expect(page.getByTestId('intake-mode-existing')).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('tab', { name: 'Register Association' }).click();
  await page.getByLabel('Association Display Name / Trading Name').fill(association);
  await page.getByLabel('Association Registration Number').fill(`AS ${rnd()}`);
  await page.getByLabel('Registered Association / Legal Name').fill(`${association} Society`);
  await page.getByLabel('Official Mobile / Contact').fill('0771234567');
  await page.getByLabel('Official Email').fill(`assoc${stamp}@example.lk`);
  await pick(page, 'District', 'Kegalle');
  await page.getByLabel('Contact name').fill('Association Contact');
  await page.getByLabel('Contact mobile').fill('0771234569');
  { const joined = page.getByLabel('Member since (date joined)'); if (await joined.count()) await setDate(joined, '2004-05-10'); }
  await page.getByRole('button', { name: 'Register Association' }).click();
  await expect(page.getByTestId('intake-applicant')).toContainText(association, { ignoreCase: true });
  ids[association] = await wizardParticipantId(page);
  await throughBusinessAndWings(page);
  await membershipStep(page, { since: '2003-03-03', category: 'Association', validUntil: daysFromNow(-200) });
  await page.getByRole('button', { name: 'Save as existing member' }).click();
  await expect(page.getByTestId('existing-member-status')).toHaveText('Arrears');

  // ── The three in the API: members, statuses, no application, no invoice.
  const expected = { [general]: 'Grace', [corporate]: 'Active', [association]: 'Arrears' };
  for (const [name, status] of Object.entries(expected)) {
    const p = await api.get(`/participants/${ids[name]}`);
    expect(p.entryMode).toBe('Historical');
    expect(p.member.status).toBe(status);
    expect(p.member.isHistoricalEntry).toBe(true);
    expect(p.membershipApplications).toHaveLength(0);
    expect(p.member.payments).toHaveLength(0);
  }

  // ── Applications (Active accounts) list: each row has the chip, the SCCI-M number and the right standing.
  await page.goto('/participants');
  await expect(page.getByRole('heading', { name: 'Active Accounts' })).toBeVisible();
  for (const [name, status] of Object.entries(expected)) {
    const p = await api.get(`/participants/${ids[name]}`);
    await page.getByPlaceholder(/Search by Name, NIC/).fill(name);
    const row = page.getByTestId('participant-results-list').getByRole('listitem').filter({ hasText: new RegExp(name, 'i') });
    await expect(row).toHaveCount(1);
    await expect(row.getByTestId('historical-entry-chip')).toHaveText('Historical entry');
    await expect(row).toContainText(`Member #${p.member.membershipNo}`);
    if (status === 'Active') await expect(row).not.toContainText('Overdue');
    else await expect(row).toContainText('Overdue');
  }

  // ── Participant page: header chip, old number, change history; add a historical payment on Billing & Ledger.
  await page.goto(`/participants/${g.id}`);
  await expect(page.getByTestId('historical-entry-chip').first()).toBeVisible();
  await expect(page.getByTestId('old-member-no')).toHaveText(`R/${stamp}`);
  await expect(page.getByTestId('change-history')).toContainText('Historical entry');
  await page.getByRole('tab', { name: /Billing/ }).click();
  await expect(page.getByTestId('historical-no-payments')).toBeVisible(); // no opening-balance invoice
  await page.getByTestId('add-historical-payment').click();
  const form = page.getByTestId('historical-payment-form');
  await setDate(form.getByLabel('Payment date'), '2001-02-10');
  await form.getByLabel('Amount (LKR)').fill('1500');
  await form.getByLabel('For year').fill('2001');
  await form.getByLabel('Purpose').fill('Annual fee 2001');
  await form.getByLabel('Receipt / reference').fill(`RC-${stamp}`);
  await form.getByRole('button', { name: 'Add historical payment' }).click();
  await expect(page.getByText('Historical payment added')).toBeVisible();
  await expect(page.getByTestId('historical-payment-chip')).toHaveText('Historical');
  await expect(page.getByText(`RC-${stamp}`)).toBeVisible();
  const after = await api.get(`/participants/${g.id}`);
  expect(after.member.payments).toHaveLength(1);
  expect(after.member.payments[0].isHistorical).toBe(true);
  expect(after.member.status).toBe('Grace'); // the payment does not move the status
  expect(after.member.validUntil).toBe(daysFromNow(-30));

  // ── Duplicate NIC is blocked with a link to the record that has it (both modes).
  await page.goto('/intake/new');
  await page.getByTestId('intake-mode-existing').click();
  await page.getByLabel('Full name').fill(`Duplicate ${stamp}`);
  await page.getByLabel('NIC / Identification').fill(g.identifier);
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`dup${stamp}@example.lk`);
  await setDate(page.getByLabel(/^Date of birth/), '1970-01-01');
  { const joined = page.getByLabel('Member since (date joined)'); if (await joined.count()) await setDate(joined, '2004-05-10'); }
  await page.getByRole('button', { name: 'Register General Member' }).click();
  await expect(page.getByTestId('duplicate-link')).toHaveAttribute('href', `/participants/${g.id}`);

  // Leave a clean intake for the next test.
  await page.getByTestId('intake-mode-new').click();
  expectNoConsoleErrors(errors.filter((e) => !/409|Conflict/.test(e)));
});

test('P6b-6: a normal new application still goes Intake -> Submit -> Committee -> Board -> Approved (SCCI-A then SCCI-M)', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/intake/new');
  await expect(page.getByTestId('intake-mode-new')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: /Activate legacy member/ })).toHaveCount(0);

  const { appId, participantId } = await draftApplication(api, { name: `Normal Flow ${Date.now().toString().slice(-6)}` });
  const before = await api.get(`/membership-applications/${appId}`);
  expect(before.requestNo).toMatch(/^SCCI-A-\d{4}-\d{4}$/);
  expect(before.resultingMembershipNo ?? null).toBeNull();

  await api.post(`/membership-applications/${appId}/submit`, {});
  await screen(api, appId);
  expect((await api.get(`/membership-applications/${appId}`)).status).toBe('UnderReview');
  await api.post(`/membership-applications/${appId}/decision`, { stage: 'Committee', decision: 'Approved', meetingNo: 'P6b' });
  expect((await api.get(`/membership-applications/${appId}`)).status).toBe('CommitteeApproved');
  await api.post(`/membership-applications/${appId}/decision`, { stage: 'Board', decision: 'Approved', meetingNo: 'P6b' });
  const approved = await api.get(`/membership-applications/${appId}`);
  expect(approved.status).toBe('Approved');
  expect(approved.resultingMembershipNo).toMatch(new RegExp(`^SCCI-M-${YEAR}-\\d{4}$`));

  const p = await api.get(`/participants/${participantId}`);
  expect(p.entryMode ?? null).toBeNull(); // not a historical entry
  await page.goto(`/participants/${participantId}`);
  await expect(page.getByRole('heading').first()).toBeVisible();
  await expect(page.getByTestId('historical-entry-chip')).toHaveCount(0);
  await page.goto(`/applications/${appId}`);
  await expect(page.getByTestId('application-number').first()).toHaveAttribute('data-number-type', 'member');
  expectNoConsoleErrors(errors);
});

test('P6b-6: Dashboard numbers include existing members', async ({ page }) => {
  const before = (await api.get('/dashboard/analytics')).kpis;
  const org = await api.post('/participants/organisations', {
    existingMember: true, entityType: 'Organisation', registrationNo: `PV ${rnd()}`, registeredName: 'Dash Paper Co', displayName: `Dash Paper ${rnd()}`,
  });
  await api.post(`/participants/${org.id}/existing-member`, { memberSince: '2012-05-05', category: 'Corporate', validUntil: daysFromNow(100) });
  const after = (await api.get('/dashboard/analytics')).kpis;
  expect(after.chamberRoll).toBe(before.chamberRoll + 1);
  expect(after.active).toBe(before.active + 1);

  const errors = await openAs(page, token);
  await page.goto('/');
  await expect(page.getByTestId('kpi-chamber-roll').getByTestId('value')).toHaveText(String(after.chamberRoll));
  expectNoConsoleErrors(errors);
});

test('P6b-5: sensitive edits need a reason and appear in the change history; delete offers "Entered by mistake"', async ({ page }) => {
  const name = `Edit Paper ${rnd()}`;
  const p = await api.post('/participants/individuals', { existingMember: true, displayName: name, nic: randomNic(), mobile: '0771234567' });
  const saved = await api.post(`/participants/${p.id}/existing-member`, {
    memberSince: '2004-04-04', category: 'IndividualNormal', nomineeName: 'Kamala Perera', nomineeRelationship: 'Mother', nomineeContact: '0712223334', validUntil: daysFromNow(100), oldMembershipNo: 'OLD-1',
  });
  const errors = await openAs(page, token);
  await page.goto(`/participants/${p.id}`);
  await page.getByRole('button', { name: 'Edit membership details' }).click();
  const form = page.getByTestId('existing-member-edit');
  await form.getByLabel('Old number').fill('OLD-2');
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(form.getByRole('alert')).toContainText('A reason is required');
  await form.getByLabel(/Reason/).fill('Corrected from the paper file');
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByTestId('old-member-no')).toHaveText('OLD-2');
  const history = page.getByTestId('change-history');
  await expect(history).toContainText('Old number');
  await expect(history).toContainText('OLD-1');
  await expect(history).toContainText('OLD-2');
  await expect(history).toContainText('Reason: Corrected from the paper file');
  expect((await api.get(`/participants/${p.id}`)).member.membershipNo).toBe(saved.membershipNo); // never changes

  // Delete is unchanged (only from Deactivated, reason required) and offers the quick reason.
  await api.patch(`/participants/${p.id}/status`, { isActive: false, reason: 'test' });
  await page.reload();
  await page.getByRole('button', { name: /^Delete$/ }).click();
  await page.getByTestId('quick-reason').filter({ hasText: 'Entered by mistake' }).click();
  await expect(page.locator('textarea').last()).toHaveValue('Entered by mistake');
  expectNoConsoleErrors(errors);
});
