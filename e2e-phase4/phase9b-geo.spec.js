import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, randomNic, setDate } from './helpers';

// P9b: district / DS division / GN division dependent dropdowns, add a missing division on the spot (Admin), Edit Profile,
// Existing-member entry and Admin Settings > Master lists. Light and dark.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const stamp = () => Date.now().toString().slice(-7);
const trigger = (page, kind) => page.getByTestId(`geo-${kind}`);

async function choose(page, trig, option) {
  await trig.click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

async function fillGeneral(page, name) {
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await page.getByRole('combobox', { name: 'Gender' }).click();
  await page.getByRole('option', { name: 'Male', exact: true }).click();
  await setDate(page.getByLabel(/^Date of birth/), '1980-04-12');
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`geo${stamp()}@example.lk`);
}

test('P9b: default Ratnapura, all districts, dependent DS / GN, reset, add a GN on the spot, save and reopen', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `Geo Person ${stamp()}`;
  const gn = `Geo Gn ${stamp()}`;
  await page.goto('/intake/new');
  await expect(page.getByLabel('Full name')).toBeVisible();

  // Default district is Ratnapura; the DS list is Ratnapura's, the GN list waits for a DS.
  await expect(trigger(page, 'district')).toContainText('Ratnapura');
  await expect(trigger(page, 'gn')).toBeDisabled();

  // All 25 districts, searchable.
  await trigger(page, 'district').click();
  await expect(page.getByRole('listbox', { name: 'District' }).getByRole('option')).toHaveCount(25);
  await page.getByLabel('Search District').fill('colo');
  await expect(page.getByRole('listbox', { name: 'District' }).getByRole('option')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(trigger(page, 'district')).toContainText('Colombo');

  // Another district shows its own DS list.
  await trigger(page, 'ds').click();
  await expect(page.getByRole('option', { name: 'Kesbewa', exact: true })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Balangoda', exact: true })).toHaveCount(0);
  await page.getByRole('option', { name: 'Kesbewa', exact: true }).click();
  await expect(trigger(page, 'ds')).toContainText('Kesbewa');

  // Changing the district resets DS and GN.
  await choose(page, trigger(page, 'district'), 'Ratnapura');
  await expect(trigger(page, 'ds')).not.toContainText('Kesbewa');
  await choose(page, trigger(page, 'ds'), 'Balangoda');
  await trigger(page, 'gn').click();
  await page.getByRole('option').first().click();
  await expect(trigger(page, 'gn')).not.toContainText('Select GN');
  await choose(page, trigger(page, 'ds'), 'Pelmadulla'); // DS change resets GN
  await expect(trigger(page, 'gn')).toContainText('Select GN');

  // Add a missing GN division on the spot (Admin): saved in the master list and selected at once.
  await trigger(page, 'gn').click();
  await page.getByTestId('geo-gn-add-new').click();
  await page.getByTestId('geo-gn-new-name').fill(gn);
  await page.getByTestId('geo-gn-add-save').click();
  await expect(trigger(page, 'gn')).toContainText(gn, { ignoreCase: true });

  // A duplicate gets a friendly message (the same name, other letter case).
  await trigger(page, 'gn').click();
  await page.getByTestId('geo-gn-add-new').click();
  await page.getByTestId('geo-gn-new-name').fill(gn.toUpperCase());
  await page.getByTestId('geo-gn-add-save').click();
  await expect(page.getByTestId('geo-gn-add-error')).toContainText(/already exists/);
  await page.keyboard.press('Escape');

  await fillGeneral(page, name);
  await page.getByRole('button', { name: 'Register General Member' }).click();
  await expect(page.getByTestId('intake-applicant')).toContainText(name, { ignoreCase: true });

  // Saved with the new GN; it is in the master list for everyone.
  const found = await api.get(`/participants?search=${encodeURIComponent(name)}&pageSize=5`);
  const p = await api.get(`/participants/${found.items[0].id}`);
  expect(p.district).toBe('Ratnapura');
  expect(p.dsDivision).toBe('Pelmadulla');
  expect(p.gnDivision.toLowerCase()).toBe(gn.toLowerCase());
  const tree = await api.get('/geo');
  const pel = tree.districts.find((d) => d.name === 'Ratnapura').dsDivisions.find((s) => s.name === 'Pelmadulla');
  expect(pel.gnDivisions.some((g) => g.name.toLowerCase() === gn.toLowerCase())).toBe(true);

  // Reopen the member: Edit Profile shows the saved values, a DS can be added in a non-default district.
  await page.goto(`/participants/${p.id}`);
  await page.getByRole('button', { name: 'Edit Profile' }).click();
  await expect(page.getByTestId('edit-geo-district')).toContainText('Ratnapura');
  await expect(page.getByTestId('edit-geo-ds')).toContainText('Pelmadulla');
  await expect(page.getByTestId('edit-geo-gn')).toContainText(gn, { ignoreCase: true });
  const ds = `Geo Ds ${stamp()}`;
  await choose(page, page.getByTestId('edit-geo-district'), 'Galle');
  await expect(page.getByTestId('edit-geo-ds')).not.toContainText('Pelmadulla'); // reset
  await page.getByTestId('edit-geo-ds').click();
  await page.getByTestId('edit-geo-ds-add-new').click();
  await page.getByTestId('edit-geo-ds-new-name').fill(ds);
  await page.getByTestId('edit-geo-ds-add-save').click();
  await expect(page.getByTestId('edit-geo-ds')).toContainText(ds, { ignoreCase: true });
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByRole('heading', { name: 'Edit Participant Details' })).toHaveCount(0);
  const saved = await api.get(`/participants/${p.id}`);
  expect(saved.district).toBe('Galle');
  expect(saved.dsDivision.toLowerCase()).toBe(ds.toLowerCase());
  expectNoConsoleErrors(errors);
});

