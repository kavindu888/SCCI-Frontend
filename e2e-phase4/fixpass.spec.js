import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, PDF_DATA_URL, randomNic, setDate, screen, fillNominee } from './helpers.js';

// Fix pass R1: the things a person sees. BR-016 districts setting, documents counter, one payment button, the legacy box,
// plain-words change history, the business edit dialog, existing member Step 1 date and "To verify", Admin profile "Not configured".

let api;
let token;
const rnd = () => Math.floor(100000 + Math.random() * 899999);

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

test('FIX-1: Sabaragamuwa eligibility districts are a setting (audited), saved and reloaded', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByTestId('admin-tab-policy').click();
  const group = page.getByTestId('multiselect-sabaragamuwaDistricts');
  await expect(group).toBeVisible();
  await expect(group.getByLabel('Ratnapura')).toBeChecked();
  await expect(group.getByLabel('Kegalle')).toBeChecked();
  await expect(group.getByLabel('Colombo')).not.toBeChecked();
  const panel = page.getByTestId('settings-panel-Membership');
  await group.getByLabel('Colombo').check();
  await panel.getByLabel(/Reason for the change/).fill('Fix pass');
  await panel.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status').filter({ hasText: /saved\./ })).toHaveCount(1);
  await page.reload();
  await page.getByTestId('admin-tab-policy').click();
  await expect(page.getByTestId('multiselect-sabaragamuwaDistricts').getByLabel('Colombo')).toBeChecked();
  // Put it back.
  await page.getByTestId('multiselect-sabaragamuwaDistricts').getByLabel('Colombo').uncheck();
  await page.getByTestId('settings-panel-Membership').getByLabel(/Reason for the change/).fill('Fix pass restore');
  await page.getByTestId('settings-panel-Membership').getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status').filter({ hasText: /saved\./ })).toHaveCount(1);
  expectNoConsoleErrors(errors);
});

