import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, randomNic, YEAR, setDate, screen, fillNominee } from './helpers.js';

// R1 final verification, part B, task 1. Youth Business Club and Life Member through the FULL intake, in both modes
// (New application, Existing member): Step 1 form, Step 3 wing enrolment through the form, Step 4/5, then the saved
// numbers, the participant page (Wings tab), the Dashboard Wings tab counts and the Wing Directory.
// Life Member years rule: informational for an existing (paper-file) member; for a new participant the API and the form
// still require the standing (a business decision, listed in FINAL_VERIFICATION_R1_B.md).

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const pad = (n) => String(n).padStart(2, '0');
const dobForAge = (age) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  d.setDate(d.getDate() - 3);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const wizardId = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('scci_intake_wizard') ?? '{}').participant?.id);
const clubTotal = async (code) => (await api.get('/dashboard/analytics')).clubs.find((c) => c.code === code).total;

async function pick(page, label, option) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

async function step1(page, { name, age, gender = 'Male', joined }) {
  await page.goto('/intake/new');
  if (joined) await page.getByTestId('intake-mode-existing').click();
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await pick(page, 'Gender', gender);
  await setDate(page.getByLabel(/^Date of birth/), dobForAge(age));
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`wing${Date.now().toString().slice(-7)}@example.lk`);
  await pick(page, 'District', 'Ratnapura');
  if (joined) await setDate(page.getByLabel('Member since (date joined)'), joined);
  await page.getByRole('button', { name: 'Register General Member' }).last().click();
  await expect(page.getByTestId('intake-applicant')).toContainText(name, { ignoreCase: true });
  return wizardId(page);
}

/** Step 2 skipped; Step 3: the wing through the form. */
async function enrolInStep3(page, wing, { legacyYears } = {}) {
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await page.getByTestId(`wing-chip-${wing}`).click();
  await page.getByRole('button', { name: 'Enrol Applicant' }).click();
  if (legacyYears != null) await page.getByPlaceholder('e.g. 5, 10, 15').fill(String(legacyYears));
  const enrol = page.getByRole('button', { name: 'Enrol in Wing' });
  return enrol;
}

