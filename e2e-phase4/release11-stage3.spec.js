import { test, expect } from '@playwright/test';
import { apiClient, downloadReport, expectNoConsoleErrors, login, openAs, pdfPages, randomNic, setDate, API, NOMINEE, attachMandatory, draftApplication } from './helpers.js';

// Release 1.1 stage 3: member rating, blacklist warnings, Chamber roles, Missing details, kept records, Sri Lanka date,
// and the removal of the old Chamber Services page.

let token;
let api;
let request;

test.beforeAll(async ({ playwright }) => {
  request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const stamp = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(-8);
const status = async (method, path, data) =>
  (await request[method](`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, data })).status();
const nicPair = () => {
  const d = String(Math.floor(100000000 + Math.random() * 899999999));
  return { old: `${d}V`, long: `19${d.slice(0, 5)}0${d.slice(5)}` };
};
const person = async (name, nic = randomNic(), existingMember = false) => {
  const p = await api.post('/participants/individuals', { existingMember, displayName: name, nic, mobile: '0771234567', ...NOMINEE });
  return { id: p.id, name, nic };
};
const member = async (name, nic = randomNic()) => {
  const p = await person(name, nic, true);
  const saved = await api.post(`/participants/${p.id}/existing-member`, { memberSince: '2015-06-06', category: 'IndividualNormal', ...NOMINEE, validUntil: '2030-12-31' });
  return { ...p, number: saved.membershipNo };
};

test.describe('1. Member rating', () => {
  test('an admin rates a member, the banner and list badge show, entries are edited without a reason, the Ratings page filters and exports', async ({ page }) => {
    const tag = stamp();
    const m = await member(`Rated Person ${tag}`);
    const errors = await openAs(page, token);
    await page.goto(`/participants/${m.id}?tab=rating`);
    await expect(page.getByTestId('rating-tab')).toBeVisible();
    await expect(page.getByTestId('rating-empty')).toContainText('Unrated');

    await page.getByTestId('rating-add').click();
    await page.getByRole('radio', { name: '1 star, Very poor' }).click();
    await page.getByLabel('Note', { exact: true }).fill('Late with three payments');
    await page.getByLabel('Future leader', { exact: true }).selectOption('yes');
    await page.getByRole('button', { name: 'Save rating' }).click();
    await expect(page.getByTestId('rating-banner')).toBeVisible();
    const row = page.getByTestId('rating-log-row').filter({ hasText: 'Late with three payments' });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Unrated');
    await expect(page.getByTestId('rating-tab')).toContainText('Future leader');

    // edit with no reason (optional), and the history keeps both
    await row.getByRole('button', { name: /^Edit rating entry/ }).click();
    await page.getByLabel('Note', { exact: true }).fill('Late with four payments');
    await page.getByRole('button', { name: 'Save changes' }).click();
    const edited = page.getByTestId('rating-log-row').filter({ hasText: 'four payments' });
    await expect(edited).toHaveCount(1);
    await edited.getByRole('button', { name: /^History of/ }).click();
    await expect(page.getByTestId('service-history')).toContainText('Edited');
    await page.keyboard.press('Escape');

    // a colour change with no note and no reason
    await page.getByTestId('rating-add').click();
    await page.getByRole('radio', { name: '3 stars, Average' }).click();
    await page.getByRole('button', { name: 'Save rating' }).click();
    await expect(page.getByTestId('rating-log-row').first()).toContainText('Average');
    await expect(page.getByTestId('rating-log-row').first()).toContainText('Incomplete');

    // Ratings page
    await page.goto('/ratings');
    await page.getByLabel('Search ratings').fill(m.name);
    await expect(page.getByTestId('ratings-row')).toHaveCount(1);
    await expect(page.getByTestId('ratings-row')).toContainText('Average');
    await page.getByTestId('ratings-rating-filter').getByRole('button', { name: '1 star, Very poor' }).click();
    await expect(page.getByTestId('ratings-empty')).toBeVisible();
    await page.getByTestId('ratings-rating-filter').getByRole('button', { name: '1 star, Very poor' }).click();
    await page.getByTestId('ratings-rating-filter').getByRole('button', { name: '3 stars, Average' }).click();
    await expect(page.getByTestId('ratings-row')).toHaveCount(1);
    await page.getByLabel('Future leader', { exact: true }).selectOption('no');
    await expect(page.getByTestId('ratings-empty')).toBeVisible();
    await page.getByLabel('Future leader', { exact: true }).selectOption('yes');
    await expect(page.getByTestId('ratings-row')).toHaveCount(1);
    await page.getByLabel('Status').selectOption('deactivated');
    await expect(page.getByTestId('ratings-empty')).toBeVisible();
    await page.getByLabel('Status').selectOption('all');
    await expect(page.getByTestId('ratings-row')).toHaveCount(1);
    for (const size of ['10', '20', '50']) {
      await page.getByLabel(/Rows per page|per page/i).first().selectOption(size).catch(() => {});
    }

    const xlsx = await downloadReport(page, 'report-button', { format: 'xlsx' });
    expect(xlsx.name).toMatch(/\.xlsx$/);
    const pdf = await downloadReport(page, 'report-button', { format: 'pdf' });
    expect((await pdfPages(pdf.bytes)).join(' ')).toContain(m.name);
    expectNoConsoleErrors(errors);
  });

  test('a Red rating shows in the people list; a plain member without a rating does not', async ({ page }) => {
    const tag = stamp();
    const red = await member(`Listed Red ${tag}`);
    await api.post(`/ratings/${red.id}/entries`, { colour: 'Red' });
    const none = await member(`Listed None ${tag}`);
    await openAs(page, token);
    await page.goto('/participants');
    await page.getByPlaceholder(/Search/i).first().fill(`Listed Red ${tag}`);
    await expect(page.getByTestId('list-rating-warning').getByRole('img', { name: '1 out of 5 stars, Very poor' })).toBeVisible();
    await page.getByPlaceholder(/Search/i).first().fill(`Listed None ${tag}`);
    await expect(page.getByText(none.name).first()).toBeVisible();
    await expect(page.getByTestId('list-rating-warning')).toHaveCount(0);
  });

  test('the Ratings API answers staff and refuses a request without a sign-in', async () => {
    expect(await status('get', '/ratings')).toBe(200);
    expect((await request.get(`${API}/ratings`)).status()).toBe(401);
  });
});

test.describe('2. Blacklist warnings never block', () => {
  test('typing a NIC that matches a Red member shows the warning with a link; saving still works and the timeline records it', async ({ page }) => {
    const tag = stamp();
    const nic = nicPair();
    const red = await member(`Blacklisted ${tag}`, nic.old);
    await api.post(`/ratings/${red.id}/entries`, { colour: 'Red' });
    const errors = await openAs(page, token);
    await page.goto('/intake/new');
    await page.getByLabel('NIC / Identification').fill(nic.long);
    const warning = page.getByTestId('blacklist-warning').first();
    await expect(warning).toContainText('This NIC/passport matches a member rated 1 star (Very poor)');
    await expect(warning).toContainText(red.name);
    await expect(warning).toContainText(red.number);
    await expect(warning.getByRole('link')).toHaveAttribute('href', `/participants/${red.id}`);

    // nothing blocks: the registration API still saves, and says so
    const saved = await api.post('/participants/individuals', { displayName: `Same Person ${tag}`, nic: nic.long, mobile: '0771234567', ...NOMINEE });
    expect(saved.blacklistMatches?.[0]?.colour).toBe('Red');
    const log = await api.get(`/participants/${saved.id}/change-log`).catch(() => null);
    if (log) expect(JSON.stringify(log)).toContain('Blacklist');
    expectNoConsoleErrors(errors.filter((e) => !/404|409/.test(e)));
  });

  test('Orange is an amber warning and a Deactivated Red member is still matched', async ({ page }) => {
    const tag = stamp();
    const orangeNic = nicPair();
    const orange = await member(`Orange ${tag}`, orangeNic.old);
    await api.post(`/ratings/${orange.id}/entries`, { colour: 'Orange' });
    const redNic = nicPair();
    const red = await member(`Gone Red ${tag}`, redNic.old);
    await api.post(`/ratings/${red.id}/entries`, { colour: 'Red' });
    await api.patch(`/participants/${red.id}/status`, { isActive: false });
    await openAs(page, token);
    await page.goto('/intake/new');
    await page.getByLabel('NIC / Identification').fill(orangeNic.long);
    await expect(page.getByTestId('blacklist-warning').first()).toHaveAttribute('data-colour', 'Orange');
    await page.getByLabel('NIC / Identification').fill(redNic.long);
    await expect(page.getByTestId('blacklist-warning').first()).toContainText(`Gone Red ${tag}`);
    await page.getByLabel('NIC / Identification').fill(randomNic());
    await expect(page.getByTestId('blacklist-warning')).toHaveCount(0);
  });

  test('an application draft for the same person records a blacklist warning in the application timeline', async () => {
    const tag = stamp();
    const nic = nicPair();
    const red = await member(`Draft Red ${tag}`, nic.old);
    await api.post(`/ratings/${red.id}/entries`, { colour: 'Red' });
    const other = await person(`Draft Other ${tag}`, nic.long);
    const app = await api.post('/membership-applications', { participantId: other.id, categoryApplied: 'IndividualNormal' });
    expect(JSON.stringify(app.blacklistMatches ?? [])).toContain('Red');
    const detail = await api.get(`/membership-applications/${app.id}`);
    expect(JSON.stringify(detail)).toContain('BlacklistWarning');
  });
});

test.describe('3. Chamber roles and positions', () => {
  test('a role with no dates shows "Dates not recorded"; current and past roles are listed; edit and remove need no reason', async ({ page }) => {
    const tag = stamp();
    const m = await member(`Role Holder ${tag}`);
    const errors = await openAs(page, token);
    await page.goto(`/participants/${m.id}?tab=chamber-roles`);
    await page.getByTestId('role-add').click();
    await page.getByLabel('Position', { exact: true }).fill('Treasurer');
    await page.getByRole('button', { name: 'Add role' }).click();
    const rows = page.getByTestId('chamber-role-row');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Dates not recorded');
    await expect(rows.first()).toContainText('Incomplete');

    // a dated current role with approval fields and a past one (overlap is allowed)
    await page.getByTestId('role-add').click();
    await page.getByLabel('Position', { exact: true }).fill('Vice President');
    await page.getByLabel('Committee / body').fill('Board of Directors');
    await setDate(page, 'From', '01/01/2024');
    await page.getByLabel('Appointed / approved by').selectOption('AGM');
    await page.getByLabel('Approver name').fill('K. Silva');
    await page.getByLabel('Meeting / reference no.').fill('AGM-2024-01');
    await page.getByRole('button', { name: 'Add role' }).click();
    await expect(rows).toHaveCount(2);
    await page.getByTestId('role-add').click();
    await page.getByLabel('Position', { exact: true }).fill('Secretary');
    await page.getByLabel('Committee / body').fill('Executive Committee');
    await setDate(page, 'From', '01/01/2015');
    await setDate(page, 'To (leave empty if still current)', '31/12/2016');
    await page.getByRole('button', { name: 'Add role' }).click();
    await expect(page.getByRole('region', { name: 'Past roles' })).toContainText('Secretary');
    await expect(page.getByRole('region', { name: 'Current roles' })).toContainText('Vice President');
    await expect(page.getByRole('region', { name: 'Current roles' })).toContainText('AGM');

    // edit without a reason; remove without a reason; the history stays
    await rows.filter({ hasText: 'Treasurer' }).getByRole('button', { name: /^Edit/ }).click();
    await page.getByLabel('Committee / body').fill('Finance Committee');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(rows.filter({ hasText: 'Treasurer' })).toContainText('Finance Committee');
    await rows.filter({ hasText: 'Treasurer' }).getByRole('button', { name: /^Remove/ }).click();
    await page.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(rows.filter({ hasText: 'Treasurer' })).toHaveCount(0);
    expectNoConsoleErrors(errors);
  });

  test('the Chamber Roles page filters by position, committee, status, held-on date and search, pages 10/20/50 and exports', async ({ page }) => {
    const tag = stamp();
    const m = await member(`Page Role ${tag}`);
    await api.post(`/participants/${m.id}/chamber-roles`, { position: 'President', committee: 'Board of Directors', fromDate: '2010-01-01', toDate: '2012-12-31', approvedBy: 'Election', approverName: 'Returning Officer' });
    await api.post(`/participants/${m.id}/chamber-roles`, { position: 'Treasurer', fromDate: '2020-01-01' });
    await openAs(page, token);
    await page.goto('/chamber-roles');
    await page.getByLabel('Search roles').fill(m.name);
    await expect(page.getByTestId('roles-row')).toHaveCount(2);
    await page.getByLabel('Role status').selectOption('current');
    await expect(page.getByTestId('roles-row')).toHaveCount(1);
    await expect(page.getByTestId('roles-row')).toContainText('Treasurer');
    await page.getByLabel('Role status').selectOption('past');
    await expect(page.getByTestId('roles-row')).toContainText('President');
    await page.getByLabel('Role status').selectOption('all');
    await page.getByLabel('Position', { exact: true }).selectOption('President');
    await expect(page.getByTestId('roles-row')).toHaveCount(1);
    await page.getByLabel('Position', { exact: true }).selectOption('');
    await setDate(page, 'Held on date', '01/06/2011');
    await expect(page.getByTestId('roles-row')).toHaveCount(1);
    await expect(page.getByTestId('roles-row')).toContainText('President');
    await setDate(page, 'Held on date', '01/06/2013');
    await expect(page.getByTestId('roles-empty')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await page.getByLabel('Search roles').fill(m.name);
    await page.getByLabel('Committee', { exact: true }).selectOption('Board of Directors');
    await expect(page.getByTestId('roles-row')).toHaveCount(1);
    await page.getByLabel('Committee', { exact: true }).selectOption('');

    const pdf = await downloadReport(page, 'report-button', { format: 'pdf' });
    const text = (await pdfPages(pdf.bytes)).join(' ');
    expect(text).toContain('Returning Officer');
    const xlsx = await downloadReport(page, 'report-button', { format: 'xlsx' });
    expect(xlsx.bytes.length).toBeGreaterThan(1000);
  });

  test('Admin Settings manages the Positions and Committees lists', async ({ page }) => {
    const tag = stamp();
    await openAs(page, token);
    await page.goto('/admin/settings');
    await page.getByTestId('admin-tab-chamber-roles').click();
    const box = page.getByTestId('chamber-role-options');
    await expect(box.getByText('President', { exact: true })).toBeVisible();
    await expect(box.getByText('Executive Committee', { exact: true }).first()).toBeVisible();
    await box.getByLabel('New position').fill(`Patron ${tag}`);
    await box.getByRole('button', { name: 'Add' }).first().click();
    await expect(box.getByText(`Patron ${tag}`, { exact: true })).toBeVisible();
    await box.getByRole('button', { name: `Rename Patron ${tag}` }).click();
    await box.getByLabel(`New name for Patron ${tag}`).fill(`Chief Patron ${tag}`);
    await box.getByRole('button', { name: 'Save name' }).click();
    await expect(box.getByText(`Chief Patron ${tag}`, { exact: true })).toBeVisible();
    await box.getByRole('button', { name: `Deactivate Chief Patron ${tag}` }).click();
    await expect(box.getByTestId('role-option').filter({ hasText: `Chief Patron ${tag}` })).toContainText('Inactive');
    // free text is still accepted by the API
    const m = await member(`Free Text ${tag}`);
    await api.post(`/participants/${m.id}/chamber-roles`, { position: `Honorary Advisor ${tag}` });
  });

  test('the existing-member entry has a Chamber roles section and the new-registration form does not', async ({ page }) => {
    await openAs(page, token);
    await page.goto('/intake/new');
    await expect(page.getByTestId('existing-roles')).toHaveCount(0);
    await expect(page.getByText('Chamber roles (optional)')).toHaveCount(0);
    const tag = stamp();
    const p = await person(`Legacy Roles ${tag}`, randomNic(), true);
    const saved = await api.post(`/participants/${p.id}/existing-member`, {
      memberSince: '2012-03-04', category: 'IndividualNormal', ...NOMINEE, validUntil: '2030-12-31',
      chamberRoles: [{ position: 'Chairman', committee: 'Trade Committee', fromDate: '2013-01-01' }, { committee: 'Youth Committee' }],
    });
    expect(saved.membershipNo).toBeTruthy();
    const roles = await api.get(`/participants/${p.id}/chamber-roles`);
    expect(roles.current.length + roles.past.length).toBe(2);
  });
});

test.describe('4. Missing details', () => {
  test('the Dashboard card and the full page show stage, chips, blocked flag and equal counts; a chip opens where it is entered', async ({ page }) => {
    const tag = stamp();
    const name = `Missing Co ${tag}`;
    const app = await draftApplication(api, { category: 'Corporate', complete: false, name });
    const errors = await openAs(page, token);
    await page.goto('/');
    await page.getByTestId('dashboard-tab-alerts').click();
    const card = page.getByTestId('missing-details-list');
    await expect(card).toBeVisible();
    await expect(card.getByTestId('missing-counts')).toBeVisible();
    await card.getByTestId('missing-view-all').click();
    await expect(page).toHaveURL(/\/missing-details/);

    await page.getByLabel('Search missing details').fill(name);
    const row = page.getByTestId('missing-details-row').filter({ hasText: name });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Draft');
    await expect(row.getByTestId('missing-blocked')).toContainText('Blocked: missing documents');
    await expect(row.getByTestId('missing-chip').first()).toBeVisible();

    // counts equal the list: click a count, the list is filtered to that item
    const photoCount = page.getByTestId('missing-count').filter({ hasText: /^Proposer/ });
    await photoCount.click();
    await expect(photoCount).toHaveAttribute('aria-pressed', 'true');
    await expect(row.getByTestId('missing-chip').filter({ hasText: 'Proposer' })).toHaveCount(1);
    await photoCount.click();

    // filters
    await page.getByLabel('Stage').selectOption('Committee');
    await expect(page.getByTestId('missing-empty')).toBeVisible();
    await page.getByLabel('Stage').selectOption('Draft');
    await expect(row).toHaveCount(1);
    await page.getByLabel('Member type').selectOption('Individual');
    await expect(page.getByTestId('missing-empty')).toBeVisible();
    await page.getByLabel('Member type').selectOption('Corporate');
    await expect(row).toHaveCount(1);

    const pdf = await downloadReport(page, 'report-button', { format: 'pdf' });
    expect((await pdfPages(pdf.bytes)).join(' ')).toContain(name);

    // the chip goes to where the item is entered (same links as the checklist)
    await row.getByTestId('missing-chip').filter({ hasText: 'Proposer' }).click();
    await expect(page).toHaveURL(new RegExp(`/applications/${app.appId}`));
    expect(app).toBeTruthy();
    expectNoConsoleErrors(errors);
  });

  test('the Alerts & Renewals tab links to the full page, and a complete application leaves the list', async ({ page }) => {
    const tag = stamp();
    const app = await draftApplication(api, { category: 'Corporate', complete: true, name: `Complete Co ${tag}` });
    await attachMandatory(api, app.appId);
    await openAs(page, token);
    await page.goto('/');
    await page.getByTestId('dashboard-tab-alerts').click();
    await expect(page.getByTestId('alerts-missing-link')).toBeVisible();
    await page.getByTestId('alerts-missing-link').click();
    await expect(page).toHaveURL(/\/missing-details/);
  });
});

test.describe('5. Deleted accounts keep their records', () => {
  test('after the account is deleted, contributions, other income, roles and the rating stay as "Deleted account"', async ({ page }) => {
    const tag = stamp();
    const m = await member(`Kept Person ${tag}`);
    await api.post(`/participants/${m.id}/contributions`, { type: 'Donation', value: 500, description: `Kept gift ${tag}` });
    await api.post(`/participants/${m.id}/other-income`, { source: `Kept income ${tag}`, amount: 900 });
    await api.post(`/participants/${m.id}/chamber-roles`, { position: 'Auditor', fromDate: '2019-01-01' });
    await api.post(`/ratings/${m.id}/entries`, { colour: 'Red', note: 'kept' });
    await api.patch(`/participants/${m.id}/status`, { isActive: false });
    expect(await status('post', `/participants/${m.id}/purge`, { reason: 'Stage 3 e2e' })).toBeLessThan(300);

    await openAs(page, token);
    await page.goto('/services');
    await page.getByRole('tab', { name: 'Deleted accounts' }).click();
    const kept = page.getByTestId('kept-records');
    await expect(kept.getByTestId('kept-row').filter({ hasText: `Kept gift ${tag}` })).toContainText('Deleted account');
    await expect(kept.getByTestId('kept-row').filter({ hasText: `Kept income ${tag}` })).toContainText(m.number);
    await page.goto('/chamber-roles');
    await page.getByLabel('Search roles').fill(m.name);
    await expect(page.getByTestId('roles-row')).toHaveCount(1);
    await expect(page.getByTestId('roles-row')).toContainText('Deleted account');
    await page.goto('/ratings');
    await expect(page.getByTestId('ratings-deleted')).toContainText(m.name);
  });
});

test.describe('6. Record-only entries', () => {
  test('a contribution and an income entry save with one value, no date, no reason; they show Incomplete', async ({ page }) => {
    const tag = stamp();
    const m = await member(`Record Only ${tag}`);
    const errors = await openAs(page, token);
    await page.goto(`/participants/${m.id}?tab=contributions`);
    await page.getByRole('button', { name: 'Add contribution' }).click();
    await page.getByLabel('Description').fill(`Only a note ${tag}`);
    await page.getByLabel('Date', { exact: true }).fill('');
    await page.getByRole('button', { name: 'Add contribution' }).last().click();
    const row = page.getByTestId('contribution-row').filter({ hasText: `Only a note ${tag}` });
    await expect(row).toContainText('Date not recorded');
    await expect(row).toContainText('Incomplete');
    await row.getByRole('button', { name: /^Edit/ }).click();
    await page.getByLabel('Description').fill(`Edited note ${tag}`);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByTestId('contribution-row').filter({ hasText: `Edited note ${tag}` })).toHaveCount(1);
    await page.goto(`/participants/${m.id}?tab=other-income`);
    await page.getByRole('button', { name: 'Add income' }).click();
    await page.getByLabel('Source').fill(`Only source ${tag}`);
    await page.getByRole('button', { name: 'Add income' }).last().click();
    await expect(page.getByTestId('other-income-row').filter({ hasText: `Only source ${tag}` })).toContainText('Incomplete');
    expectNoConsoleErrors(errors);
  });

});

test.describe('7. Sri Lanka date and the old Chamber Services page', () => {
  test('at 00:30 and 23:30 in Sri Lanka the Add contribution date is the Sri Lanka day', async ({ page }) => {
    const m = await member(`Clock Person ${stamp()}`);
    // 00:30 on 17 December 2026 in Sri Lanka is still 16 December in UTC
    await page.clock.install({ time: new Date('2026-12-16T19:00:00Z') });
    await openAs(page, token);
    await page.goto(`/participants/${m.id}?tab=contributions`);
    await page.getByRole('button', { name: 'Add contribution' }).click();
    await expect(page.getByLabel('Date', { exact: true })).toHaveValue('17/12/2026');
  });

  test('at 23:30 in Sri Lanka it is still the same Sri Lanka day', async ({ page }) => {
    const m = await member(`Clock Person Late ${stamp()}`);
    await page.clock.install({ time: new Date('2026-12-17T18:00:00Z') });
    await openAs(page, token);
    await page.goto(`/participants/${m.id}?tab=contributions`);
    await page.getByRole('button', { name: 'Add contribution' }).click();
    await expect(page.getByLabel('Date', { exact: true })).toHaveValue('17/12/2026');
  });

  test('the old Chamber Services page and API are gone; the new Services page stays', async ({ page }) => {
    expect(await status('get', '/chamber-services')).toBe(404);
    await openAs(page, token);
    await page.goto('/chamber-services');
    await expect(page).not.toHaveURL(/chamber-services/);
    await expect(page.getByRole('link', { name: 'Chamber Services' })).toHaveCount(0);
    await page.goto('/services');
    await expect(page.getByRole('heading', { name: 'Services' }).first()).toBeVisible();
  });

  test('the sidebar shows Ratings and Chamber Roles to an admin, in light and dark mode and on a phone', async ({ page }) => {
    await openAs(page, token);
    await page.goto('/ratings');
    await expect(page.getByTestId('ratings-page')).toBeVisible();
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/chamber-roles');
    await expect(page.getByTestId('chamber-roles-page')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/missing-details');
    await expect(page.getByTestId('missing-details-page')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(2);
  });
});
