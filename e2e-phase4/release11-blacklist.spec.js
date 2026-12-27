import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { API, apiClient, login, openAs, randomNic, setDate } from './helpers.js';

// Release 1.1: the Blacklisted state. Screenshots go to E2E_SHOTS_DIR (default test-results/blacklist).

const SHOTS = process.env.E2E_SHOTS_DIR || 'test-results/blacklist';
const tag = `Black ${Date.now().toString().slice(-7)}`;
const oldNic = randomNic();
// The 12-digit form of the same number.
const newNic = `19${oldNic.slice(0, 5)}0${oldNic.slice(5, 9)}`;
const WHY = 'Cheque fraud confirmed by the Board';

let token;
let officer;
let api;
let person;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  await mkdir(SHOTS, { recursive: true });
  person = (await api.post('/participants/individuals', { displayName: `${tag} Person`, nic: oldNic, mobile: '0771234567', gender: 'Male', dateOfBirth: '1980-01-01', district: 'Ratnapura' })).id;
  await api.post(`/ratings/${person}/entries`, { colour: 'Yellow' });

  const username = `bl-officer-${Date.now().toString().slice(-6)}`;
  const temporary = 'Temp-Officer-2026!';
  const password = 'Officer-Black-2026!';
  await api.post('/admin/users', { username, displayName: 'Blacklist Officer', role: 'MembershipOfficer', temporaryPassword: temporary });
  const signIn = async (pw) => (await (await request.post(`${API}/auth/login`, { data: { username, password: pw } })).json()).token;
  const first = await signIn(temporary);
  await request.post(`${API}/auth/change-password`, { headers: { Authorization: `Bearer ${first}` }, data: { currentPassword: temporary, newPassword: password, confirmPassword: password } });
  officer = await signIn(password);
});

const theme = (page, value) =>
  page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), value);
