import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { NOMINEE, apiClient, downloadReport, expectNoConsoleErrors, login, openAs, pdfPages, randomNic } from './helpers.js';

// Release 1.1: the star rating on the Ratings page and account, and the reorganised sidebar.
// Screenshots go to E2E_SHOTS_DIR (default test-results/ratings-sidebar).

const SHOTS = process.env.E2E_SHOTS_DIR || 'test-results/ratings-sidebar';
const LEVELS = [
  ['Green', 5, 'Excellent'],
  ['LightGreen', 4, 'Good'],
  ['Yellow', 3, 'Average'],
  ['Orange', 2, 'Poor'],
  ['Red', 1, 'Very poor'],
];
// The colours of the specification, as the browser reports them.
const COLOURS = {
  light: { 5: 'rgb(21, 128, 61)', 4: 'rgb(77, 154, 10)', 3: 'rgb(185, 128, 0)', 2: 'rgb(217, 119, 6)', 1: 'rgb(220, 38, 38)' },
  dark: { 5: 'rgb(74, 222, 128)', 4: 'rgb(163, 230, 53)', 3: 'rgb(250, 204, 21)', 2: 'rgb(251, 146, 60)', 1: 'rgb(248, 113, 113)' },
};
const chipName = (n, name) => `${n} ${n === 1 ? 'star' : 'stars'}, ${name}`;

let token;
let api;
const tag = `Stars ${Date.now().toString().slice(-7)}`;

const member = async (name) => {
  const p = await api.post('/participants/individuals', { existingMember: true, displayName: name, nic: randomNic(), mobile: '0771234567', ...NOMINEE });
  await api.post(`/participants/${p.id}/existing-member`, { memberSince: '2015-06-06', category: 'IndividualNormal', ...NOMINEE, validUntil: '2030-12-31' });
  return p.id;
};

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  await mkdir(SHOTS, { recursive: true });
  for (const [value, stars] of LEVELS) {
    const id = await member(`${tag} L${stars}`);
    await api.post(`/ratings/${id}/entries`, { colour: value });
  }
  await member(`${tag} L0`);
});

const rows = (page) => page.getByTestId('ratings-row');
const filter = (page) => page.getByTestId('ratings-rating-filter');
const theme = (page, value) =>
  page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1'), localStorage.setItem('scci_sidebar_collapsed', 'false')), value);

test('the Ratings page shows stars and filters by each level and Unrated; the exports use "4 - Good"', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/ratings');
  await page.getByLabel('Search ratings').fill(tag);
  await expect(rows(page)).toHaveCount(6);
  await expect(filter(page)).toContainText('5 Excellent · 4 Good · 3 Average · 2 Poor · 1 Very poor');
  for (const [, stars, name] of LEVELS) {
    const chip = filter(page).getByRole('button', { name: chipName(stars, name) });
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).toContainText(`${tag} L${stars}`);
    const badge = rows(page).getByRole('img', { name: `${stars} out of 5 stars, ${name}` });
    await expect(badge.locator('svg[data-filled="true"]')).toHaveCount(stars);
    await expect(badge).toContainText(name);
    await chip.click();
  }
  await filter(page).getByRole('button', { name: 'Unrated' }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText(`${tag} L0`);
  await expect(rows(page).getByTestId('rating-badge')).toHaveText('Unrated');
  await filter(page).getByRole('button', { name: 'Unrated' }).click();
  await filter(page).getByRole('button', { name: chipName(5, 'Excellent') }).click();
  await filter(page).getByRole('button', { name: chipName(4, 'Good') }).click();
  await expect(rows(page)).toHaveCount(2);

  const pdf = await downloadReport(page, 'report-button', { format: 'pdf' });
  const text = (await pdfPages(pdf.bytes)).join(' ');
  expect(text).toContain('5 - Excellent');
  expect(text).toContain('4 - Good');
  expect(text).not.toMatch(/LightGreen/);
  const xlsx = await downloadReport(page, 'report-button', { format: 'xlsx' });
  const ExcelJS = (await import('exceljs')).default;
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(xlsx.bytes);
  const cells = [];
  book.eachSheet((s) => s.eachRow((r) => r.eachCell((c) => cells.push(String(c.value)))));
  expect(cells).toContain('5 - Excellent');
  expect(cells).toContain('4 - Good');
  expect(cells.some((c) => c.includes('LightGreen'))).toBe(false);
  expectNoConsoleErrors(errors);
});

