import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ADMIN_USER, ADMIN_PASSWORD, apiClient, expectNoConsoleErrors, login, openAs, NOMINEE, randomNic } from './helpers.js';

// Release 1.1 final touch: the "POWERED BY <Ceybase logo>" mark on the login page (bottom-left, aligned with the headline;
// centred under the card on narrow screens) and on the left of the top bar of every logged-in page.

const SHOTS = resolve('..', 'logo-screenshots');
mkdirSync(SHOTS, { recursive: true });
const shot = (page, name) => page.screenshot({ path: resolve(SHOTS, `${name}.png`) });

let token;
let request;
test.beforeAll(async ({ playwright }) => {
  request = await playwright.request.newContext();
  token = await login(request);
});

const logoOf = (page) => page.getByTestId('ceybase-logo').filter({ visible: true });
const rect = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; });
const overlap = (a, b) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;

test.describe('login page', () => {
  for (const [w, h] of [[1920, 1080], [1440, 900], [1366, 768], [1280, 720], [1366, 650]]) {
    test(`desktop ${w}x${h}: label + logo + divider bottom-left, left edge = headline left edge, nothing covered`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/login');
      await page.waitForTimeout(1800);
      const row = page.getByTestId('login-powered-desktop');
      await expect(row).toBeVisible();
      await expect(row.getByTestId('powered-by-label')).toBeVisible();
      await expect(row.getByTestId('powered-by-divider')).toBeVisible();
      const logo = row.getByTestId('ceybase-logo');
      await expect(logo).toBeVisible();
      await expect(logo).toHaveAttribute('alt', 'Ceybase IT (Pvt) Ltd');
      expect(await logo.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
      expect((await rect(logo)).h).toBeCloseTo(44, 0);

      const head = await rect(page.getByTestId('login-headline'));
      const mark = await rect(row);
      expect(Math.abs(mark.x - head.x)).toBeLessThanOrEqual(2);
      expect(h - mark.b).toBeGreaterThanOrEqual(50);
      expect(h - mark.b).toBeLessThanOrEqual(70);
      expect(overlap(mark, head)).toBe(false);
      expect(overlap(mark, await rect(page.getByTestId('login-card')))).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      await expect(page.getByTestId('login-powered-mobile')).toBeHidden();
      if (w === 1920 || w === 1366 && h === 768 || h === 650) await shot(page, `login-${w}x${h}`);
    });
  }

  test('the old text line inside the sign-in card is gone; the chamber line stays', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByTestId('powered-by')).toHaveCount(0);
    await expect(page.getByText('Powered by Ceybase IT (Pvt) Ltd')).toHaveCount(0);
    await expect(page.getByTestId('login-chamber-name')).toBeVisible();
    await expect(page.getByTestId('login-card')).toContainText('©');
  });

  for (const [w, h] of [[768, 1024], [390, 800], [360, 640]]) {
    test(`narrow ${w}x${h}: the row is centred below the card, logo 36px, no overlap, no sideways scroll`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/login');
      await page.waitForTimeout(1800);
      const row = page.getByTestId('login-powered-mobile');
      await expect(row).toBeVisible();
      await expect(page.getByTestId('login-powered-desktop')).toBeHidden();
      const logo = row.getByTestId('ceybase-logo');
      await expect(logo).toBeVisible();
      expect((await rect(logo)).h).toBeCloseTo(36, 0);
      const mark = await rect(row.getByTestId('powered-by-ceybase'));
      const card = await rect(page.getByTestId('login-card'));
      expect(mark.y).toBeGreaterThanOrEqual(card.b - 1);
      expect(Math.abs(mark.x + mark.w / 2 - w / 2)).toBeLessThan(8);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      if (w < 480) await expect(row.getByTestId('powered-by-divider')).toBeHidden();
      if (w === 390) await shot(page, 'login-390');
    });
  }

  test('the mark fades out with the card when signing in and is not on the welcome screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');
    await page.locator('#username').fill(ADMIN_USER);
    await page.locator('#password').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByTestId('login-welcome')).toBeVisible({ timeout: 15_000 });
    const opacity = await page.getByTestId('login-powered-desktop').evaluate((e) => getComputedStyle(e).opacity);
    expect(opacity).toBe('0');
    await expect(page.getByTestId('login-welcome').getByTestId('ceybase-logo')).toHaveCount(0);
  });

  test('if the logo file is missing the mark hides itself and nothing crashes', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/ceybase-logo/, (route) => (route.request().resourceType() === 'image' ? route.abort() : route.continue()));
    await page.goto('/login');
    await page.waitForTimeout(1500);
    await expect(page.getByTestId('powered-by-ceybase')).toHaveCount(0);
    await expect(page.getByTestId('login-card')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('top bar of the logged-in pages', () => {
  const PAGES = ['/', '/participants', '/services', '/ratings', '/chamber-roles', '/admin/settings', '/missing-details', '/intake/new'];

  for (const theme of ['light', 'dark']) {
    test(`on 8 pages (${theme} mode): label + logo + divider, left of the top bar, before the buttons, no overlap`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const errors = await openAs(page, token);
      await page.addInitScript((t) => localStorage.setItem('scci_theme', t), theme);
      await page.emulateMedia({ colorScheme: theme });
      for (const path of PAGES) {
        await page.goto(path);
        const bar = page.locator('header').first();
        const mark = bar.getByTestId('powered-by-ceybase');
        await expect(mark, path).toBeVisible();
        await expect(mark.getByTestId('powered-by-label')).toBeVisible();
        await expect(mark.getByTestId('powered-by-divider')).toBeVisible();
        const logo = mark.getByTestId('ceybase-logo');
        expect(await logo.evaluate((i) => i.complete && i.naturalWidth > 0), path).toBe(true);
        const l = await rect(logo);
        expect(l.h, path).toBeCloseTo(38, 0);
        const b = await rect(bar);
        expect(b.h, path).toBeLessThanOrEqual(57);
        expect(l.b, path).toBeLessThanOrEqual(b.b + 1);
        const theme_ = await rect(page.getByTestId('theme-toggle'));
        expect(l.r, path).toBeLessThan(theme_.x);
        expect(Math.abs((l.y + l.h / 2) - (theme_.y + theme_.h / 2)), path).toBeLessThan(6);
        const side = await rect(page.locator('[data-collapsed]').first());
        const m = await rect(mark);
        expect(m.x - side.r, path).toBeGreaterThanOrEqual(16);
        expect(m.x - side.r, path).toBeLessThanOrEqual(36);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(1);
      }
      await shot(page, `topbar-admin-settings-${theme}`);
      expectNoConsoleErrors(errors.filter((e) => !/404|409/.test(e)));
    });
  }

  test('the mark follows the sidebar when it is collapsed and expanded and never touches the collapse button, at 1280, 1440 and 1920', async ({ page }) => {
    await openAs(page, token);
    for (const w of [1280, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/');
      const toggle = page.getByRole('button', { name: /(Collapse|Expand) sidebar/ });
      const mark = page.locator('header').getByTestId('powered-by-ceybase');
      const open = await rect(mark);
      const t1 = await rect(toggle);
      expect(overlap(open, t1)).toBe(false);
      await toggle.click();
      await page.waitForTimeout(500);
      const closed = await rect(mark);
      expect(overlap(closed, await rect(toggle))).toBe(false);
      expect(closed.x).toBeLessThan(open.x); // the narrower sidebar gives the mark room: it moves left with it
      expect(await rect(page.getByTestId('theme-toggle')).then((t) => closed.r < t.x)).toBe(true);
      await toggle.click();
      if (w === 1920) await shot(page, 'dashboard-1920');
      if (w === 1280) await shot(page, 'dashboard-1280');
    }
  });

  test('does not overlap the alert banner below the bar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openAs(page, token);
    await page.goto('/');
    const mark = await rect(page.locator('header').getByTestId('powered-by-ceybase'));
    const banner = page.getByText(/Not configured/).first();
    if (await banner.count()) expect(overlap(mark, await rect(banner))).toBe(false);
  });

  test('below 768px the label and divider are hidden and the logo is 28px; below 480px only the logo, clear of the menu button', async ({ page }) => {
    await openAs(page, token);
    for (const [w, h] of [[767, 900], [390, 800], [360, 640]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      const mark = page.locator('header').getByTestId('powered-by-ceybase');
      await expect(mark.getByTestId('powered-by-label')).toBeHidden();
      await expect(mark.getByTestId('powered-by-divider')).toBeHidden();
      const logo = mark.getByTestId('ceybase-logo');
      await expect(logo).toBeVisible();
      expect((await rect(logo)).h).toBeCloseTo(28, 0);
      const l = await rect(logo);
      expect(l.x).toBeGreaterThanOrEqual(0);
      expect(l.r).toBeLessThanOrEqual(w);
      const menu = await rect(page.getByRole('button', { name: 'Open navigation' }));
      expect(overlap(l, menu)).toBe(false);
      const right = await rect(page.getByTestId('theme-toggle'));
      expect(l.r).toBeLessThan(right.x);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      if (w === 390) await shot(page, 'dashboard-390');
    }
  });

  test('a member page, in light and dark, and the page does not jump while the logo loads', async ({ page }) => {
    const api = apiClient(request, token);
    const p = await api.post('/participants/individuals', { displayName: `Logo Check ${Date.now()}`, nic: randomNic(), mobile: '0771234567', ...NOMINEE });
    await openAs(page, token);
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`/participants/${p.id}`);
      const logo = logoOf(page).first();
      await expect(logo).toBeVisible();
      const img = await logo.evaluate((i) => ({ w: i.getAttribute('width'), h: i.getAttribute('height'), eager: i.loading }));
      expect(img).toEqual({ w: '89', h: '38', eager: 'eager' });
      await shot(page, `member-page-${scheme}`);
    }
  });

  test('if the logo file is missing, the top bar hides the mark and the app still works', async ({ page }) => {
    const errors = await openAs(page, token);
    await page.route(/ceybase-logo/, (route) => (route.request().resourceType() === 'image' ? route.abort() : route.continue()));
    await page.goto('/');
    await expect(page.getByTestId('theme-toggle')).toBeVisible();
    await expect(page.locator('header').getByTestId('powered-by-ceybase')).toHaveCount(0);
    expectNoConsoleErrors(errors.filter((e) => !/ERR_FAILED|Failed to load resource/.test(e)));
  });

  test('the footer text line stays', async ({ page }) => {
    await openAs(page, token);
    await page.goto('/participants');
    await expect(page.locator('footer').getByTestId('powered-by')).toHaveText('Powered by Ceybase IT (Pvt) Ltd');
  });
});
