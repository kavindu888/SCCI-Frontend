import { expect, test } from '@playwright/test';

test.describe('Dashboard-Only Theme Engine & Enterprise Governance Layout', () => {
  test('login portal strictly dark glassmorphism without theme toggles, with spinning chamber-wheel', async ({ page }) => {
    // 1. Visit Login page
    await page.goto('/login');

    // Default must be strictly dark mode
    const html = page.locator('html');
    await expect(html).toHaveClass(/dark/);

    // Verify chamber wheel orbital assembly exists and animation class is active
    const orbitRing = page.locator('.animate-chamber-wheel');
    await expect(orbitRing).toBeVisible();

    // Verify NO theme toggle button exists on the login page per strict isolation rule
    const themeBtnOnLogin = page.getByRole('button', { name: /switch to light mode/i });
    await expect(themeBtnOnLogin).toHaveCount(0);
  });

  test('interior dashboard supports light and dark mode, collapsible sidebar, and gov layout', async ({ page }) => {
    // 1. Authenticate via username/password (credentials come from the environment, never from the repo)
    const { SCCI_ADMIN_USER, SCCI_ADMIN_PASSWORD } = process.env;
    test.skip(!SCCI_ADMIN_USER || !SCCI_ADMIN_PASSWORD, 'Set SCCI_ADMIN_USER and SCCI_ADMIN_PASSWORD to run this test');
    await page.goto('/login');
    await page.getByLabel('Username').fill(SCCI_ADMIN_USER);
    await page.locator('#password').fill(SCCI_ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByTestId('current-user')).toBeVisible();

    const html = page.locator('html');

    // 2. Verify Gov-Friendly Flat Dashboard Elements
    await expect(page.getByText('Sabaragamuwa Chamber of Commerce & Industry', { exact: false })).toBeVisible();
    await expect(page.getByTestId('arrears-count')).toBeVisible();
    await expect(page.getByRole('link', { name: /New Intake Wizard/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Search Directory/i })).toBeVisible();
    await expect(page.getByTestId('recent-applications')).toBeVisible();

    // 3. Test Sidebar Collapse Feature & Zero Overlap
    const collapseBtn = page.getByRole('button', { name: /collapse sidebar/i });
    await expect(collapseBtn).toBeVisible();
    await collapseBtn.click();

    // Verify sidebar collapsed: button aria-label changes to expand
    const expandBtn = page.getByRole('button', { name: /expand sidebar/i });
    await expect(expandBtn).toBeVisible();

    // Verify zero overlap between SCCI logo emblem and expand toggle icon
    const logoEmblem = page.locator('aside svg').first();
    const logoBox = await logoEmblem.boundingBox();
    const expandBox = await expandBtn.boundingBox();
    if (logoBox && expandBox) {
      expect(expandBox.y).toBeGreaterThanOrEqual(logoBox.y + logoBox.height);
    }

    // Verify localStorage updated for collapse
    const isCollapsed = await page.evaluate(() => localStorage.getItem('scci_sidebar_collapsed'));
    expect(isCollapsed).toBe('true');

    // Verify current-user testid remains in DOM
    await expect(page.getByTestId('current-user')).toBeAttached();

    // 4. Test Sidebar Expand
    await expandBtn.click();
    await expect(collapseBtn).toBeVisible();

    // 5. Test Light Mode on Top Header Bar
    const topHeaderThemeBtn = page.getByRole('button', { name: /switch to light mode/i });
    await expect(topHeaderThemeBtn).toBeVisible();
    await topHeaderThemeBtn.click();
    await expect(html).toHaveClass(/light/);

    // Persists across interior page reload
    await page.reload();
    await expect(html).toHaveClass(/light/);
    expect(await page.evaluate(() => localStorage.getItem('scci_theme'))).toBe('light');

    // 6. Test Dark Mode Switch on Top Header Bar
    const topHeaderDarkBtn = page.getByRole('button', { name: /switch to dark mode/i });
    await expect(topHeaderDarkBtn).toBeVisible();
    await topHeaderDarkBtn.click();
    await expect(html).toHaveClass(/dark/);
    expect(await page.evaluate(() => localStorage.getItem('scci_theme'))).toBe('dark');

    // 7. Verify NO "Ctrl+K" or "Ctrl K" badges exist on the UI
    await expect(page.getByText('Ctrl K')).toHaveCount(0);
    await expect(page.getByText('Ctrl+K')).toHaveCount(0);

    // 8. Test Interactive Sri Lankan Holiday Calendar Modal
    const calendarTrigger = page.getByRole('button', { name: /View Sri Lankan Statutory Holiday Calendar/i });
    await expect(calendarTrigger).toBeVisible();
    await calendarTrigger.click();

    // Verify modal appears with statutory holiday details
    await expect(page.getByText('Sri Lankan Official Statutory Calendar')).toBeVisible();
    await expect(page.getByText(/Holidays Act No. 29 of 1971/i)).toBeVisible();
    await expect(page.getByText('🌕 Poya Day')).toBeVisible();

    // Close calendar dialog via Escape or close button
    await page.keyboard.press('Escape');
    await expect(page.getByText('Sri Lankan Official Statutory Calendar')).not.toBeVisible();

    // 9. Test Uniform Button Styling & Dark Mode Glow
    await page.goto('/participants');
    const registerIndBtn = page.getByRole('button', { name: 'Register Individual', exact: true });
    const registerOrgBtn = page.getByRole('button', { name: 'Register Organisation', exact: true });
    await expect(registerIndBtn).toBeVisible();
    await expect(registerOrgBtn).toBeVisible();

    // Both buttons share the exact same base color theme / style foundation
    await expect(registerIndBtn).toHaveClass(/bg-blue-600/);
    await expect(registerOrgBtn).toHaveClass(/bg-blue-600/);
    await expect(registerIndBtn).toHaveClass(/dark:shadow-/);
    await expect(registerOrgBtn).toHaveClass(/dark:shadow-/);

    // 10. Test Small Mobile Viewport (iPhone SE / 375px) Responsiveness
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await expect(page.getByText('Sabaragamuwa Chamber of Commerce & Industry', { exact: false })).toBeVisible();
    await expect(page.getByTestId('arrears-count')).toBeVisible();

    // Verify zero horizontal overflow on mobile body
    const fitsViewport = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(fitsViewport).toBe(true);

    // 11. Test Top Header Log Out Button
    const logoutBtn = page.getByRole('button', { name: 'Log out' });
    await expect(logoutBtn).toBeVisible();
    await logoutBtn.click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
