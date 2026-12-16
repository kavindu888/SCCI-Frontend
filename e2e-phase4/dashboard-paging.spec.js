import { expect, request as playwrightRequest, test } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, randomNic, showAwaitingRow, screen } from './helpers.js';

// Dashboard "Overview & KPIs": the four long lists show 5 rows at a time. Applications and purged records are real
// data of the throwaway database; the two fee lists are made long by answering /dashboard/analytics with extra rows.

let context;
let api;
let token;

test.afterAll(() => context.dispose());

test.beforeAll(async () => {
  context = await playwrightRequest.newContext();
  const request = context;
  token = await login(request);
  api = apiClient(request, token);
  for (let i = (await api.get('/dashboard/awaiting-decision')).total; i < 7; i += 1) await draftApplication(api, { complete: false });
  for (let i = (await api.get('/dashboard/purged-records')).total; i < 7; i += 1) {
    const p = await api.post('/participants/individuals', { displayName: `Paging Purge ${i} ${Date.now()}`, nic: randomNic(), mobile: '0771234567' });
    await api.patch(`/participants/${p.id}/status`, { isActive: false, reason: 'Paging e2e' });
    await api.post(`/participants/${p.id}/purge`, { reason: 'Paging e2e entry' });
  }
});

const status = (widget) => widget.getByTestId('pager-status');
const button = (widget, name) => widget.getByRole('button', { name, exact: true });

/** Answers analytics with `sizes.unpaid` unpaid and `sizes.ending` ending-soon rows (sizes can change in a test). */
async function longFeeLists(page, sizes) {
  await page.route('**/api/dashboard/analytics*', async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    const unpaid = Array.from({ length: sizes.unpaid }, (_, i) => ({
      memberId: `u${i}`, participantId: `u${i}`, displayName: `Unpaid Member ${i + 1}`, line: 'Corporate',
      lineName: 'Corporate', year: 2026, amountDue: 1000, amountPaid: 0, status: 'Overdue',
    }));
    const endingSoon = Array.from({ length: sizes.ending }, (_, i) => ({
      memberId: `e${i}`, participantId: `e${i}`, displayName: `Ending Member ${i + 1}`, lineName: 'Corporate', validUntil: '2026-12-31',
    }));
    body.fees = { ...body.fees, unpaid, unpaidCount: unpaid.length, overdueCount: unpaid.length, endingSoon, endingSoonCount: endingSoon.length };
    body.alerts = { ...body.alerts, showArrearsAlerts: true, showExpiryAlerts: true };
    await route.fulfill({ response, json: body });
  });
}

