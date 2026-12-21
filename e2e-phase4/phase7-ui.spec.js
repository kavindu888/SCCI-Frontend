import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Phase 7a (visual rebuild): content and console errors only, in light and dark. No screenshots unless a test fails.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

test('P7a-1: theme tokens, fonts, glass panels; the theme choice persists after a reload', async ({ page }) => {
  // These checks start from the dark look; the app default is light, so the test asks for dark once (a choice made later is kept).
  await page.addInitScript(() => { if (!localStorage.getItem('scci_theme_default_light')) { localStorage.setItem('scci_theme', 'dark'); localStorage.setItem('scci_theme_default_light', '1'); } });
  const errors = await openAs(page, token);
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveClass(/dark/);
  await expect(page.locator('body')).toHaveClass(/shell-canvas/);

  const fonts = await page.evaluate(() => ({
    body: getComputedStyle(document.body).fontFamily,
    h1: getComputedStyle(document.querySelector('h1')).fontFamily,
    blue: getComputedStyle(document.documentElement).getPropertyValue('--brand-blue').trim(),
    bg: getComputedStyle(document.documentElement).getPropertyValue('--app-bg').trim(),
  }));
  expect(fonts.body).toContain('Inter');
  expect(fonts.h1).toContain('Plus Jakarta Sans');
  expect(fonts.blue.toUpperCase()).toBe('#1B3E9C');
  expect(fonts.bg.toUpperCase()).toBe('#0A0E19');

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(html).toHaveClass(/light/);
  await page.reload();
  await expect(html).toHaveClass(/light/);
  await expect(html).not.toHaveClass(/(^|\s)dark(\s|$)/);
  expect(await page.evaluate(() => localStorage.getItem('scci_theme'))).toBe('light');

  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  expectNoConsoleErrors(errors);
});