test('FIX-2/3/4: documents counter never above the limit, one "Record payment" button, no empty legacy box, no "+ +"', async ({ page }) => {
  const errors = await openAs(page, token);
  const { participantId, appId } = await draftApplication(api, { name: `Fix Docs ${rnd()}` });
  for (const label of ['One', 'Two', 'Three']) await api.post(`/participants/${participantId}/documents`, { label, fileName: `${label}.pdf`, fileData: PDF_DATA_URL });
  await page.goto(`/participants/${participantId}?tab=documents`);
  await expect(page.getByTestId('other-count')).toContainText('3 of 3 used');
  await expect(page.getByTestId('other-count')).not.toContainText('4 of 3');
  await expect(page.getByTestId('other-count-note')).toContainText('The BR certificate and the photo are not counted');
  await expect(page.getByTestId('other-limit')).toContainText('3 of 3 used');

  // Billing: after approval there is a member; exactly one payment action.
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'fix pass' });
  await screen(api, appId);
  await api.post(`/membership-applications/${appId}/decision`, { stage: 'Committee', decision: 'Approved', meetingNo: 'FIX' });
  await api.post(`/membership-applications/${appId}/decision`, { stage: 'Board', decision: 'Approved', meetingNo: 'FIX' });
  await page.goto(`/participants/${participantId}?tab=billing`);
  await expect(page.getByRole('button', { name: /Record payment/ })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Past \/ Legacy Payment|Issue New Fee|Historical payment/ })).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('+ +');
  await expect(page.locator('body')).not.toContainText(/\+ (Past|Issue|Historical)/);

  // The legacy Board-approvals box shows only when something waits.
  await page.goto('/admin/settings');
  await page.getByTestId('admin-tab-policy').click();
  await expect(page.getByTestId('settings-panel-Membership')).toBeVisible();
  await expect(page.getByText('Board approvals recorded before Release 1')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('FIX-5/6: dates read DD/MM/YYYY and the change history is in plain words', async ({ page }) => {
  const errors = await openAs(page, token);
  const stamp = rnd();
  const p = await api.post('/participants/individuals', { displayName: `Fix History ${stamp}`, nic: randomNic(), mobile: '0771234567', email: `h${stamp}@example.lk`, dateOfBirth: '1980-02-03', gender: 'Male', district: 'Ratnapura', existingMember: true });
  await api.post(`/participants/${p.id}/existing-member`, { memberSince: '2009-04-05', category: 'IndividualNormal', nomineeName: 'Kamala Perera', nomineeRelationship: 'Mother', nomineeContact: '0712223334', validUntil: '2030-12-31' });
  await api.put(`/participants/${p.id}`, { mobile: '0712223344' });
  await page.goto(`/participants/${p.id}?tab=membership`);
  await expect(page.getByText('05/04/2009')).toBeVisible();
  await expect(page.getByText('31/12/2030')).toBeVisible();
  await expect(page.getByLabel('Date of birth')).toHaveCount(0); // not an input here
  const history = page.getByTestId('change-history');
  await expect(history).toContainText('Changed Mobile number');
  await expect(history).toContainText('0771234567');
  await expect(history).toContainText('0712223344');
  await expect(history).not.toContainText('ScaleRecalculated');
  expectNoConsoleErrors(errors);
});

test('FIX-8: the business edit dialog edits employee split, exact turnover and registration type; the size follows; a manual size stays', async ({ page }) => {
  const errors = await openAs(page, token);
  const { participantId } = await draftApplication(api, { name: `Fix Biz ${rnd()}` });
  await page.goto(`/participants/${participantId}?tab=businesses`);
  await page.getByTitle('Edit business details').first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Registration type').selectOption('PrivateLimited');
  await dialog.getByLabel('Permanent male').fill('120');
  await dialog.getByLabel('Permanent female').fill('90');
  await dialog.getByLabel('Temporary male').fill('20');
  await dialog.getByLabel('Temporary female').fill('10');
  await dialog.getByLabel('Annual turnover, exact amount (LKR)').fill('2500000000');
  await expect(dialog.locator('input[name="employeeCount"]')).toHaveValue('240');
  await dialog.getByRole('button', { name: /Save/ }).click();
  await expect(dialog).toHaveCount(0);
  const biz = ((await api.get(`/participants/${participantId}`)).businessProfiles)[0];
  expect(biz.registrationType).toBe('PrivateLimited');
  expect(biz.employeesPermanentMale).toBe(120);
  expect(biz.employeeCount).toBe(240);
  expect(Number(biz.annualTurnover)).toBe(2500000000);
  expect(biz.isManualScaleOverride).toBe(false);
  expectNoConsoleErrors(errors);
});

test('FIX-9: existing member: the Step 1 date pre-fills Member since; empty Valid until saves as "To verify" with a hint', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `Fix Verify ${rnd()}`;
  await page.goto('/intake/new');
  await page.getByTestId('intake-mode-existing').click();
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await page.getByRole('combobox', { name: 'Gender' }).click();
  await page.getByRole('option', { name: 'Male', exact: true }).click();
  await setDate(page.getByLabel(/^Date of birth/), '1968-07-01');
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`v${rnd()}@example.lk`);
  // Member since is asked here, once, and is required.
  await page.getByRole('button', { name: 'Register General Member' }).click();
  await expect(page.getByTestId('existing-joined-field').getByRole('alert')).toContainText('member since');
  await setDate(page.getByLabel('Member since (date joined)'), '2006-09-12');
  await page.getByRole('button', { name: 'Register General Member' }).click();
  await expect(page.getByTestId('intake-applicant')).toContainText(name, { ignoreCase: true });
  const id = await page.evaluate(() => JSON.parse(sessionStorage.getItem('scci_intake_wizard') ?? '{}').participant?.id);
  await page.getByRole('button', { name: /Skip this step|Continue to Representatives/ }).click();
  await page.getByRole('button', { name: /^(Continue|Skip this step)$/ }).click();
  // Step 4 shows the date from Step 1, and Valid until is optional.
  await expect(page.getByLabel('Member since (required)')).toHaveValue('12/09/2006');
  await page.getByLabel('Membership category (required)').selectOption('IndividualNormal');
  await fillNominee(page);
  await page.getByRole('button', { name: 'Continue to Save' }).click();
  await page.getByRole('button', { name: 'Save as existing member' }).click();
  await expect(page.getByTestId('existing-saved')).toBeVisible();
  await expect(page.getByTestId('existing-member-status')).toContainText('To verify');
  await page.goto(`/participants/${id}?tab=membership`);
  await expect(page.getByTestId('to-verify-hint')).toBeVisible();
  await expect(page.getByTestId('membership-state')).toContainText('to verify');
  await expect(page.locator('body')).not.toContainText('Non-Member Participant');
  await expect(page.locator('body')).toContainText('Member since');
  const kpis = (await api.get('/dashboard/analytics')).kpis;
  expect(kpis.toVerify).toBeGreaterThan(0);
  expectNoConsoleErrors(errors.filter((e) => !/409/.test(e)));
});

