import { test, expect } from '@playwright/test';
import { ADMIN_USER, ADMIN_PASSWORD, login, apiClient } from './helpers.js';

// Final login page: right-side card, left headline, clean idle state, short 3D logo, and the sign-in sequence
// (Signing in -> Verified -> blur + ring with a 3D ball -> welcome -> dashboard).

const fillAndSubmit = async (page, user = ADMIN_USER, pw = ADMIN_PASSWORD) => {
  await page.locator('#username').fill(user);
  await page.locator('#password').fill(pw);
  await page.getByRole('button', { name: 'Sign in' }).click();
};
const dashboard = (page) => page.getByRole('heading', { level: 1 }).first();

test.describe('idle page, desktop', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  test('card on the right, headline on the left, no decorations, short logo, video at the set rate', async ({ page }) => {
    await page.goto('/login');
    const card = page.getByTestId('login-card');
    await expect(card).toBeVisible();
    await page.waitForTimeout(1800); // entrance finished
    const box = await card.boundingBox();
    const vw = 1920;
    expect(box.x + box.width / 2).toBeGreaterThan(vw * 0.7);
    const rightGap = (vw - (box.x + box.width)) / vw;
    expect(rightGap).toBeGreaterThan(0.07);
    expect(rightGap).toBeLessThan(0.115);
    expect(Math.abs(box.y + box.height / 2 - 540)).toBeLessThan(60);

    const head = page.getByTestId('login-headline');
    await expect(head).toContainText('Sabaragamuwa Chamber of', { ignoreCase: true });
    await expect(head).toContainText('Commerce & Industry', { ignoreCase: true });
    await expect(head).toContainText('Connecting the');
    await expect(head).toContainText('Businesses of');
    await expect(head).toContainText('Sabaragamuwa');
    await expect(head).toContainText('Connect', { ignoreCase: true });
    const hb = await head.boundingBox();
    expect(hb.x / vw).toBeGreaterThan(0.05);
    expect(hb.x / vw).toBeLessThan(0.09);
    expect(hb.width).toBeLessThanOrEqual(702);

    // Idle: none of the sci-fi decorations (orbit ring, satellite dots, corner brackets).
    await expect(page.locator('[class*="animate-chamber"]')).toHaveCount(0);
    await expect(page.locator('.border-t-2.border-l-2, .border-b-2.border-r-2')).toHaveCount(0);
    await expect(page.getByTestId('signin-ring')).toHaveCount(0);

    // Stacked logo: the S mark above SCCI.
    const logo = card.locator('img').first();
    await expect(logo).toHaveAttribute('src', /scci-logo-stack\.png/);
    expect(await logo.evaluate((i) => i.naturalWidth / i.naturalHeight)).toBeCloseTo(642 / 699, 1);

    // Background: the original MP4, poster, rate 0.75.
    const video = page.getByTestId('login-video-layer').locator('video');
    await expect(video).toHaveAttribute('src', /login-bg\.mp4/);
    await expect(video).toHaveAttribute('poster', /login-bg-poster\.jpg/);
    await expect(video).toHaveJSProperty('muted', true);
    await expect(video).toHaveJSProperty('loop', true);
    await expect.poll(() => video.evaluate((v) => v.readyState >= 2 && !v.paused), { timeout: 20_000 }).toBe(true);
    expect(await video.evaluate((v) => v.playbackRate)).toBe(0.75);
    // The rate survives a loop (seek back to the start).
    await video.evaluate((v) => { v.currentTime = v.duration - 0.1; });
    await expect.poll(() => video.evaluate((v) => v.currentTime < 3), { timeout: 15_000 }).toBe(true);
    expect(await video.evaluate((v) => v.playbackRate)).toBe(0.75);
  });
});