test('P7a-2: sidebar (logo states, nav, counts, Admin Settings at the bottom, collapse toggle), header buttons, favicon', async ({
  page,
}) => {
  // These checks start from the dark look; the app default is light, so the test asks for dark once (a choice made later is kept).
  await page.addInitScript(() => { if (!localStorage.getItem('scci_theme_default_light')) { localStorage.setItem('scci_theme', 'dark'); localStorage.setItem('scci_theme_default_light', '1'); } });
  const [activeList, inactiveList] = await Promise.all([
    api.get('/participants?page=1&pageSize=1&status=active'),
    api.get('/participants?page=1&pageSize=1&status=inactive'),
  ]);
  const errors = await openAs(page, token);
  await page.addInitScript(() => localStorage.setItem('scci_sidebar_collapsed', 'false'));
  await page.goto('/');

  const sidebar = page.getByRole('complementary', { name: 'Sidebar navigation' });
  const main = sidebar.getByRole('navigation', { name: 'Main' });
  await expect(sidebar.getByTestId('sidebar-logo')).toHaveAttribute('src', '/brand/scci-logo-dark.png');
  await expect(sidebar.getByRole('button', { name: 'Quick find (Ctrl+K)' })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  await expect(main.getByRole('link', { name: 'New Intake' })).toBeVisible();
  await expect(main.getByRole('button', { name: 'Applications' })).toBeVisible();
  // R1.1: the group is closed until the user opens it.
  await main.getByRole('button', { name: 'Applications' }).click();
  const active = main.getByRole('link', { name: /^Active Accounts/ });
  const inactive = main.getByRole('link', { name: /^Deactivated Accounts/ });
  await expect(active.getByTestId('nav-count')).toHaveText(String(activeList.total));
  await expect(inactive.getByTestId('nav-count')).toHaveText(String(inactiveList.total));
  await expect(sidebar.getByRole('navigation', { name: 'Settings' }).getByRole('link', { name: 'Admin Settings' })).toBeVisible();
  await expect(sidebar.getByTestId('current-user')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /\/brand\/favicon-scci\.png/);

  // Sub-links open the lists (no pill tabs on the page).
  await inactive.click();
  await expect(page.getByRole('heading', { name: 'Deactivated Accounts' })).toBeVisible();
  await expect(page.getByRole('tablist', { name: 'Account status' })).toHaveCount(0);
  await active.click();
  await expect(page.getByRole('heading', { name: 'Active Accounts' })).toBeVisible();

  // Collapse: square icon, chevron rotates; expand again.
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
  await expect(sidebar.getByTestId('sidebar-icon')).toHaveAttribute('src', '/brand/scci-icon-dark.png');
  await expect(page.getByTestId('sidebar-toggle').locator('svg')).toHaveClass(/rotate-180/);
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(sidebar).toHaveAttribute('data-collapsed', 'false');

  // Light mode: the light logo, no gradient box.
  await page.getByTestId('theme-toggle').click();
  await expect(sidebar.getByTestId('sidebar-logo')).toHaveAttribute('src', '/brand/scci-logo-light.png');
  await expect(sidebar.locator('.gradient-border')).toHaveCount(0);
  await page.getByTestId('theme-toggle').click();
  await expect(sidebar.locator('.gradient-border')).toHaveCount(0); // P7c-2: no box in dark either
  expectNoConsoleErrors(errors);
});

test('P7a-3: Dashboard shell: hero, header actions, folder tabs (colours, icon tiles, active joins the panel, edge arrows)', async ({
  page,
}) => {
  // These checks start from the dark look; the app default is light, so the test asks for dark once (a choice made later is kept).
  await page.addInitScript(() => { if (!localStorage.getItem('scci_theme_default_light')) { localStorage.setItem('scci_theme', 'dark'); localStorage.setItem('scci_theme_default_light', '1'); } });
  const errors = await openAs(page, token);
  await page.goto('/');
  const hero = page.getByTestId('dashboard-hero');
  await expect(hero).toBeVisible();
  expect(await hero.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('hero-dark.jpg');
  await expect(hero.getByRole('heading', { level: 1 })).toContainText('Welcome');
  await expect(page.getByTestId('dashboard-date')).toContainText('Public holidays');
  await expect(page.getByTestId('audit-report-button')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Refresh analytics data' })).toBeVisible();

  // Holidays calendar opens from the date chip.
  await page.getByTestId('dashboard-date').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  const ids = ['overview', 'sectors', 'wings', 'alerts', 'templates'];
  const colours = ['#2563EB', '#1BA3C6', '#2F9E44', '#D9A021', '#2563EB'];
  for (const [i, id] of ids.entries()) {
    const tab = page.getByTestId(`dashboard-tab-${id}`);
    await expect(tab.locator('.folder-tab-icon svg')).toHaveCount(1);
    expect(await tab.evaluate((el) => el.style.getPropertyValue('--tab-color'))).toBe(colours[i]);
  }
  await expect(page.getByTestId('dashboard-tab-overview')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('dashboard-tab-overview')).toHaveClass(/folder-tab-active/);
  await expect(page.getByTestId('dashboard-tab-sectors')).toHaveClass(/folder-tab-idle/);
  // Inactive tabs are solid (opaque) so they stay readable over the hero.
  const idleBg = await page.getByTestId('dashboard-tab-sectors').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(idleBg).not.toMatch(/rgba\(.*, 0(\.\d+)?\)$/);
  await page.getByTestId('dashboard-tab-wings').click();
  await expect(page).toHaveURL(/tab=wings/);
  await expect(page.getByTestId('dashboard-tab-wings')).toHaveAttribute('aria-current', 'page');

  // Narrow window: the tabs overflow and the edge arrows scroll them.
  await page.setViewportSize({ width: 900, height: 800 });
  await page.getByTestId('dashboard-tab-overview').click();
  const right = page.getByTestId('tabs-arrow-right');
  await expect(right).toBeVisible();
  await right.click();
  await expect(page.getByTestId('tabs-arrow-left')).toBeVisible();

  // Light mode uses the light hero.
  await page.getByTestId('theme-toggle').click();
  await expect.poll(() => hero.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('hero-light.jpg');
  expectNoConsoleErrors(errors);
});

test('P7a-4: Overview: KPI cards, charts with tooltip / crosshair / click-to-filter, procedures, awaiting table, purged trail', async ({
  page,
}) => {
  const a = await api.get('/dashboard/analytics');
  const errors = await openAs(page, token);
  await page.goto('/');

  for (const id of ['chamber-roll', 'intake-pipeline', 'youth', 'women']) {
    const card = page.getByTestId(`kpi-${id}`);
    await expect(card).toBeVisible();
    // No coloured top border on KPI cards.
    expect(await card.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(
      await card.evaluate((el) => getComputedStyle(el).borderBottomColor)
    );
  }
  await expect(page.getByTestId('kpi-chamber-roll').getByTestId('value')).toHaveText(String(a.kpis.chamberRoll));

  // Order: velocity, retention wave, sectors, active vs lapsed, scales.
  const order = await page
    .locator('[data-testid^="chart-"]:is([data-testid="chart-velocity"],[data-testid="chart-retention"],[data-testid="chart-sectors"],[data-testid="chart-active-lapsed"],[data-testid="chart-scales"])')
    .evaluateAll((els) => els.map((e) => e.dataset.testid));
  expect(order).toEqual(['chart-velocity', 'chart-retention', 'chart-sectors', 'chart-active-lapsed', 'chart-scales']);

  // Line chart: hover shows a tooltip and a dashed crosshair; a legend click filters to one series.
  const velocity = page.getByTestId('chart-velocity');
  await velocity.locator('svg').hover({ position: { x: 200, y: 60 } });
  await expect(velocity.getByTestId('chart-tooltip')).toBeVisible();
  await expect(velocity.getByTestId('chart-tooltip')).toContainText('Submitted');
  await expect(velocity.getByTestId('chart-crosshair')).toHaveAttribute('stroke-dasharray', '4 4');
  await velocity.getByTestId('series-toggle').first().click();
  await expect(velocity.getByTestId('chart-filter')).toContainText('Submitted');
  await velocity.getByTestId('chart-filter').click();
  await expect(velocity.getByTestId('chart-filter')).toHaveCount(0);

  // Retention wave has the five statuses.
  const wave = page.getByTestId('chart-retention');
  await wave.locator('svg').hover({ position: { x: 30, y: 60 } });
  await expect(wave.getByTestId('chart-tooltip')).toContainText('Active');

  // Donut: legend click filters; the centre shows the chosen segment.
  const lapsed = page.getByTestId('chart-active-lapsed');
  await lapsed.getByTestId('legend-item').first().getByRole('button').click();
  await expect(lapsed.getByTestId('chart-filter')).toContainText('On the roll');
  await expect(lapsed.locator('svg text').first()).toHaveText(String(a.kpis.chamberRoll));

  // Bars: hover tooltip + crosshair, click filters.
  const scales = page.getByTestId('chart-scales');
  if ((a.kpis.rollBusinesses ?? 0) > 0) {
    await scales.getByTestId('bar').first().hover();
    await expect(scales.getByTestId('chart-tooltip')).toBeVisible();
    await expect(scales.getByTestId('chart-crosshair')).toBeVisible();
    await scales.getByTestId('bar').first().click();
    await expect(scales.getByTestId('chart-filter')).toContainText('Micro');
  }

  await expect(page.getByRole('heading', { name: 'Primary Administrative Procedures' })).toHaveCount(0); // P7c-4: removed
  await expect(page.getByRole('heading', { name: 'Applications Awaiting Administrative Decision' })).toBeVisible();
  const purged = page.getByTestId('purged-records');
  await purged.scrollIntoViewIfNeeded();
  await expect(purged).toContainText('Purged Accounts');
  await expect(purged.getByRole('button', { name: /delete/i })).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('P7a-5: Dashboard tabs 2 to 5 render their sections in dark and light (content + console errors)', async ({ page }) => {
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto('/?tab=sectors');
    await expect(page.locator('html')).toHaveClass(new RegExp(theme));

    const sectors = page.getByTestId('sectors-tab');
    await expect(sectors.getByTestId('sector-cards')).toBeVisible();
    for (const id of ['trade-composition', 'scale-bars', 'scale-bands', 'cross-tab']) {
      await expect(sectors.getByTestId(id)).toBeVisible();
    }
    await expect(sectors.getByTestId('cross-total')).toHaveText(/^\d+$/);

    await page.getByTestId('dashboard-tab-wings').click();
    await expect(page.locator('[data-testid^="club-card-"]')).toHaveCount(4);
    await expect(page.locator('[data-testid^="roster-card-"]').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Register Club Affiliate/ })).toBeVisible();
    await expect(page.getByText(/Male|Female/).first()).toBeVisible();

    await page.getByTestId('dashboard-tab-alerts').click();
    const alerts = page.getByTestId('alerts-tab');
    for (const id of ['alert-renewal-horizon', 'alert-urgent', 'alert-age-out', 'validity-register']) {
      await expect(alerts.getByTestId(id)).toBeVisible();
    }

    await page.getByTestId('dashboard-tab-templates').click();
    await expect(page.getByTestId('download-assoc-xlsx')).toBeVisible();
    await expect(page.getByTestId('download-corp-xlsx')).toBeVisible();
  }
  expectNoConsoleErrors(errors);
});

test('P7a-6: New Intake: mode switch, 3 forms, 5 steps, right column (eligibility + override, fees, next), request number', async ({
  page,
}) => {
  // These checks start from the dark look; the app default is light, so the test asks for dark once (a choice made later is kept).
  await page.addInitScript(() => { if (!localStorage.getItem('scci_theme_default_light')) { localStorage.setItem('scci_theme', 'dark'); localStorage.setItem('scci_theme_default_light', '1'); } });
  const errors = await openAs(page, token);
  await page.goto('/intake/new');

  const mode = page.getByRole('radiogroup', { name: 'Intake mode' });
  await expect(mode.getByRole('radio', { name: 'New application' })).toHaveAttribute('aria-checked', 'true');
  await expect(mode.getByRole('radio', { name: 'Existing member' })).toBeVisible();
  for (const t of ['Register General Member', 'Register Corporate / Corporation', 'Register Association']) {
    await expect(page.getByRole('tab', { name: t })).toBeVisible();
  }
  await expect(page.getByRole('list', { name: 'Intake progress' }).getByRole('listitem')).toHaveCount(5);
  const rail = page.getByTestId('intake-rail');
  await expect(rail.getByTestId('rail-eligibility')).toContainText('override');
  await expect(rail.getByTestId('rail-fees')).toContainText('Select a membership category');
  await expect(rail.getByTestId('rail-next')).toContainText('Board');

  // Existing mode: same forms, the rail explains the direct save. Back to new.
  await mode.getByRole('radio', { name: 'Existing member' }).click();
  await expect(rail.getByTestId('rail-next')).toContainText('Next after save');
  await mode.getByRole('radio', { name: 'New application' }).click();

  // A drafted application on step 4: checks + fee box; step 5: Submit sits in the right column.
  const draft = await draftApplication(api, { complete: false });
  const p = await api.get(`/participants/${draft.participantId}`);
  await page.evaluate(
    ({ p, appId }) =>
      sessionStorage.setItem(
        'scci_intake_wizard',
        JSON.stringify({
          participant: { id: p.id, displayName: p.displayName, type: p.type, identifier: p.identifier, scciCode: p.scciCode },
          applicationId: appId,
          step: 3,
          maxReached: 4,
          mode: 'new',
        })
      ),
    { p, appId: draft.appId }
  );
  await page.reload();
  await expect(page.getByTestId('request-number')).toContainText(/SCCI-A/);
  await expect(page.getByTestId('request-number')).toContainText(p.scciCode);
  await expect(rail.getByTestId('eligibility-checks')).toBeVisible();
  await expect(rail.getByTestId('fee-entrance').or(rail.getByTestId('fee-not-configured'))).toBeVisible();

  await page.getByRole('list', { name: 'Intake progress' }).getByRole('button', { name: /Submit/ }).click();
  await expect(page.getByText('Step 5 of 5')).toBeVisible();
  await expect(page.getByTestId('submit-in-rail')).toBeVisible();
  await expect(rail.getByRole('button', { name: /Submit for review/ })).toBeVisible();
  // Not every rule is met (incomplete draft): submitting is still possible, the override is asked at Eligibility.
  await expect(rail.getByText('Some rules are not met.')).toBeVisible();

  // Light mode renders the same content.
  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveClass(/light/);
  await expect(rail.getByTestId('rail-fees')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('P7a-7: Dashboard and New Intake in light and dark (content + console errors)', async ({ page }) => {
  const errors = await openAs(page, token);
  for (const theme of ['light', 'dark']) {
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(new RegExp(theme));
    await expect(page.getByTestId('dashboard-hero')).toContainText('Welcome');
    await expect(page.getByTestId('kpi-chamber-roll').getByTestId('value')).toHaveText(/^\d+$/);
    await expect(page.getByTestId('chart-velocity')).toBeVisible();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'New Intake' }).click();
    await expect(page.getByRole('heading', { name: 'New intake' })).toBeVisible();
    await expect(page.getByTestId('intake-rail')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Register General Member' })).toBeVisible();
  }
  expectNoConsoleErrors(errors);
});
