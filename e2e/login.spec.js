// The username / password login page (the developer token box is covered in auth.spec.js).
import { expect, test } from '@playwright/test';
import { createTestUser, mainNav, uid } from './helpers.js';

const PASSWORD = 'Correct-Horse-9';
const username = `e2e-${uid().toLowerCase()}`;
const TOKEN_KEY = 'scci_membership_token';

test.beforeAll(() => createTestUser({ username, password: PASSWORD, displayName: 'Login Tester' }));

const submit = (page) => page.getByRole('button', { name: 'Sign in', exact: true });

async function fill(page, user, pass) {
  await page.getByLabel('Username').fill(user);
  await page.locator('#password').fill(pass);
}

test.describe('sign in with a username and password', () => {
  test('correct credentials sign in, show the user, and unlock the app', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Sign in with your username and password.')).toBeVisible();
    await fill(page, username, PASSWORD);
    await submit(page).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByTestId('current-user')).toHaveText('Login Tester');
    for (const link of ['New Intake', 'Search Participant', 'New Application', 'Arrears Report']) {
      await expect(mainNav(page).getByRole('link', { name: link })).toBeVisible(); // Admin holds every permission
    }
    expect(await page.evaluate((k) => localStorage.getItem(k), TOKEN_KEY)).toBeTruthy();
  });

  test('a real API call works with the token that sign-in produced', async ({ page }) => {
    await page.goto('/login');
    await fill(page, username, PASSWORD);
    await submit(page).click();
    await mainNav(page).getByRole('link', { name: 'Arrears Report' }).click();
    await expect(page.getByRole('heading', { name: 'Arrears report' })).toBeVisible();
    await expect(page.getByText('Could not load the arrears report.')).toHaveCount(0);
  });

  test('wrong password and unknown user show the SAME message and stay on the login page', async ({ page }) => {
    await page.goto('/login');
    await fill(page, username, 'not-the-password');
    await submit(page).click();
    await expect(page.getByTestId('login-error')).toHaveText('Invalid username or password');
    const wrongPassword = await page.getByTestId('login-error').innerText();

    await fill(page, 'nobody-by-that-name', 'whatever-123');
    await submit(page).click();
    await expect(page.getByTestId('login-error')).toHaveText('Invalid username or password');
    expect(await page.getByTestId('login-error').innerText()).toBe(wrongPassword);

    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate((k) => localStorage.getItem(k), TOKEN_KEY)).toBeNull();
  });

  test('empty fields are caught before anything is sent', async ({ page }) => {
    let calls = 0;
    page.on('request', (r) => { if (r.url().includes('/auth/login')) calls++; });
    await page.goto('/login');
    await submit(page).click();
    await expect(page.getByText('Username is required')).toBeVisible();
    await expect(page.getByText('Password is required')).toBeVisible();
    expect(calls).toBe(0);
  });

  test('pressing Enter submits, and the username is case-insensitive', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Username').fill(username.toUpperCase());
    await page.locator('#password').fill(PASSWORD);
    await page.locator('#password').press('Enter');
    await expect(page).toHaveURL('/');
  });

  test('sign-in returns you to the page you were trying to reach', async ({ page }) => {
    await page.goto('/participants');
    await expect(page).toHaveURL(/\/login$/);
    await fill(page, username, PASSWORD);
    await submit(page).click();
    await expect(page).toHaveURL(/\/participants$/);
  });

  test('the password is hidden by default and can be revealed', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#password').fill('secret-value');
    await expect(page.locator('#password')).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(page.locator('#password')).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(page.locator('#password')).toHaveAttribute('type', 'password');
  });

  test('a failed attempt does not log anyone out or bounce the page (no redirect loop)', async ({ page }) => {
    await page.goto('/login');
    for (let i = 0; i < 2; i++) {
      await fill(page, username, `wrong-${i}`);
      await submit(page).click();
      await expect(page.getByTestId('login-error')).toBeVisible();
    }
    await expect(page).toHaveURL(/\/login$/);
  });

  test('double-clicking Sign in on a slow network sends exactly one request', async ({ page }) => {
    let posts = 0;
    await page.route('**/auth/login', async (route) => {
      posts++;
      await new Promise((r) => setTimeout(r, 1200));
      await route.continue();
    });
    await page.goto('/login');
    await fill(page, username, PASSWORD);
    await submit(page).dblclick();
    await expect(page).toHaveURL('/', { timeout: 15000 });
    expect(posts).toBe(1);
  });

  test('signing out and back in works', async ({ page }) => {
    await page.goto('/login');
    await fill(page, username, PASSWORD);
    await submit(page).click();
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await fill(page, username, PASSWORD);
    await submit(page).click();
    await expect(page).toHaveURL('/');
  });

  test('a rate-limit or server error is shown, not swallowed', async ({ page }) => {
    await page.route('**/auth/login', (route) =>
      route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ error: { name: 'ApiError', message: 'Too many sign-in attempts, please try again later' } }),
      }));
    await page.goto('/login');
    await fill(page, username, PASSWORD);
    await submit(page).click();
    await expect(page.getByTestId('login-error')).toHaveText('Too many sign-in attempts, please try again later');
  });
});