test('successful sign-in: Signing in, Verified, blur, ring with a 3D ball, welcome, dashboard', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByTestId('login-card')).toBeVisible();
  await page.locator('#username').fill(ADMIN_USER);
  await page.locator('#password').fill(ADMIN_PASSWORD);
  await page.route('**/api/auth/login', async (route) => { await new Promise((r) => setTimeout(r, 700)); await route.continue(); });
  await page.getByRole('button', { name: 'Sign in' }).click();
  const button = page.locator('form button[type=submit]');
  await expect(button).toContainText('Signing in…');
  await expect(button).toBeDisabled();
  await expect(button).toContainText('Verified');
  const t0 = Date.now();
  await expect(page.getByTestId('login-bg-media')).toHaveAttribute('data-blurred', 'true');
  await expect(page.getByTestId('login-headline')).toHaveAttribute('data-leaving', 'true');
  const ring = page.getByTestId('signin-ring');
  await expect(ring).toBeVisible();
  await expect(page.getByTestId('ring-ball')).toBeVisible();
  // The ring appears after the card and words are gone.
  await expect(page.getByTestId('login-card').locator('xpath=ancestor::div[contains(@class,"login-leave")]')).toHaveCSS('opacity', '0');
  const welcome = page.getByTestId('login-welcome');
  await expect(welcome).toBeVisible({ timeout: 6000 });
  await expect(ring).toHaveCount(0);
  await expect(welcome).toContainText('Welcome to the');
  await expect(welcome).toContainText('Sabaragamuwa Chamber of Commerce');
  await expect(welcome).toContainText('& Industry Portal');
  await expect(welcome.locator('img')).toHaveAttribute('src', /scci-logo-stack\.png/);
  // The shine runs after the three lines have landed.
  // One shared sweep runs across the logo and all three lines.
  expect(await welcome.evaluate((el) => getComputedStyle(el).animationName)).toBe('w3d-sweep');
  await page.waitForURL((u) => !u.pathname.includes('login'), { timeout: 8000 });
  expect(Date.now() - t0).toBeLessThan(6000); // about 5 s after "Verified"
  await expect(dashboard(page)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('login-handoff')).toHaveCount(0, { timeout: 3000 });
});

test('a click during the welcome skips straight to the dashboard (Escape and Enter too)', async ({ page }) => {
  for (const how of ['click', 'Escape', 'Enter']) {
    await page.goto('/login');
    await page.evaluate(() => localStorage.clear());
    await page.goto('/login');
    await fillAndSubmit(page);
    await expect(page.getByTestId('login-welcome')).toBeVisible({ timeout: 10_000 });
    const t = Date.now();
    if (how === 'click') await page.mouse.click(300, 300);
    else await page.keyboard.press(how);
    await page.waitForURL((u) => !u.pathname.includes('login'), { timeout: 3000 });
    expect(Date.now() - t).toBeLessThan(2500);
    await expect(dashboard(page)).toBeVisible({ timeout: 15_000 });
  }
});

test('failed sign-in: error shown, no blur, no ring, no welcome, button back to Sign in, card still on the right', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/login');
  await fillAndSubmit(page, ADMIN_USER, 'Definitely-Wrong-1!');
  await expect(page.getByTestId('login-error')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  await expect(page.getByTestId('login-bg-media')).toHaveAttribute('data-blurred', 'false');
  await expect(page.getByTestId('signin-ring')).toHaveCount(0);
  await expect(page.getByTestId('login-welcome')).toHaveCount(0);
  await expect(page.getByTestId('login-card')).toBeVisible();
  const box = await page.getByTestId('login-card').boundingBox();
  expect(box.x + box.width / 2).toBeGreaterThan(1920 * 0.7);
  expect(new URL(page.url()).pathname).toContain('login');
});

test('a double click sends one request', async ({ page }) => {
  await page.goto('/login');
  let calls = 0;
  page.on('request', (r) => { if (r.url().includes('/auth/login') && r.method() === 'POST') calls += 1; });
  await page.locator('#username').fill(ADMIN_USER);
  await page.locator('#password').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).dblclick();
  await expect(page.getByTestId('login-welcome')).toBeVisible({ timeout: 10_000 });
  expect(calls).toBe(1);
});