test('FIX-12: Admin profile shows no made-up contact: empty values say "Not configured"', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByTestId('admin-tab-profile').click();
  await expect(page.locator('body')).not.toContainText('admin@saborachamber.lk');
  await expect(page.locator('body')).not.toContainText('+94712345678');
  await expect(page.locator('input[type="email"][placeholder="Not configured"]')).toHaveCount(1);
  await expect(page.locator('input[type="tel"][placeholder="Not configured"]')).toHaveCount(1);
  expectNoConsoleErrors(errors);
});

for (const theme of ['light', 'dark']) {
  test(`FIX-12: every Admin Settings screen opens in ${theme} with no console error, no made-up contact and no broken value`, async ({ page }) => {
    const errors = await openAs(page, token);
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    for (const tab of ['profile', 'security', 'metadata', 'signatories', 'fees', 'scale', 'policy', 'users']) {
      await page.goto('/admin/settings');
      await page.getByTestId(`admin-tab-${tab}`).click();
      await page.waitForLoadState('networkidle');
      const text = await page.locator('body').innerText();
      expect(text, `${tab}: made-up contact`).not.toMatch(/admin@saborachamber\.lk|\+94712345678/);
      expect(text, `${tab}: broken value`).not.toMatch(/\bundefined\b|\bNaN\b|\[object Object\]/);
      const width = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(width, `${tab}: horizontal overflow`).toBeLessThanOrEqual(1);
    }
    // Empty chamber details and signatories are called "Not configured", not blank or invented.
    await page.goto('/admin/settings');
    await expect(page.getByText(/not configured/i).first()).toBeVisible();
    expectNoConsoleErrors(errors);
  });
}

test('FIX-10: a registered club affiliate shows in the wing list, search finds it, the Wings tab says "Women\'s Wing"', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `Wing Affiliate ${rnd()}`;
  const res = await api.post('/participants/club-affiliate', { displayName: name, mobile: '0771234567', nic: randomNic(), gender: 'Female', wingType: 'YouthBusinessClub' });
  await page.goto('/wings/YouthBusinessClub');
  await expect(page.getByRole('button', { name: 'Register Non-Member Club Affiliate' })).toBeVisible();
  await page.getByPlaceholder(/Search member by name/).fill(name);
  await expect(page.getByText(name, { exact: false }).first()).toBeVisible();
  const list = (await api.get('/participants?wing=YouthBusinessClub&pageSize=1000&status=active')).items;
  const current = list.filter((p) => (p.wingEnrollments || []).some((w) => w.wingType === 'YouthBusinessClub' && w.isActive && !w.isAlumni)).length;
  const clubs = (await api.get('/dashboard/analytics')).clubs.find((c) => c.code === 'YouthBusinessClub');
  expect(current).toBe(clubs.total);

  // A woman: the Wings tab names the wing the way everything else does.
  await api.post(`/participants/${res.participantId}/wing-enrollments`, { wingType: 'WomensWing', enrolledDate: new Date().toISOString().slice(0, 10) });
  await page.goto(`/participants/${res.participantId}?tab=wings`);
  await expect(page.locator('body')).toContainText("Women Entrepreneurs' Wing");
  await expect(page.locator('body')).not.toContainText('Women Wing');
  expectNoConsoleErrors(errors);
});
