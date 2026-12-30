import { test, expect } from '@playwright/test';
import { ADMIN_PASSWORD, apiClient, draftApplication, expectNoConsoleErrors, login, openAs, randomNic } from './helpers.js';

// Phase 7b (visual rebuild, part 2): content and console errors, light and dark. Screenshots only on failure.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const sidebarLink = (page, name) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: new RegExp(`^${name} Accounts`) });

test('P7b-1: Applications: header from the sidebar, quick registration, toolbar, rows with codes and no left type line', async ({
  page,
}) => {
  const draft = await draftApplication(api, { name: `P7b Row ${Date.now().toString().slice(-6)}` });
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto('/participants');
    await expect(page.getByRole('heading', { name: 'Active Accounts' })).toBeVisible();
    for (const b of ['Register General Member', 'Register Corporate', 'Register Association']) {
      await expect(page.getByRole('button', { name: b, exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder(/Search by Name, NIC/)).toBeVisible();
    await expect(page.getByLabel('Membership standing')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters/ })).toBeVisible();
    await expect(page.getByTestId('applications-report-button')).toBeVisible();

    await page.getByPlaceholder(/Search by Name, NIC/).fill(draft.name);
    const row = page.getByTestId('participant-results-list').getByRole('listitem').filter({ hasText: draft.name });
    await expect(row).toHaveAttribute('data-type', 'Organisation');
    // P8-0c: the coloured left type line was removed (the boards have none).
    expect(await row.evaluate((el) => el.style.boxShadow)).toBe('');
    await expect(row).toContainText(/SCCI-A-/);
    await expect(row.getByRole('link', { name: 'Open' })).toBeVisible();

    // Filters panel opens (glass drawer) and closes.
    await page.getByRole('button', { name: /^Filters/ }).click();
    await expect(page.getByText('Directory Filters')).toBeVisible();
    await expect(page.getByLabel('District')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto('/participants');

    // Deactivated view: header switches from the sidebar; no quick registration there.
    await sidebarLink(page, 'Deactivated').click();
    await expect(page.getByRole('heading', { name: 'Deactivated Accounts' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Register General Member', exact: true })).toHaveCount(0);
  }
  expectNoConsoleErrors(errors);
});

test('P7b-2: participant detail: header numbers, tabs and actions kept, timeline + eligibility in light and dark', async ({ page }) => {
  const draft = await draftApplication(api, { complete: false });
  const applicant = await api.get(`/participants/${draft.participantId}`);
  const members = await api.get('/participants?page=1&pageSize=1&memberStatus=Member');
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto(`/participants/${draft.participantId}`);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(applicant.displayName);
    await expect(page.getByTestId('header-number')).toContainText(`Request No. ${applicant.scciCode}`);
    for (const t of ['Profile', 'Businesses', 'Representatives', 'Wings', 'Applications']) {
      await expect(page.getByRole('tab', { name: t, exact: true })).toBeVisible();
    }
    for (const b of [/Dossier \(Print \/ Export\)/, /^Deactivate$/, /^Delete$/]) {
      await expect(page.getByRole('button', { name: b }).first()).toBeVisible();
    }
    await page.getByRole('tab', { name: 'Applications', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Applications', exact: true })).toHaveAttribute('data-state', 'active');
    await expect(page.getByRole('columnheader', { name: 'Eligibility Decision' })).toBeVisible();
    await expect(page.locator(`a[href="/applications/${draft.appId}"]`).first()).toBeVisible();
    // The application page has the approval timeline (Eligibility, Committee, Board) in the new style.
    await page.locator(`a[href="/applications/${draft.appId}"]`).first().click();
    await expect(page.getByTestId('status-timeline').first()).toContainText('Committee');
    await expect(page.getByTestId('status-timeline').first()).toContainText('Board');

    if (members.items.length) {
      const m = await api.get(`/participants/${members.items[0].id}`);
      await page.goto(`/participants/${m.id}`);
      // A Life Member shows "Life Member No: ... (Member No: ...)" instead.
      await expect(page.getByTestId('header-number')).toContainText(new RegExp(`Member No[.:] ${m.member.membershipNo}`));
      await expect(page.getByTestId('header-number')).toContainText('SCCI-M');
    }
  }
  expectNoConsoleErrors(errors);
});

test('P7b-2b: Phase 6b screens: membership details + edit with reason, change history, historical payment and marks', async ({
  page,
}) => {
  const name = `P7b Paper ${Date.now().toString().slice(-6)}`;
  const p = await api.post('/participants/individuals', { existingMember: true, displayName: name, nic: randomNic(), mobile: '0771234567' });
  const future = new Date(Date.now() + 100 * 86400000).toISOString().slice(0, 10);
  const saved = await api.post(`/participants/${p.id}/existing-member`, {
    memberSince: '2006-06-06', category: 'IndividualNormal', nomineeName: 'Kamala Perera', nomineeRelationship: 'Mother', nomineeContact: '0712223334', validUntil: future, oldMembershipNo: 'P7B-OLD',
  });
  await api.post(`/members/${saved.memberId}/payments/historical`, {
    paidDate: '2015-01-10', amount: 1500, year: 2015, purpose: 'Annual fee', receiptNo: 'R-7B',
  });
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto(`/participants/${p.id}`);
    await expect(page.getByTestId('header-number')).toContainText(`Member No. ${saved.membershipNo}`);
    await expect(page.getByTestId('header-old-number')).toContainText('P7B-OLD');
    await expect(page.getByTestId('historical-entry-chip').first()).toBeVisible();

    const details = page.getByTestId('existing-member-details');
    await expect(details.getByTestId('old-member-no')).toHaveText('P7B-OLD');
    await details.getByRole('button', { name: 'Edit membership details' }).click();
    const form = page.getByTestId('existing-member-edit');
    await expect(form.getByLabel(/Reason/)).toBeVisible();
    await form.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByTestId('change-history')).toContainText('Historical entry');

    await page.getByRole('tab', { name: /Billing/ }).click();
    await page.getByTestId('add-historical-payment').click();
    await expect(page.getByLabel('Payment date')).toBeVisible();
    await expect(page.getByLabel('Receipt / reference')).toBeVisible();
    await expect(page.getByTestId('historical-payment-chip').first()).toHaveText('Historical');
  }
  expectNoConsoleErrors(errors);
});

const ADMIN_TABS = [
  ['profile', 'Admin Profile & Avatar'],
  ['security', 'Password & Security Hub'],
  ['metadata', 'Chamber Institutional Info'],
  ['signatories', 'Signatures & Chamber Seal'],
  ['fees', 'Fee Matrix'],
  ['scale', 'Enterprise Scale Thresholds'],
  ['policy', 'Policies & DB Maintenance'],
  ['users', 'User Accounts & Roles'],
  ['services', 'Services'],
];

test('P7b-3: Admin Settings shell: hero, 9 folder tabs (colours, icon tiles, edge arrows)', async ({ page }) => {
  // These checks start from the dark look; the app default is light, so the test asks for dark once (a choice made later is kept).
  await page.addInitScript(() => { if (!localStorage.getItem('scci_theme_default_light')) { localStorage.setItem('scci_theme', 'dark'); localStorage.setItem('scci_theme_default_light', '1'); } });
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  const hero = page.getByTestId('admin-hero');
  await expect(hero).toContainText('System Governance');
  expect(await hero.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('hero-dark.jpg');
  const colours = ['#2563EB', '#1BA3C6', '#2F9E44', '#D9A021'];
  for (const [i, [id, label]] of ADMIN_TABS.entries()) {
    const tab = page.getByTestId(`admin-tab-${id}`);
    await expect(tab).toHaveText(label);
    await expect(tab.locator('.folder-tab-icon svg')).toHaveCount(1);
    expect(await tab.evaluate((el) => el.style.getPropertyValue('--tab-color'))).toBe(colours[i % 4]);
  }
  await expect(page.getByTestId('admin-tab-profile')).toHaveClass(/folder-tab-active/);
  await page.getByRole('button', { name: /Fee Matrix/ }).click();
  await expect(page.getByTestId('admin-tab-fees')).toHaveAttribute('aria-current', 'page');

  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(page.getByTestId('tabs-arrow-right').or(page.getByTestId('tabs-arrow-left')).first()).toBeVisible();
  await page.getByTestId('theme-toggle').click();
  await expect.poll(() => hero.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('hero-light.jpg');
  expectNoConsoleErrors(errors);
});

test('P7b-4: Admin Settings tab contents in light and dark (forms, fee matrix, scale, policy pills, strength meter, users)', async ({
  page,
}) => {
  const errors = await openAs(page, token);
  const expectations = {
    profile: /Save Profile Changes/,
    security: /Verify current password/, // the new-password fields appear after the current password is verified
    metadata: /Chamber details/,
    signatories: /Signatories and seal/,
    fees: /Entrance fee/,
    scale: /Enterprise Scale/,
    policy: /Membership lifecycle/,
    users: /User/,
    services: /Training & Workshops/,
  };
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto('/admin/settings');
    for (const [id] of ADMIN_TABS) {
      await page.getByTestId(`admin-tab-${id}`).click();
      await expect(page.getByTestId('admin-panel')).toContainText(expectations[id]);
    }
    // Password strength meter reacts.
    await page.getByTestId('admin-tab-security').click();
    await page.getByTestId('current-password').fill(ADMIN_PASSWORD);
    await page.getByTestId('verify-current').click();
    await expect(page.getByTestId('admin-panel')).toContainText('Security Policy Requirements Checklist');
    await expect(page.getByTestId('admin-panel')).toContainText('Entropy Strength');
    // Policy pills: five, a click marks the section.
    await page.getByTestId('admin-tab-policy').click();
    const pills = page.getByTestId('section-pills');
    await expect(pills.getByRole('link')).toHaveCount(6); // P9b: + Master lists
    await pills.getByRole('link', { name: 'Youth Club' }).click();
    await expect(pills.getByRole('link', { name: 'Youth Club' })).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#policy-youth')).toBeInViewport();
  }
  expectNoConsoleErrors(errors);
});

test('P7b-5: login page, dialogs, toasts, empty + error states in the brand style, light and dark', async ({ browser }) => {
  for (const theme of ['dark', 'light']) {
    // Logged-out context: the login page follows the saved theme.
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto('/login');
    await expect(page.getByTestId('login-card')).toBeVisible();
    await expect(page.locator('html')).toHaveClass(new RegExp(theme));
    await expect(page.getByLabel('Username')).toBeVisible();
    await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    // The background video plays behind the card in both themes; the login page always uses the dark look (the theme choice applies inside the app only).
    await expect(page.getByTestId('login-video-layer').locator('video')).toHaveCount(1);
    // The background is the MP4 only (no WebM source any more).
    await expect(page.getByTestId('login-video-layer').locator('video')).toHaveAttribute('src', /login-bg\.mp4/);
    await expect(page.getByTestId('login-video-layer').locator('video source')).toHaveCount(0);
    await expect(page.getByTestId('login-scrim')).toHaveCount(1);
    await expect(page.locator('[data-theme-login]')).toHaveAttribute('data-theme-login', 'dark');
    const z = await page.evaluate(() => ({
      video: getComputedStyle(document.querySelector('[data-testid="login-video-layer"]')).zIndex,
      card: getComputedStyle(document.querySelector('[data-testid="login-card"]').closest('.relative.z-10')).zIndex,
    }));
    expect(Number(z.card)).toBeGreaterThan(Number(z.video));
    // Validation messages still work.
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('Username is required')).toBeVisible();
    expect(errors.filter((e) => !/favicon|Failed to load resource/i.test(e))).toEqual([]);
    await ctx.close();
  }
});

test('P7b-5: shared dialog and toast styles in the app shell', async ({ page }) => {
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto('/participants');
    await expect(page.getByRole('heading', { name: 'Active Accounts' })).toBeVisible();
    // Empty state on a search with no results.
    await page.getByPlaceholder(/Search by Name, NIC/).fill(`zz-no-match-${Date.now()}`);
    await expect(page.getByText('No active accounts match your search')).toBeVisible();
    // Toast and dialog surfaces use the brand glass rules (computed styles).
    const toastCss = await page.evaluate(() => {
      const el = document.createElement('div');
      el.className = 'scci-toast';
      document.body.appendChild(el);
      const cs = getComputedStyle(el);
      const d = document.createElement('div');
      d.setAttribute('role', 'dialog');
      document.body.appendChild(d);
      const r = { radius: cs.borderRadius, dialogTop: getComputedStyle(d).borderTopColor };
      el.remove();
      d.remove();
      return r;
    });
    expect(toastCss.radius).toBe('14px');
    expect(toastCss.dialogTop).toBe('rgb(37, 99, 235)');
  }
  expectNoConsoleErrors(errors);
});

test('P7b-6: walkthrough in light and dark: Dashboard, New Intake, Applications, participant detail, Admin Settings', async ({
  page,
}) => {
  const draft = await draftApplication(api, { complete: false });
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), theme);
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(new RegExp(theme));
    await expect(page.getByTestId('dashboard-hero')).toContainText('Welcome');
    await expect(page.getByTestId('folder-tabs')).toBeVisible();

    await page.goto('/intake/new');
    await expect(page.getByTestId('intake-rail')).toBeVisible();

    await page.goto('/participants');
    await expect(page.getByRole('heading', { name: 'Active Accounts' })).toBeVisible();
    await expect(page.getByTestId('participant-results-list')).toBeVisible();

    await page.goto(`/participants/${draft.participantId}`);
    await expect(page.getByTestId('header-number')).toContainText('Request No.');
    await expect(page.getByRole('tab', { name: 'Profile', exact: true })).toBeVisible();

    await page.goto('/admin/settings');
    await expect(page.getByTestId('admin-hero')).toContainText('System Governance');
    await expect(page.getByTestId('admin-panel')).toBeVisible();
  }
  expectNoConsoleErrors(errors);
});
