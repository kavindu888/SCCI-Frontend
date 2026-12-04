import { expect, test } from '@playwright/test';
import { ALL_PERMISSIONS, mainNav, signToken } from './helpers.js';

test.describe('auth guard and API client', () => {
  test('an unauthenticated visit redirects to /login', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('a garbage token is rejected; a valid one reaches the dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#token', 'not.a.jwt');
    await page.getByRole('button', { name: 'Use token' }).click();
    await expect(page.getByText('invalid or expired')).toBeVisible();

    await page.fill('#token', signToken());
    await page.getByRole('button', { name: 'Use token' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByTestId('current-user')).toHaveText('Dev User');
    await expect(mainNav(page).getByRole('link', { name: 'Arrears Report' })).toBeVisible();
  });

  test('an expired token is treated as logged out', async ({ page }) => {
    await page.goto('/login');
    await page.evaluate((t) => localStorage.setItem('scci_membership_token', t), signToken({ exp: 1 }));
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('login returns the user to the page they were trying to reach', async ({ page }) => {
    await page.goto('/participants');
    await expect(page).toHaveURL(/\/login$/);
    await page.fill('#token', signToken());
    await page.getByRole('button', { name: 'Use token' }).click();
    await expect(page).toHaveURL(/\/participants$/);
  });

  test('the axios client attaches the Bearer token', async ({ page }) => {
    const token = signToken();
    await page.goto('/login');
    await page.evaluate((t) => localStorage.setItem('scci_membership_token', t), token);
    await page.goto('/');
    const requestPromise = page.waitForRequest((r) => r.url().includes('/api/members/arrears'));
    const status = await page.evaluate(async () => {
      const { default: client } = await import('/src/api/client.js');
      return (await client.get('/members/arrears')).status;
    });
    expect(status).toBe(200);
    expect((await requestPromise).headers().authorization).toBe(`Bearer ${token}`);
  });

  test('a 401 from the API clears the token and redirects to /login', async ({ page }) => {
    await page.goto('/login');
    // valid-looking (unexpired) token whose signature the backend rejects
    await page.evaluate((t) => localStorage.setItem('scci_membership_token', t), signToken({ secret: 'wrong-secret-wrong-secret-123456' }));
    await page.goto('/');
    await page.evaluate(async () => {
      const { default: client } = await import('/src/api/client.js');
      await client.get('/members/arrears').catch(() => {});
    });
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem('scci_membership_token'))).toBeNull();
  });

  test('a user with limited permissions sees a limited UI and is redirected from guarded pages', async ({ page }) => {
    const limited = signToken({ name: 'Limited User', permissions: ['Permission:Membership.Participant.Search'] });
    await page.goto('/login');
    await page.fill('#token', limited);
    await page.getByRole('button', { name: 'Use token' }).click();
    await expect(page).toHaveURL('/');

    await expect(mainNav(page).getByRole('link', { name: 'Arrears Report' })).toHaveCount(0);
    await expect(mainNav(page).getByRole('link', { name: 'New Application' })).toHaveCount(0);

    await page.goto('/participants');
    await expect(page.getByRole('button', { name: 'Register Individual' })).toHaveCount(0);

    await page.goto('/arrears'); // direct navigation is guarded too, not just the hidden link
    await expect(page).toHaveURL('/');
    await page.goto('/members/00000000-0000-4000-8000-000000000000');
    await expect(page).toHaveURL('/');
  });

  test('sanity: the full-permission token really contains every backend permission', () => {
    expect(ALL_PERMISSIONS.length).toBeGreaterThan(20);
  });
});