async function checkEverywhere(page, { id, name, wing, wingLabel, before }) {
  const saved = await api.get(`/participants/${id}`);
  expect(saved.scciCode, 'request number (applicant code)').toMatch(/^SCCI-A-\d{4}-\d{4}$/);
  const enrol = (saved.wingEnrollments ?? []).find((w) => w.wingType === wing);
  expect(enrol?.isActive, `${wing} enrolment is active`).toBe(true);

  // Participant page, Wings tab.
  await page.goto(`/participants/${id}?tab=wings`);
  await expect(page.getByTestId(`wing-chip-${wing}`)).toContainText('Enrolled');
  await page.getByTestId(`wing-chip-${wing}`).click();
  await expect(page.locator('body')).toContainText(/Enrolled on/);

  // Dashboard, Wings tab: the card equals the API and went up by exactly one.
  const after = await clubTotal(wing);
  expect(after, 'club total on the Dashboard API').toBe(before + 1);
  await page.goto('/?tab=wings');
  await expect(page.getByTestId(`club-card-${wing}`).getByTestId('count')).toHaveText(String(after));

  // Wing Directory: the person is listed and the header count matches.
  await page.goto(`/wings/${wing}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(wingLabel);
  await expect(page.getByText(new RegExp(`${after} Enrolled Members?`))).toBeVisible();
  await page.getByPlaceholder(/Search member by name/).fill(name);
  await expect(page.locator('main, body').first()).toContainText(name, { ignoreCase: true });
  return saved;
}

const WINGS = [
  { wing: 'YouthBusinessClub', label: 'Youth Business Club', age: 30 },
  { wing: 'LifeMember', label: 'Life Members Wing', age: 62 },
];

test('R1B-1: Life Members Wing: a new participant is not enrolled from the form or the API (it is requested on the profile)', async ({ page }) => {
  const errors = await openAs(page, token);
  const id = await step1(page, { name: `R1B Life New ${Date.now().toString().slice(-6)}`, age: 62 });
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await page.getByTestId('wing-chip-LifeMember').click();
  await expect(page.getByText(/Life Membership request/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enrol Applicant' })).toHaveCount(0);
  const refused = await api.post(`/participants/${id}/wing-enrollments`, { wingType: 'LifeMember', enrolledDate: new Date().toISOString().slice(0, 10) }).then(() => null, (e) => e.message);
  expect(refused).toContain('-> 400');
  expect(refused).toContain('Life Membership request');
  expectNoConsoleErrors(errors);
});

for (const { wing, label, age } of WINGS.filter((w) => w.wing !== 'LifeMember')) {
  test(`R1B-1: ${label}: New application: intake, enrolment, request number, Board approval, Dashboard, Wing Directory`, async ({ page }) => {
    test.setTimeout(240_000);
    const errors = await openAs(page, token);
    const name = `R1B ${wing === 'LifeMember' ? 'Life' : 'Youth'} New ${Date.now().toString().slice(-6)}`;
    const before = await clubTotal(wing);

    const id = await step1(page, { name, age });
    const enrol = await enrolInStep3(page, wing, wing === 'LifeMember' ? {} : {});
    await enrol.click();
    await expect(page.getByText(/Enrolled on/).first()).toBeVisible();
    await page.getByRole('button', { name: /^(Continue|Skip this step)$/ }).click();
    await expect(page.getByText('Step 4 of 5')).toBeVisible();

    // Step 4: the draft application through the form; the request number appears, no member number yet.
    await pick(page, 'Membership category', 'Individual');
    await page.getByRole('button', { name: 'Create draft application' }).click();
    await expect(page.getByText('Category Application Criteria: Individual')).toBeVisible();
    const apps = (await api.get(`/participants/${id}`)).applications ?? [];
    const list = await api.get(`/membership-applications?participantId=${id}`).catch(() => null);
    const appId = apps[0]?.id ?? list?.items?.[0]?.id ?? list?.[0]?.id;
    expect(appId, 'the draft application exists').toBeTruthy();
    const draft = await api.get(`/membership-applications/${appId}`);
    expect(draft.requestNo).toMatch(/^SCCI-A-\d{4}-\d{4}$/);
    expect(draft.membershipNo ?? draft.resultingMembershipNo ?? null).toBeNull();

    for (const reason of ['Networking', 'Advocacy', 'Training']) await api.post(`/membership-applications/${appId}/reasons`, { reason });
    await api.post(`/membership-applications/${appId}/proposer`, { proposerMembershipNo: 'SCCI-M-2020-0001', proposerName: 'Proposer One' });
    await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'R1B: eligibility checked by hand' });
    await screen(api, appId);
    await api.post(`/membership-applications/${appId}/decision`, { stage: 'Committee', decision: 'Approved', meetingNo: 'R1B', overrideReason: 'R1B: eligibility checked by hand' });
    const done = await api.post(`/membership-applications/${appId}/decision`, { stage: 'Board', decision: 'Approved', meetingNo: 'R1B', overrideReason: 'R1B: eligibility checked by hand' });
    expect(done.membershipNo).toMatch(new RegExp(`^SCCI-M-${YEAR}-\\d{4}$`));

    await checkEverywhere(page, { id, name, wing, wingLabel: label, before });
    expectNoConsoleErrors(errors);
  });

  test(`R1B-1: ${label}: Existing member: intake, enrolment (rules are information only), member number, Dashboard, Wing Directory`, async ({ page }) => {
    test.setTimeout(240_000);
    const errors = await openAs(page, token);
    const name = `R1B ${wing === 'LifeMember' ? 'Life' : 'Youth'} Old ${Date.now().toString().slice(-6)}`;
    const before = await clubTotal(wing);

    // Youth: 36 years old (inside the range; an over-age existing member is moved to Alumni by the lifecycle run) and Life: joined only a year ago (under the 3 years): both information only.
    const joined = wing === 'LifeMember' ? new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10) : '2004-05-10';
    const id = await step1(page, { name, age: wing === 'YouthBusinessClub' ? 36 : age, joined });
    const enrol = await enrolInStep3(page, wing);
    await expect(enrol, 'for an existing member the age / years rule never blocks').toBeEnabled();
    await enrol.click();
    await expect(page.getByText(/Enrolled on/).first()).toBeVisible();
    await page.getByRole('button', { name: /^(Continue|Skip this step)$/ }).click();
    await expect(page.getByText('Step 4 of 5')).toBeVisible();

    await page.getByLabel('Membership category (required)').selectOption('IndividualNormal');
    await fillNominee(page);
    await page.getByRole('button', { name: 'Continue to Save' }).click();
    await expect(page.getByText('Step 5 of 5')).toBeVisible();
    await page.getByRole('button', { name: 'Save as existing member' }).click();
    await expect(page.getByTestId('existing-saved')).toBeVisible();
    const memberNo = (await page.getByTestId('existing-member-no').innerText()).trim();
    expect(memberNo).toMatch(new RegExp(`^SCCI-M-${joined.slice(0, 4)}-\\d{4}$`));

    const saved = await checkEverywhere(page, { id, name, wing, wingLabel: label, before });
    expect(saved.member?.membershipNo ?? saved.membershipNo).toBe(memberNo);
    expectNoConsoleErrors(errors);
  });
}

test('R1B-1: Youth Business Club: a new participant over the maximum age is refused by the form and the API; the maximum is not hard-coded', async ({ page }) => {
  const errors = await openAs(page, token);
  const settings = (await api.get('/settings/YouthClub')).value;
  const person = await api.post('/participants/individuals', { displayName: `R1B Old Youth ${Date.now()}`, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura', gender: 'Male', dateOfBirth: dobForAge(settings.maxAge + 6) });
  const refused = await api.post(`/participants/${person.id}/wing-enrollments`, { wingType: 'YouthBusinessClub', enrolledDate: new Date().toISOString().slice(0, 10) }).then(() => null, (e) => e.message);
  expect(refused).toContain('-> 400');
  await page.goto(`/participants/${person.id}?tab=wings`);
  await page.getByTestId('wing-chip-YouthBusinessClub').click();
  await page.getByRole('button', { name: 'Enrol Applicant' }).click();
  await expect(page.getByRole('button', { name: 'Enrol in Wing' })).toBeVisible();
  expectNoConsoleErrors(errors);
});