test('forced password change: no welcome, straight to the change-password screen, and it still works', async ({ page, request }) => {
  const adminToken = await login(request);
  const api = apiClient(request, adminToken);
  const username = `login.final${Date.now() % 1_000_000}`;
  const temporary = `Temp-${Date.now() % 100000}-Officer!`;
  const fresh = `Own-${Date.now() % 100000}-Officer!`;
  await api.post('/admin/users', { username, displayName: 'Login Final', role: 'MembershipOfficer', temporaryPassword: temporary });
  await page.goto('/login');
  await fillAndSubmit(page, username, temporary);
  await page.waitForURL(/change-password/, { timeout: 8000 });
  await expect(page.getByTestId('login-welcome')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Change your password' })).toBeVisible();
  await page.getByLabel('Current password').fill(temporary);
  await page.getByLabel('New password', { exact: true }).fill(fresh);
  await page.getByLabel('Confirm new password').fill(fresh);
  await page.getByRole('button', { name: /change|save|update/i }).first().click();
  await page.waitForURL((u) => !u.pathname.includes('change-password'), { timeout: 15_000 });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('poster instead of video; welcome about a second without ring or motion; then the dashboard', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByTestId('login-card')).toBeVisible();
    await expect(page.getByTestId('login-video-layer').locator('video')).toHaveCount(0);
    await expect(page.getByTestId('login-video-layer').locator('img')).toHaveAttribute('src', /login-bg-poster\.jpg/);
    expect(await page.locator('.login-in-card').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
    await fillAndSubmit(page);
    await expect(page.getByTestId('login-welcome')).toBeVisible({ timeout: 8000 });
    await expect(page.getByTestId('signin-ring')).toHaveCount(0);
    const name = await page.getByTestId('login-welcome').locator('.w3d').first().evaluate((el) => getComputedStyle(el).animationName);
    expect(name).toBe('none');
    await page.waitForURL((u) => !u.pathname.includes('login'), { timeout: 5000 });
    await expect(dashboard(page)).toBeVisible({ timeout: 15_000 });
  });
});

test.describe('phones and tablets', () => {
  test('390px: poster only, no horizontal scroll, headline hidden, sequence fits', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto('/login');
    await expect(page.getByTestId('login-card')).toBeVisible();
    await expect(page.getByTestId('login-video-layer').locator('video')).toHaveCount(0);
    await expect(page.getByTestId('login-video-layer').locator('img')).toHaveAttribute('src', /login-bg-poster\.jpg/);
    await expect(page.getByTestId('login-headline')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await fillAndSubmit(page);
    const welcome = page.getByTestId('login-welcome');
    await expect(welcome).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(1800);
    const fits = await welcome.evaluate((el) => [...el.querySelectorAll('.w3d')].every((w) => w.getBoundingClientRect().right <= window.innerWidth + 1 && w.getBoundingClientRect().left >= -1));
    expect(fits).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await ctx.close();
  });

  test('768px: headline above the card, no horizontal scroll', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const page = await ctx.newPage();
    await page.goto('/login');
    await expect(page.getByTestId('login-card')).toBeVisible();
    await expect(page.getByTestId('login-headline')).toBeVisible();
    const hb = await page.getByTestId('login-headline').boundingBox();
    const cb = await page.getByTestId('login-card').boundingBox();
    expect(hb.y + hb.height).toBeLessThanOrEqual(cb.y + 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await ctx.close();
  });
});

test('the app default is light (the dashboard opens white) and the theme button switches to dark and keeps it', async ({ browser }) => {
  const ctx = await browser.newContext();
  // An old saved choice from before the default was set, present on the very first load only.
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('scci_theme', 'dark'); } });
  const page = await ctx.newPage();
  await page.goto('/login');
  await expect(page.locator('html')).toHaveClass(/light/);
  await fillAndSubmit(page);
  await page.waitForURL((u) => !u.pathname.includes('login'), { timeout: 15_000 });
  await expect(page.locator('html')).toHaveClass(/light/);
  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await ctx.close();
});