test('P9b: Existing-member entry uses the same dropdowns (default Ratnapura, another district, add a DS)', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/intake/new');
  await page.getByTestId('intake-mode-existing').click();
  await expect(trigger(page, 'district')).toContainText('Ratnapura');
  await choose(page, trigger(page, 'district'), 'Kandy');
  await expect(trigger(page, 'ds')).toContainText('Select DS');
  await trigger(page, 'ds').click();
  await expect(page.getByRole('option', { name: 'Akurana', exact: true })).toBeVisible();
  const ds = `Geo Ds ${stamp()}`;
  await page.getByTestId('geo-ds-add-new').click();
  await page.getByTestId('geo-ds-new-name').fill(ds);
  await page.getByTestId('geo-ds-add-save').click();
  await expect(trigger(page, 'ds')).toContainText(ds, { ignoreCase: true });
  await fillGeneral(page, `Geo Existing ${stamp()}`);
  { const joined = page.getByLabel('Member since (date joined)'); if (await joined.count()) await setDate(joined, '2004-05-10'); }
  await page.getByRole('button', { name: 'Register General Member' }).click();
  await expect(page.getByTestId('intake-applicant')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('P9b: the dropdown looks right and works by keyboard in light and dark', async ({ page }) => {
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto('/intake/new');
    await trigger(page, 'district').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox', { name: 'District' })).toBeVisible();
    await page.keyboard.type('mat');
    await page.keyboard.press('Enter');
    await expect(trigger(page, 'district')).toContainText(/Matara|Matale/);
    await trigger(page, 'ds').click();
    await expect(page.getByRole('listbox', { name: /DS Division/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
  }
  expectNoConsoleErrors(errors);
});

test('P9b-3: Admin Settings > Master lists: view districts, add and rename a DS and a GN, filter by district', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Policies & DB Maintenance/ }).click();
  const panel = page.getByTestId('master-lists');
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId('master-districts').getByRole('listitem')).toHaveCount(25);
  await expect(panel.getByTestId('master-ds').getByRole('listitem').filter({ hasText: 'Balangoda' })).toBeVisible();

  await panel.getByLabel('Master list district').selectOption('Matara');
  const ds = `Geo Ml ${stamp()}`;
  await panel.getByTestId('master-ds-input').fill(ds);
  await panel.getByTestId('master-ds-add').click();
  const row = panel.getByTestId('master-ds').getByRole('listitem').filter({ hasText: ds });
  await expect(row).toBeVisible();
  // a duplicate shows a friendly message
  await panel.getByTestId('master-ds-input').fill(ds.toUpperCase());
  await panel.getByTestId('master-ds-add').click();
  await expect(panel.getByRole('alert')).toContainText(/already exists/);

  // rename
  await row.getByRole('button', { name: `Rename ${ds}` }).click();
  await page.getByLabel(`New name for ${ds}`).fill(`${ds} B`);
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(panel.getByTestId('master-ds').getByRole('listitem').filter({ hasText: `${ds} B` })).toBeVisible();

  // GN under that DS
  await panel.getByLabel('Master list DS division').selectOption(`${ds} B`);
  await panel.getByTestId('master-gn-input').fill('Geo Ml Gn');
  await panel.getByTestId('master-gn-add').click();
  await expect(panel.getByTestId('master-gn').getByRole('listitem').filter({ hasText: 'Geo Ml Gn' })).toBeVisible();
  // The duplicate above is answered with a 409 on purpose; the browser logs that one line.
  expectNoConsoleErrors(errors.filter((e) => !e.includes('409')));
});
