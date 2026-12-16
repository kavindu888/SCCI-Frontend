import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, randomNic, setDate, API, NOMINEE } from './helpers.js';

// Release 1.1 stage 2: services catalog, service records, non-member recipients, and the member tabs Services,
// Contributions and Other income.

let token;
let api;
let request;
let catalog;

test.beforeAll(async ({ playwright }) => {
  request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  catalog = await api.get('/service-catalog');
});

const stamp = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(-8);
const status = async (method, path, data) =>
  (await request[method](`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, data })).status();
const today = () => new Date().toISOString().slice(0, 10);

const service = (category, name) => {
  const c = catalog.find((x) => x.name === category);
  return { categoryId: c.id, id: c.services.find((s) => s.name === name).id };
};
const newService = async () => {
  const category = await api.post('/service-catalog/categories', { name: `E2E category ${stamp()}` });
  const type = await api.post('/service-catalog/services', { categoryId: category.id, name: `E2E service ${stamp()}` });
  return { categoryId: category.id, id: type.id };
};
const person = async (name, nic = randomNic()) => {
  const p = await api.post('/participants/individuals', { displayName: name, nic, mobile: '0771234567', ...NOMINEE });
  return { id: p.id, name, nic };
};
const record = (serviceTypeId, who, extra = {}) =>
  api.post('/service-records', { serviceTypeId, dateGiven: today(), isPaid: false, ...who, ...extra });
const outsider = (name, nic = randomNic()) => ({ recipient: { fullName: name, nic, mobile: '0719998887', organisation: 'Gem Traders' } });

test.describe('1. Catalog in Admin Settings', () => {
  test('the defaults are there; a category and a service are added, renamed, hidden and listed in the history', async ({ page }) => {
    const tag = stamp();
    const errors = await openAs(page, token);
    await page.goto('/admin/settings');
    await page.getByTestId('admin-tab-services').click();
    const manager = page.getByTestId('service-catalog-manager');
    for (const name of ['Training & Workshops', 'Trade Promotion', 'Letters & Documents', 'Advisory', 'Networking', 'Other', 'Visa recommendation letter']) {
      await expect(manager.getByText(name, { exact: true })).toBeVisible();
    }

    await manager.getByLabel('New category name').fill(`Events ${tag}`);
    await manager.getByRole('button', { name: 'Add category' }).click();
    await expect(manager.getByText(`Events ${tag}`, { exact: true })).toBeVisible();

    await manager.getByLabel(`New service in Events ${tag}`).fill(`Gala ${tag}`);
    await manager.getByRole('button', { name: `Add service to Events ${tag}` }).click();
    await expect(manager.getByText(`Gala ${tag}`, { exact: true })).toBeVisible();

    await manager.getByRole('button', { name: `Rename Gala ${tag}` }).click();
    await manager.getByLabel(`New name for Gala ${tag}`).fill(`Gala night ${tag}`);
    await manager.getByRole('button', { name: 'Save name' }).click();
    await expect(manager.getByText(`Gala night ${tag}`, { exact: true })).toBeVisible();

    await manager.getByRole('button', { name: `Hide Gala night ${tag}` }).click();
    const row = manager.getByTestId('service-type').filter({ hasText: `Gala night ${tag}` });
    await expect(row).toContainText('Hidden');

    await page.reload();
    await page.getByTestId('admin-tab-services').click();
    await expect(page.getByTestId('service-type').filter({ hasText: `Gala night ${tag}` })).toContainText('Hidden');
    await page.getByRole('button', { name: 'Change history' }).click();
    await expect(page.getByTestId('settings-history-Services')).toContainText(`Gala night ${tag}`);
    expectNoConsoleErrors(errors);
  });

  test('a service that a record uses has no delete button and the API refuses to delete it', async ({ page }) => {
    const s = await newService();
    await record(s.id, outsider(`Used ${stamp()}`));
    expect(await status('delete', `/service-catalog/services/${s.id}`)).toBe(409);
    expect(await status('delete', `/service-catalog/categories/${s.categoryId}`)).toBe(409);
    await openAs(page, token);
    await page.goto('/admin/settings');
    await page.getByTestId('admin-tab-services').click();
    const row = page.getByTestId('service-type').filter({ hasText: '1 record(s)' }).first();
    await expect(row).toBeVisible();
    await expect(row.getByRole('button', { name: /^Delete/ })).toHaveCount(0);
  });
});

test.describe('2. The Services page', () => {
  test('the sidebar opens the page; a free service is added for a member', async ({ page }) => {
    const p = await person(`Served Member ${stamp()}`);
    const workshop = service('Training & Workshops', 'Workshop');
    const errors = await openAs(page, token);
    await page.goto('/');
    await page.getByRole('link', { name: 'Services', exact: true }).click();
    await expect(page).toHaveURL(/\/services$/);

    await page.getByRole('button', { name: 'Add service record' }).click();
    const form = page.getByTestId('service-record-form');
    await form.getByLabel('Search member').fill(p.name);
    await form.getByTestId('service-person-results').getByText(p.name).click();
    await form.getByLabel(/^Category/).selectOption(workshop.categoryId);
    await form.getByLabel(/^Service/).selectOption(workshop.id);
    await setDate(form.getByLabel('Date given'), '2019-06-12');
    await form.getByLabel('Description').fill('Export basics workshop');
    await form.getByRole('button', { name: 'Add service record' }).click();
    await expect(form).toHaveCount(0);

    await page.getByLabel('Search', { exact: true }).fill(p.name);
    const row = page.getByTestId('service-record-row');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('12/06/2019');
    await expect(row).toContainText('Workshop');
    await expect(row).toContainText('Member');
    await expect(row).toContainText('Free');
    await expect(row.getByRole('link', { name: p.name })).toHaveAttribute('href', `/participants/${p.id}?tab=services`);
    expectNoConsoleErrors(errors);
  });

  test('a paid service is added for a non-member, who appears under Recipients once even with two services', async ({ page }) => {
    const name = `Outside Person ${stamp()}`;
    const nic = randomNic();
    const letter = service('Letters & Documents', 'Visa recommendation letter');
    const errors = await openAs(page, token);
    await page.goto('/services');

    await page.getByRole('button', { name: 'Add service record' }).click();
    let form = page.getByTestId('service-record-form');
    await form.getByRole('button', { name: 'Non-member' }).click();
    await form.getByLabel(/^NIC or passport/).fill(nic);
    await form.getByLabel(/^Full name of the person/).fill(name);
    await form.getByLabel(/^Mobile/).fill('0719998887');
    await form.getByLabel(/^Category/).selectOption(letter.categoryId);
    await form.getByLabel(/^Service/).selectOption(letter.id);
    await form.getByRole('button', { name: 'Paid', exact: true }).click();
    await form.getByLabel(/^Amount/).fill('7500');
    await form.getByLabel(/^Payment method/).selectOption('Cheque');
    await form.getByLabel(/^Receipt/).fill('R-991');
    await form.getByRole('button', { name: 'Add service record' }).click();
    await expect(form).toHaveCount(0);

    await page.getByRole('button', { name: 'Add service record' }).click();
    form = page.getByTestId('service-record-form');
    await form.getByRole('button', { name: 'Non-member' }).click();
    await form.getByLabel(/^NIC or passport/).fill(nic);
    await form.getByLabel(/^NIC or passport/).press('Tab');
    await expect(form.getByTestId('service-recipient-reused')).toBeVisible();
    await expect(form.getByLabel(/^Full name of the person/)).toHaveValue(name);
    await form.getByLabel(/^Category/).selectOption(letter.categoryId);
    await form.getByLabel(/^Service/).selectOption(letter.id);
    await form.getByRole('button', { name: 'Add service record' }).click();
    await expect(form).toHaveCount(0);

    await page.getByRole('tab', { name: 'Recipients (non-members)' }).click();
    await page.getByLabel('Search recipients').fill(name);
    const row = page.getByTestId('recipient-row');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(nic);
    await expect(row).toContainText('LKR 7,500.00');
    await expect(row).toContainText('Free');
    await expect(row).not.toContainText('Now a member');
    expectNoConsoleErrors(errors);
  });

  test('filters narrow the list and the pager offers 10, 20 and 50', async ({ page }) => {
    const s = await newService();
    const p = await person(`Pager Member ${stamp()}`);
    for (let i = 0; i < 11; i += 1) await record(s.id, { participantId: p.id });
    await record(s.id, outsider(`Paying Outsider ${stamp()}`), { isPaid: true, amount: 1200, paymentDate: today(), paymentMethod: 'Cash' });
    const errors = await openAs(page, token);
    await page.goto('/services');

    await page.getByLabel('Category', { exact: true }).selectOption(s.categoryId);
    await expect(page.getByTestId('pager-status')).toHaveText('Showing 1-10 of 12');
    await expect(page.getByTestId('pager').locator('select option')).toHaveText(['10', '20', '50']);
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.getByTestId('service-record-row')).toHaveCount(2);

    await page.getByLabel('Free / paid', { exact: true }).selectOption('paid');
    await expect(page.getByTestId('service-record-row')).toHaveCount(1);
    await expect(page.getByTestId('service-record-row')).toContainText('LKR 1,200.00');
    await page.getByLabel('Free / paid', { exact: true }).selectOption('');
    await page.getByLabel('Member / non-member', { exact: true }).selectOption('member');
    await expect(page.getByTestId('pager-status')).toHaveText('Showing 1-10 of 11');
    await setDate(page.getByLabel('To', { exact: true }), '2001-01-01');
    await expect(page.getByTestId('services-empty')).toBeVisible();
    expectNoConsoleErrors(errors);
  });

  test('"Who took this service" shows each person with the number of times and the last date', async ({ page }) => {
    const s = await newService();
    const p = await person(`Frequent Member ${stamp()}`);
    await record(s.id, { participantId: p.id }, { dateGiven: '2020-03-04' });
    await record(s.id, { participantId: p.id }, { dateGiven: '2024-11-30' });
    await record(s.id, outsider(`Once Outsider ${stamp()}`), { dateGiven: '2022-01-15' });
    const errors = await openAs(page, token);
    await page.goto('/services');

    const panel = page.getByTestId('who-took');
    await panel.getByLabel('Category to look up').selectOption(s.categoryId);
    await panel.getByLabel('Service to look up').selectOption(s.id);
    await expect(panel.getByTestId('who-took-summary')).toHaveText('2 people, 3 times in total.');
    const row = panel.getByTestId('who-took-row').filter({ hasText: p.name });
    await expect(row.locator('td').nth(2)).toHaveText('2');
    await expect(row.locator('td').nth(3)).toHaveText('30/11/2024');
    expectNoConsoleErrors(errors);
  });

  test('editing and removing a record ask for a reason and keep the history', async ({ page }) => {
    const s = await newService();
    const p = await person(`Edited Member ${stamp()}`);
    const { id } = await record(s.id, { participantId: p.id }, { description: 'First wording' });
    const errors = await openAs(page, token);
    await page.goto('/services');
    await page.getByLabel('Search', { exact: true }).fill(p.name);
    const row = page.getByTestId('service-record-row');
    await expect(row).toHaveCount(1);

    await row.getByRole('button', { name: /^Edit/ }).click();
    const form = page.getByTestId('service-record-form');
    await form.getByLabel('Description').fill('Second wording');
    await form.getByLabel(/^Reason for the change/).fill('Spelling');
    await form.getByRole('button', { name: 'Save changes' }).click();
    await expect(form).toHaveCount(0);
    await expect(row).toContainText('Second wording');

    await row.getByRole('button', { name: /^History/ }).click();
    const history = page.getByTestId('service-history');
    await expect(history).toContainText('Reason: Spelling');
    await expect(history).toContainText('First wording → Second wording');
    await page.keyboard.press('Escape');

    await row.getByRole('button', { name: /^Remove/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/^Reason for removing/).fill('Entered twice');
    await dialog.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByTestId('services-empty')).toBeVisible();
    const kept = await api.get(`/service-records/${id}/history`);
    expect(kept[0].action).toBe('Removed');
    expect(kept[0].reason).toBe('Entered twice');
    expectNoConsoleErrors(errors);
  });

  for (const format of ['xlsx', 'pdf']) {
    test(`the filtered list is exported: ${format}`, async ({ page }) => {
      const s = await newService();
      const p = await person(`Export Member ${stamp()}`);
      await record(s.id, { participantId: p.id });
      await openAs(page, token);
      await page.goto('/services');
      await page.getByLabel('Category', { exact: true }).selectOption(s.categoryId);
      await expect(page.getByTestId('service-record-row')).toHaveCount(1);
      await page.getByTestId('report-button').click();
      const dialog = page.getByTestId('report-dialog');
      await dialog.locator(`input[type="radio"][value="${format}"]`).check();
      await expect(dialog.getByTestId('report-filename')).toContainText(`.${format}`);
      await expect(dialog.getByTestId('report-download')).toBeEnabled({ timeout: 30_000 });
      const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByTestId('report-download').click()]);
      expect(download.suggestedFilename()).toMatch(new RegExp(`Service_Records.*\\.${format}$`));
    });
  }
});

test.describe('3. Member tabs', () => {
  test('Services tab: add a paid service for this member; it appears under Other income, read-only', async ({ page }) => {
    const p = await person(`Tab Member ${stamp()}`);
    const advisory = service('Advisory', 'Business consultation');
    const before = await api.get(`/participants/${p.id}`);
    const errors = await openAs(page, token);
    await page.goto(`/participants/${p.id}?tab=services`);

    await page.getByTestId('member-services').getByRole('button', { name: 'Add service record' }).click();
    const form = page.getByTestId('service-record-form');
    await expect(form.getByTestId('service-person')).toContainText(p.name);
    await form.getByLabel(/^Category/).selectOption(advisory.categoryId);
    await form.getByLabel(/^Service/).selectOption(advisory.id);
    await setDate(form.getByLabel('Date given'), '2017-02-20');
    await form.getByRole('button', { name: 'Paid', exact: true }).click();
    await form.getByLabel(/^Amount/).fill('3000');
    await form.getByLabel(/^Payment method/).selectOption('Cash');
    await form.getByRole('button', { name: 'Add service record' }).click();
    await expect(form).toHaveCount(0);
    await expect(page.getByTestId('member-service-row')).toContainText('Business consultation');

    await page.getByRole('tab', { name: 'Other income' }).click();
    const row = page.getByTestId('other-income-row');
    await expect(row).toContainText('Business consultation');
    await expect(row).toContainText('From a service');
    await expect(row.getByRole('button', { name: /^Edit/ })).toHaveCount(0);
    await expect(page.getByTestId('other-income-total')).toContainText('LKR 3,000.00');

    const after = await api.get(`/participants/${p.id}`);
    expect(after.member ?? null).toEqual(before.member ?? null);
    expectNoConsoleErrors(errors);
  });

  test('Contributions tab: add for a past date, edit with a reason, remove with a reason', async ({ page }) => {
    const p = await person(`Giving Member ${stamp()}`);
    const errors = await openAs(page, token);
    await page.goto(`/participants/${p.id}?tab=contributions`);
    const panel = page.getByTestId('member-contributions');

    await panel.getByRole('button', { name: 'Add contribution' }).click();
    let dialog = page.getByRole('dialog');
    await dialog.getByLabel(/^Type/).selectOption('Volunteering');
    await setDate(dialog.getByLabel('Date', { exact: true }), '2011-08-09');
    await dialog.getByLabel('Description').fill('Flood relief drive');
    await dialog.getByRole('button', { name: 'Add contribution' }).click();
    const row = page.getByTestId('contribution-row');
    await expect(row).toContainText('09/08/2011');
    await expect(row).toContainText('Volunteering');

    await row.getByRole('button', { name: /^Edit/ }).click();
    dialog = page.getByRole('dialog');
    await dialog.getByLabel(/^Type/).selectOption('Donation');
    await dialog.getByLabel(/^Value in LKR/).fill('25000');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog.getByTestId('service-form-error')).toContainText('reason');
    await dialog.getByLabel(/^Reason for the change/).fill('It was a donation');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(row).toContainText('LKR 25,000.00');

    await row.getByRole('button', { name: /^Remove/ }).click();
    dialog = page.getByRole('dialog');
    await dialog.getByLabel(/^Reason for removing/).fill('Wrong member');
    await dialog.getByRole('button', { name: 'Remove' }).click();
    await expect(row).toHaveCount(0);
    // The one refused save (no reason) is a 400 that the browser logs.
    expectNoConsoleErrors(errors.filter((e) => !e.includes('400')));
  });

  test('Other income tab: a manual entry with its own total, edited with history', async ({ page }) => {
    const p = await person(`Income Member ${stamp()}`);
    const errors = await openAs(page, token);
    await page.goto(`/participants/${p.id}?tab=other-income`);
    const panel = page.getByTestId('member-other-income');

    await panel.getByRole('button', { name: 'Add income' }).click();
    let dialog = page.getByRole('dialog');
    await dialog.getByLabel(/^Source/).fill('Sponsorship');
    await dialog.getByLabel(/^Amount/).fill('1500');
    await dialog.getByLabel(/^Payment method/).selectOption('Bank Transfer');
    await dialog.getByLabel('Receipt no.').fill('A-17');
    await dialog.getByRole('button', { name: 'Add income' }).click();
    const row = page.getByTestId('other-income-row');
    await expect(row).toContainText('A-17');
    await expect(page.getByTestId('other-income-total')).toContainText('LKR 1,500.00');

    await row.getByRole('button', { name: /^Edit/ }).click();
    dialog = page.getByRole('dialog');
    await dialog.getByLabel(/^Amount/).fill('2000');
    await dialog.getByLabel(/^Reason for the change/).fill('Receipt says 2000');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByTestId('other-income-total')).toContainText('LKR 2,000.00');

    await row.getByRole('button', { name: /^History/ }).click();
    await expect(page.getByTestId('service-history')).toContainText('1500 → 2000');
    expectNoConsoleErrors(errors);
  });

  test('a non-member who later registers as a member is linked by NIC', async ({ page }) => {
    const nic = randomNic();
    const s = await newService();
    const name = `Later Member ${stamp()}`;
    await record(s.id, outsider(name, nic), { dateGiven: '2021-05-05' });
    // Existing-member entry: the person is a member as soon as it is saved.
    const p = await api.post('/participants/individuals', {
      displayName: name, nic, mobile: '0771234567', gender: 'Male', dateOfBirth: '1980-01-01', address: '1 Main Street', district: 'Ratnapura', ...NOMINEE,
    });
    const app = await api.post('/membership-applications', { participantId: p.id, categoryApplied: 'IndividualNormal' });
    expect(app.id).toBeTruthy();
    await api.post(`/participants/${p.id}/wing-enrollments`, { wingCode: 'DifferentlyAbledNetwork' });

    const errors = await openAs(page, token);
    await page.goto('/services');
    await page.getByRole('tab', { name: 'Recipients (non-members)' }).click();
    await page.getByLabel('Search recipients').fill(nic);
    await expect(page.getByTestId('recipient-row')).toHaveCount(1);
    await expect(page.getByTestId('recipient-row')).toContainText('Now a member');

    await page.goto(`/participants/${p.id}?tab=services`);
    const row = page.getByTestId('member-service-row');
    await expect(row).toContainText('05/05/2021');
    await expect(row).toContainText('As a non-member');
    expectNoConsoleErrors(errors);
  });
});

for (const theme of ['light', 'dark']) {
  for (const size of [{ name: 'desktop', width: 1366, height: 900 }, { name: 'phone', width: 390, height: 844 }]) {
    test(`services screens fit: ${size.name}, ${theme}`, async ({ page }) => {
      const s = await newService();
      const p = await person(`Fit Member ${size.name} ${theme} ${stamp()}`);
      await record(s.id, { participantId: p.id }, { description: 'A service with a description' });
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
      const errors = await openAs(page, token);
      const noOverflow = async (what) =>
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), what).toBeLessThanOrEqual(1);

      await page.goto('/services');
      await expect(page.getByTestId('service-records-table')).toBeVisible();
      await noOverflow('service records');
      await page.getByRole('button', { name: 'Add service record' }).click();
      await expect(page.getByTestId('service-record-form')).toBeVisible();
      await noOverflow('add service dialog');
      await page.keyboard.press('Escape');
      await page.getByRole('tab', { name: 'Recipients (non-members)' }).click();
      await noOverflow('recipients');

      await page.goto(`/participants/${p.id}?tab=services`);
      await expect(page.getByTestId('member-service-row')).toBeVisible();
      await noOverflow('member services');
      await page.goto(`/participants/${p.id}?tab=contributions`);
      await expect(page.getByTestId('member-contributions')).toBeVisible();
      await noOverflow('member contributions');
      await page.goto(`/participants/${p.id}?tab=other-income`);
      await expect(page.getByTestId('member-other-income')).toBeVisible();
      await noOverflow('member other income');

      await page.goto('/admin/settings');
      await page.getByTestId('admin-tab-services').click();
      await expect(page.getByTestId('service-catalog-manager')).toBeVisible();
      await noOverflow('services catalog');
      expectNoConsoleErrors(errors);
    });
  }
}