test('Unpaid and ending-soon lists: 5 rows, page buttons, ellipsis, page size, keyboard, shrinking data', async ({ page }) => {
  const sizes = { unpaid: 47, ending: 8 };
  const errors = await openAs(page, token);
  await longFeeLists(page, sizes);
  await page.goto('/');

  const unpaid = page.getByTestId('dash-unpaid');
  const rows = unpaid.getByRole('listitem').filter({ hasText: 'Unpaid Member' });
  await expect(page.getByTestId('dash-unpaid-count')).toHaveText('47');
  await expect(rows).toHaveCount(5);
  await expect(status(unpaid)).toHaveText('Showing 1-5 of 47');
  await expect(unpaid.getByRole('navigation', { name: 'Unpaid and overdue pages' })).toContainText('…');
  await expect(button(unpaid, 'Previous page')).toBeDisabled();

  await button(unpaid, 'Next page').click();
  await expect(status(unpaid)).toHaveText('Showing 6-10 of 47');
  await expect(rows.first()).toContainText('Unpaid Member 6');
  await button(unpaid, 'Previous page').click();
  await expect(status(unpaid)).toHaveText('Showing 1-5 of 47');

  // Keyboard: Enter on a page number; focus stays on Next when the last page is reached.
  await button(unpaid, 'Page 10').focus();
  await page.keyboard.press('Enter');
  await expect(status(unpaid)).toHaveText('Showing 46-47 of 47');
  await expect(button(unpaid, 'Page 10')).toHaveAttribute('aria-current', 'page');
  await expect(rows).toHaveCount(2);
  await button(unpaid, 'Previous page').click();
  await button(unpaid, 'Next page').focus();
  await page.keyboard.press('Space');
  await expect(button(unpaid, 'Next page')).toBeFocused();
  await expect(button(unpaid, 'Next page')).toBeDisabled();

  await unpaid.getByLabel('Per page').selectOption('20');
  await expect(status(unpaid)).toHaveText('Showing 1-20 of 47');
  await expect(rows).toHaveCount(20);

  const ending = page.getByTestId('dash-ending');
  await expect(ending.getByRole('heading')).toHaveText('Subscriptions ending soon: 8');
  await expect(ending.getByRole('listitem').filter({ hasText: 'Ending Member' })).toHaveCount(5);
  await button(ending, 'Page 2').click();
  await expect(status(ending)).toHaveText('Showing 6-8 of 8');

  // The list shrinks while page 2 is open: the last page that exists is shown.
  sizes.ending = 4;
  await button(page, 'Refresh analytics data').click();
  await expect(status(ending)).toHaveText('Showing 1-4 of 4');
  await expect(ending.getByRole('listitem').filter({ hasText: 'Ending Member' })).toHaveCount(4);
  await expect(unpaid.getByRole('button', { name: 'View all' })).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('Applications table: paged by the API, order and counts kept, a decision on the last page stays valid', async ({ page }) => {
  // Make the newest, last-sorting application the only one on the last page.
  while ((await api.get('/dashboard/awaiting-decision')).total % 5 !== 0) await draftApplication(api, { complete: false, name: `Aaa Filler ${randomNic()}` });
  const last = await draftApplication(api, { name: `Zzzz Last ${randomNic()}` });
  await api.post(`/membership-applications/${last.appId}/submit`, { overrideReason: 'Paging e2e' });
  await screen(api, last.appId);
  const all = await api.get('/dashboard/awaiting-decision');
  const lastPage = Math.ceil(all.total / 5);
  expect(all.rows.at(-1).applicationId).toBe(last.appId);

  const errors = await openAs(page, token);
  await page.goto('/');
  const widget = page.getByTestId('recent-applications');
  const rows = widget.getByTestId('awaiting-row');
  await expect(rows).toHaveCount(5);
  await expect(widget).toContainText(`${all.total} open`);
  await expect(status(widget)).toHaveText(`Showing 1-5 of ${all.total}`);
  await expect(rows.first()).toContainText(all.rows[0].applicant);
  await expect(widget.getByRole('link', { name: 'View applications' })).toBeVisible();
  await expect(rows.first().getByRole('link', { name: 'Review dossier' })).toBeVisible();

  await button(widget, 'Next page').click();
  await expect(rows.first()).toContainText(all.rows[5].applicant);
  await button(widget, `Page ${lastPage}`).click();
  await expect(rows).toHaveCount(1);
  await expect(status(widget)).toHaveText(`Showing ${all.total}-${all.total} of ${all.total}`);

  await rows.first().getByRole('button', { name: 'Record decision' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('radio', { name: 'Not approved' }).click();
  await dialog.getByLabel('Reason (required)').fill('Paging e2e');
  await dialog.getByRole('button', { name: 'Record Committee decision' }).click();

  const left = all.total - 1;
  await expect(status(widget)).toHaveText(`Showing ${left - 4}-${left} of ${left}`);
  await expect(rows).toHaveCount(5);
  await expect(widget).toContainText(`${left} open`);
  await expect(page.getByTestId('awaiting-decision-card')).toContainText(`${left} open`);
  await showAwaitingRow(page, last.name);
  await expect(rows.filter({ hasText: last.name })).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('Purged records: the filter applies to all rows, then paging; refresh and collapse still work', async ({ page }) => {
  const all = await api.get('/dashboard/purged-records');
  const errors = await openAs(page, token);
  await page.goto('/');
  const widget = page.getByTestId('purged-records');
  const rows = widget.locator('tbody tr');
  await expect(rows).toHaveCount(5);
  await expect(widget).toContainText(`${all.total} Records`);
  await expect(widget).toContainText(`Showing 5 of ${all.total} purged entries`);
  await button(widget, 'Page 2').click();
  await expect(status(widget)).toHaveText(`Showing 6-${Math.min(10, all.total)} of ${all.total}`);

  // The oldest record is not on the first page; the filter still finds it and returns to page 1.
  const oldest = all.items.at(-1);
  await widget.getByRole('textbox').fill(oldest.identifier);
  await expect(rows).toHaveCount(1);
  await expect(status(widget)).toHaveText('Showing 1-1 of 1');
  await expect(widget).toContainText(`Showing 1 of ${all.total} purged entries`);
  await expect(widget).toContainText(`${all.total} Records`);
  await widget.getByRole('textbox').fill('zz-no-such-record-zz');
  await expect(widget).toContainText('No purged records match');
  await expect(widget.getByTestId('pager')).toHaveCount(0);
  await widget.getByRole('textbox').fill('');
  await expect(status(widget)).toHaveText(`Showing 1-5 of ${all.total}`);

  await button(widget, 'Refresh').click();
  await expect(rows).toHaveCount(5);
  await widget.getByRole('button').nth(1).click(); // the collapse arrow
  await expect(rows).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('Empty lists show their messages and no pager', async ({ page }) => {
  const errors = await openAs(page, token);
  await longFeeLists(page, { unpaid: 0, ending: 0 });
  await page.route('**/api/dashboard/awaiting-decision*', (route) =>
    route.fulfill({ json: { draft: 0, pendingEligibility: 0, underReview: 0, committeeApproved: 0, needsMoreInformation: 0, total: 0, totalRows: 0, page: 1, rows: [] } }));
  await page.route('**/api/dashboard/purged-records*', (route) => route.fulfill({ json: { total: 0, filtered: 0, page: 1, items: [] } }));
  await page.goto('/');
  await expect(page.getByTestId('dash-unpaid')).toContainText('Nobody is overdue.');
  await expect(page.getByTestId('dash-ending')).toContainText('No subscriptions are ending soon.');
  await expect(page.getByTestId('recent-applications')).toContainText('No applications currently awaiting a decision');
  await expect(page.getByTestId('purged-records')).toContainText('No Purged Participant Records');
  await expect(page.getByTestId('pager')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

for (const theme of ['dark', 'light']) {
  test(`Pagers fit a phone screen (${theme})`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    const errors = await openAs(page, token);
    await longFeeLists(page, { unpaid: 200, ending: 8 });
    await page.goto('/');
    await expect(page.getByTestId('pager')).toHaveCount(4);
    await button(page.getByTestId('dash-unpaid'), 'Page 5').click();
    for (const pager of await page.getByTestId('pager').all()) {
      const box = await pager.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(375);
      expect(await pager.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    await page.getByTestId('dash-unpaid').screenshot({ path: testInfo.outputPath(`unpaid-${theme}.png`) });
    if (process.env.PAGING_SHOTS) {
      await page.screenshot({ path: `${process.env.PAGING_SHOTS}/dashboard-375-${theme}.png`, fullPage: true });
      await page.setViewportSize({ width: 1366, height: 900 });
      await page.screenshot({ path: `${process.env.PAGING_SHOTS}/dashboard-1366-${theme}.png`, fullPage: true });
    }
    expectNoConsoleErrors(errors);
  });
}