const popup = (page) => page.getByTestId('blacklist-popup');
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png`, animations: 'disabled' });
// The refused save is expected: only other console errors fail a test.
const unexpected = (errors) => errors.filter((e) => !/409|Conflict/.test(e));

async function fillIntake(page, name, nic) {
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('NIC / Identification').fill(nic);
}

async function fillRest(page) {
  await page.getByRole('combobox', { name: 'Gender' }).click();
  await page.getByRole('option', { name: 'Male', exact: true }).click();
  await setDate(page.getByLabel(/^Date of birth/), '1980-01-01');
  await page.getByLabel('Mobile number').fill('0771234567');
}

const openRatingDialog = async (page) => {
  await page.goto(`/participants/${person}?tab=rating`);
  await page.getByTestId('rating-add').click();
};

test('an administrator blacklists a person in the rating dialog; staff have no button', async ({ browser }) => {
  const staff = await browser.newPage();
  await openAs(staff, officer);
  await openRatingDialog(staff);
  await expect(staff.getByTestId('star-picker')).toBeVisible();
  await expect(staff.getByRole('button', { name: /Blacklist this person/ })).toHaveCount(0);
  await staff.close();

  const page = await browser.newPage();
  await theme(page, 'light');
  const errors = await openAs(page, token);
  await openRatingDialog(page);
  await page.getByRole('button', { name: /Blacklist this person/ }).click();
  const form = page.getByTestId('blacklist-form');
  await expect(form).toContainText('Blacklisting is a serious action');
  const confirm = page.getByTestId('blacklist-confirm');
  await expect(confirm).toBeDisabled();
  await form.getByLabel('Reason').fill(WHY);
  await form.getByLabel('Type BLACKLIST to confirm').fill('blacklist');
  await expect(confirm).toBeDisabled();
  await form.getByLabel('Type BLACKLIST to confirm').fill('BLACKLIST');
  await expect(confirm).toHaveCSS('background-color', 'rgb(220, 38, 38)');
  await shot(page, 'dialog-blacklist-light');
  await confirm.click();

  await expect(page.getByTestId('blacklist-banner')).toContainText(`Blacklisted — ${WHY} (since `);
  const row = page.getByTestId('rating-log-row').first();
  await expect(row).toContainText('Blacklisted');
  await expect(row.getByRole('img', { name: 'Blacklisted person' })).toBeVisible();
  await expect(row.getByRole('button')).toHaveCount(0);
  const pill = row.getByRole('img', { name: 'Blacklisted person' });
  await expect(pill).toHaveCSS('background-color', 'rgb(17, 24, 39)');
  await expect(pill).toHaveCSS('color', 'rgb(255, 255, 255)');
  await shot(page, 'profile-banner-light');
  expect(errors).toEqual([]);
  await page.close();
});

test('New Intake with that NIC shows the popup and blocks; staff have no override', async ({ page }) => {
  await theme(page, 'light');
  const errors = await openAs(page, officer);
  await page.goto('/intake/new');
  await fillIntake(page, `${tag} Again`, newNic);
  await expect(popup(page)).toBeVisible();
  await expect(popup(page)).toHaveAttribute('role', 'alertdialog');
  for (const text of ['BLACKLISTED PERSON', 'Registration and services are blocked', `${tag} Person`, oldNic, WHY, 'This person cannot be registered or given any chamber service.']) {
    await expect(popup(page)).toContainText(text);
  }
  await expect(popup(page).getByRole('button', { name: 'Admin override…' })).toHaveCount(0);
  await shot(page, 'popup-staff-light');
  await popup(page).getByRole('button', { name: 'Cancel this application' }).click();
  await expect(popup(page)).toHaveCount(0);
  await expect(page.getByLabel('NIC / Identification')).toHaveValue('');

  // Saving is refused by the server too: with the typing check silenced (as if blacklisted a moment later), the popup
  // comes from the save itself.
  await page.route('**/api/ratings/blacklist/check**', (route) => route.fulfill({ json: { matches: [] } }));
  await page.goto('/intake/new');
  await fillIntake(page, `${tag} Again`, newNic);
  await fillRest(page);
  await page.getByRole('button', { name: 'Register General Member' }).click();
  await expect(popup(page)).toBeVisible();
  await popup(page).getByRole('button', { name: 'Cancel this application' }).click();
  const found = await api.get(`/participants?pageSize=10&search=${encodeURIComponent(`${tag} Again`)}`);
  expect(found.items).toHaveLength(0);
  expect(unexpected(errors)).toEqual([]);
});

test('an administrator overrides with a reason: registered once and written into the history', async ({ page }) => {
  // One NIC is one person: the flagged account gives up this number (the blacklist keeps it) before it is used again.
  await api.put(`/participants/${person}`, { nic: randomNic() });
  await theme(page, 'dark');
  const errors = await openAs(page, token);
  await page.goto('/intake/new');
  await fillIntake(page, `${tag} Override`, newNic);
  await expect(popup(page)).toBeVisible();
  await expect(popup(page).getByRole('button', { name: 'Cancel this application' })).toHaveCSS('background-color', 'rgb(220, 38, 38)');
  await shot(page, 'popup-admin-dark');
  await popup(page).getByRole('button', { name: 'Admin override…' }).click();
  const go = popup(page).getByRole('button', { name: 'Override once and continue' });
  await expect(go).toBeDisabled();
  await popup(page).getByLabel('Override reason').fill('Board approved this one registration');
  await go.click();
  await expect(popup(page)).toHaveCount(0);
  await expect(page.getByTestId('blacklist-notice')).toBeVisible();
  await fillRest(page);
  await page.getByRole('button', { name: 'Register General Member' }).click();
  await expect.poll(async () => (await api.get(`/participants?pageSize=10&search=${encodeURIComponent(`${tag} Override`)}`)).items.length).toBe(1);

  await page.goto(`/participants/${person}?tab=rating`);
  const line = page.getByTestId('rating-log-row').filter({ hasText: 'Admin override' });
  await expect(line).toContainText('New individual registration');
  await expect(line).toContainText('Board approved this one registration');
  await shot(page, 'history-override-dark');
  expect(unexpected(errors)).toEqual([]);
});

for (const mode of ['light', 'dark']) {
  test(`${mode} theme: the Ratings page has a Blacklisted chip and a highlighted row`, async ({ page }) => {
    await theme(page, mode);
    const errors = await openAs(page, token);
    await page.goto('/ratings');
    await page.getByLabel('Search ratings').fill(`${tag} Person`);
    const filter = page.getByTestId('ratings-rating-filter');
    await expect(filter.getByTestId('rating-filter-divider')).toBeVisible();
    await filter.getByRole('button', { name: 'Blacklisted person' }).click();
    const rows = page.getByTestId('ratings-row');
    await expect(rows).toHaveCount(1);
    await expect(rows).toHaveClass(/blacklist-row/);
    const pill = rows.getByRole('img', { name: 'Blacklisted person' });
    await expect(pill).toHaveText('Blacklisted');
    await expect(pill).toHaveCSS('background-color', mode === 'light' ? 'rgb(17, 24, 39)' : 'rgb(2, 6, 15)');
    if (mode === 'dark') await expect(pill).toHaveCSS('border-top-color', 'rgb(248, 113, 113)');
    const red = mode === 'light' ? 'rgb(220, 38, 38)' : 'rgb(248, 113, 113)';
    expect(await rows.locator('td').first().evaluate((el) => getComputedStyle(el).boxShadow)).toContain(red);
    await shot(page, `ratings-${mode}`);
    await page.goto(`/participants/${person}?tab=rating`);
    await expect(page.getByTestId('blacklist-banner')).toBeVisible();
    await shot(page, `banner-${mode}`);
    expect(errors).toEqual([]);
  });
}

test('an administrator removes a blacklist added by mistake, and intake works again', async ({ page }) => {
  // The account made under the override goes first, so the number is free to register again.
  const [made] = (await api.get(`/participants?pageSize=10&search=${encodeURIComponent(`${tag} Override`)}`)).items;
  await api.patch(`/participants/${made.id}/status`, { isActive: false });
  await api.post(`/participants/${made.id}/purge`, { reason: 'E2E blacklist tidy-up' });

  await theme(page, 'dark');
  const errors = await openAs(page, token);
  await openRatingDialog(page);
  const form = page.getByTestId('blacklist-form');
  await expect(form).toContainText('You are removing a blacklist');
  const confirm = page.getByTestId('blacklist-confirm');
  await form.getByLabel('Reason for this correction').fill('Added to the wrong person by mistake');
  await expect(confirm).toBeDisabled();
  await form.getByLabel('Type REMOVE to confirm').fill('REMOVE');
  await expect(confirm).toHaveCSS('background-color', 'rgb(180, 83, 9)');
  await shot(page, 'dialog-remove-dark');
  await confirm.click();
  await expect(page.getByTestId('blacklist-banner')).toHaveCount(0);
  await expect(page.getByTestId('rating-log-row').filter({ hasText: 'Blacklist removed' }).getByRole('img', { name: '3 out of 5 stars, Average' })).toBeVisible();

  // The same number registers again, with no popup.
  await page.goto('/intake/new');
  await fillIntake(page, `${tag} After`, newNic);
  await fillRest(page);
  await page.getByRole('button', { name: 'Register General Member' }).click();
  await expect.poll(async () => (await api.get(`/participants?pageSize=10&search=${encodeURIComponent(`${tag} After`)}`)).items.length).toBe(1);
  await expect(popup(page)).toHaveCount(0);
  expect((await api.get(`/ratings/blacklist/check?nic=${newNic}`)).matches).toHaveLength(0);
  expect(errors).toEqual([]);
});