test('the rating is changed with the star picker by mouse and keyboard, and the history shows stars', async ({ page }) => {
  const id = await member(`${tag} Picker`);
  const errors = await openAs(page, token);
  await page.goto(`/participants/${id}?tab=rating`);
  await page.getByTestId('rating-add').click();
  await expect(page.getByText('Rating (leave as it is to only add a note)')).toBeVisible();
  const radio = (n, name) => page.getByRole('radio', { name: chipName(n, name) });
  const picker = page.getByTestId('star-picker');
  await radio(4, 'Good').hover();
  await expect(picker.locator('svg[data-filled="true"]')).toHaveCount(4);
  await radio(4, 'Good').click();
  await expect(page.getByTestId('star-picker-selected')).toHaveText('4 stars · Good');
  await picker.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByTestId('star-picker-selected')).toHaveCount(0);
  await radio(4, 'Good').click();
  await page.screenshot({ path: `${SHOTS}/dialog-light.png` });
  await page.getByRole('button', { name: 'Save rating' }).click();
  const first = page.getByTestId('rating-log-row').first();
  await expect(first.getByRole('img', { name: '4 out of 5 stars, Good' })).toBeVisible();
  await expect(first).toContainText('Unrated');
  await expect(page.getByTestId('rating-banner')).toHaveCount(0);

  // keyboard only: from 4 stars down two, then Enter
  await page.getByTestId('rating-add').click();
  await radio(1, 'Very poor').focus();
  await page.keyboard.press('ArrowRight');
  await expect(radio(2, 'Poor')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('star-picker-selected')).toHaveText('2 stars · Poor');
  await page.getByRole('button', { name: 'Save rating' }).click();
  const newest = page.getByTestId('rating-log-row').first();
  await expect(newest.getByRole('img', { name: '2 out of 5 stars, Poor' })).toBeVisible();
  await expect(newest.getByRole('img', { name: '4 out of 5 stars, Good' })).toBeVisible();
  await expect(page.getByTestId('rating-banner')).toContainText('rated 2 stars (Poor)');
  expectNoConsoleErrors(errors);
});

test('sidebar: sections in order, Applications closed by default, opens on click, closes on another item, stays open on a child page', async ({ page }) => {
  await theme(page, 'light');
  const errors = await openAs(page, token);
  await page.goto('/');
  const sidebar = page.getByRole('complementary', { name: 'Sidebar navigation' });
  const group = sidebar.getByRole('button', { name: 'Applications' });
  const active = sidebar.getByRole('link', { name: /^Active Accounts/ });
  const panel = sidebar.getByTestId('nav-accounts');
  await expect(sidebar.getByTestId('nav-section')).toHaveText(['Main', 'Membership', 'Chamber', 'Insights', 'Administration']);
  await expect(group).toHaveAttribute('aria-expanded', 'false');
  await expect(active).toBeHidden();

  // Items flow from the top: no big gap before Admin Settings.
  const bottomOf = async (name) => {
    const b = await sidebar.getByRole('link', { name, exact: true }).boundingBox();
    return b.y + b.height;
  };
  const admin = await sidebar.getByRole('link', { name: 'Admin Settings' }).boundingBox();
  expect(admin.y - (await bottomOf('Businesses by scale'))).toBeLessThan(70);

  await group.click();
  await expect(group).toHaveAttribute('aria-expanded', 'true');
  await expect(active).toBeVisible();
  await expect(active.getByTestId('nav-count')).toHaveText(/^\d+$/);
  await group.click();
  await expect(active).toBeHidden();

  await group.focus();
  await page.keyboard.press('Enter');
  await expect(active).toBeVisible();
  await sidebar.getByRole('link', { name: 'Services' }).click();
  await expect(group).toHaveAttribute('aria-expanded', 'false');
  await expect(active).toBeHidden();

  await group.click();
  await sidebar.getByRole('link', { name: /^Deactivated Accounts/ }).click();
  await expect(page.getByRole('heading', { name: 'Deactivated Accounts' })).toBeVisible();
  await expect(group).toHaveAttribute('aria-expanded', 'true');
  await active.click();
  await expect(page).toHaveURL(/\/participants$/);
  await expect(active).toHaveAttribute('aria-current', 'page');
  await expect(panel).toHaveAttribute('data-open', 'true');
  await page.reload();
  await expect(active).toBeVisible();
  await sidebar.getByRole('link', { name: 'Ratings' }).click();
  await expect(panel).toHaveAttribute('data-open', 'false');

  // Reduced motion: no animation.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => panel.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe('none');

  // Collapsed: no section labels, a tooltip on hover, the account lists in a flyout.
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(sidebar.getByTestId('nav-section')).toHaveCount(0);
  await sidebar.getByRole('link', { name: 'Services' }).hover();
  await expect(sidebar.getByRole('tooltip')).toHaveText('Services');
  await page.screenshot({ path: `${SHOTS}/sidebar-collapsed-tooltip.png` });
  await group.hover();
  await expect(sidebar.getByRole('link', { name: /^Deactivated Accounts/ })).toBeInViewport();
  await page.screenshot({ path: `${SHOTS}/sidebar-collapsed-flyout.png` });
  await sidebar.getByRole('link', { name: /^Deactivated Accounts/ }).click();
  await expect(page.getByRole('heading', { name: 'Deactivated Accounts' })).toBeVisible();
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  expectNoConsoleErrors(errors);
});

for (const mode of ['light', 'dark']) {
  test(`${mode} theme: Ratings page and sidebar, star colours at least 3:1 against the card`, async ({ page }) => {
    await theme(page, mode);
    const errors = await openAs(page, token);
    await page.goto('/ratings');
    await page.getByLabel('Search ratings').fill(tag);
    await expect(rows(page).first()).toBeVisible();
    await filter(page).getByRole('button', { name: chipName(4, 'Good') }).click();
    await expect(rows(page)).toHaveCount(1);
    await filter(page).getByRole('button', { name: chipName(4, 'Good') }).click();
    await expect(rows(page)).toHaveCount(7);
    // What is really painted: filled stars, the chip star and the pill text are in the level colour, the pill is tinted.
    for (const [, stars, name] of LEVELS) {
      const badge = rows(page).getByRole('img', { name: `${stars} out of 5 stars, ${name}` }).first();
      await expect(badge.locator('svg[data-filled="true"]').first()).toHaveCSS('fill', COLOURS[mode][stars]);
      await expect(badge.getByText(name)).toHaveCSS('color', COLOURS[mode][stars]);
      await expect(badge.getByText(name)).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(filter(page).getByRole('button', { name: chipName(stars, name) }).locator('svg')).toHaveCSS('fill', COLOURS[mode][stars]);
    }
    const four = filter(page).getByRole('button', { name: chipName(4, 'Good') });
    await four.click();
    await expect(four).toHaveCSS('border-top-color', COLOURS[mode][4]);
    await page.screenshot({ path: `${SHOTS}/ratings-${mode}-selected.png` });
    await four.click();
    await expect(rows(page)).toHaveCount(7);
    await page.mouse.move(0, 0);
    await page.screenshot({ path: `${SHOTS}/ratings-${mode}.png`, fullPage: true });

    const sidebar = page.getByRole('complementary', { name: 'Sidebar navigation' });
    await sidebar.screenshot({ path: `${SHOTS}/sidebar-${mode}-closed.png` });
    await sidebar.getByRole('button', { name: 'Applications' }).click();
    await expect(sidebar.getByRole('link', { name: /^Active Accounts/ })).toBeVisible();
    await page.waitForTimeout(300); // the 0.2 s opening
    await sidebar.screenshot({ path: `${SHOTS}/sidebar-${mode}-open.png` });

    const ratios = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('span'));
      const rgb = (css) => {
        probe.style.color = css;
        return getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(Number);
      };
      const light = (c) => {
        const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const card = light(rgb('hsl(var(--card))'));
      const out = [1, 2, 3, 4, 5].map((n) => {
        const l = light(rgb(`var(--rating-${n})`));
        return (Math.max(l, card) + 0.05) / (Math.min(l, card) + 0.05);
      });
      probe.remove();
      return out;
    });
    console.log(`contrast ${mode} (1 to 5 stars): ${ratios.map((r) => r.toFixed(2)).join(', ')}`);
    for (const r of ratios) expect(r).toBeGreaterThanOrEqual(3);
    expectNoConsoleErrors(errors);
  });
}
