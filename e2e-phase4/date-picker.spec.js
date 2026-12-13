import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, login, openAs, setDate } from './helpers';

// The shared DatePicker: type, paste, pick, dropdowns, min/max, keyboard, clear, dialogs, dark and light.
// It must not depend on the browser language.
test.use({ locale: 'en-US', timezoneId: 'America/Los_Angeles' });

let token;
test.beforeAll(async ({ playwright }) => {
  token = await login(await playwright.request.newContext());
});

const popup = (page) => page.getByTestId('date-popup');

async function openFilters(page) {
  await page.goto('/participants');
  await page.getByRole('button', { name: /^Filters/ }).click();
  return page.getByLabel('Registered from');
}

test('type with automatic slashes, paste, pick, dropdowns, Today and Clear', async ({ page }) => {
  const errors = await openAs(page, token);
  const field = await openFilters(page);
  await expect(field).toHaveAttribute('placeholder', 'DD/MM/YYYY');

  await field.click();
  await expect(popup(page)).toBeVisible();
  await field.pressSequentially('05032024');
  await expect(field).toHaveValue('05/03/2024');
  await expect(popup(page).getByRole('grid')).toHaveAttribute('aria-label', 'March 2024');

  // A pasted ISO date is shown as day/month/year.
  await field.fill('2023-11-09');
  await expect(field).toHaveValue('09/11/2023');

  // Month and year dropdowns, then a day. Weeks start on Monday.
  await popup(page).getByLabel('Year').selectOption('1950');
  await popup(page).getByLabel('Month', { exact: true }).selectOption({ label: 'February' });
  await expect(popup(page).getByRole('columnheader').first()).toHaveAttribute('aria-label', 'Monday');
  await popup(page).getByRole('gridcell', { name: 'Tuesday 14 February 1950' }).click();
  await expect(field).toHaveValue('14/02/1950');
  await expect(popup(page)).toHaveCount(0);

  await field.click();
  await popup(page).getByRole('button', { name: 'Next month' }).click();
  await expect(popup(page).getByRole('grid')).toHaveAttribute('aria-label', 'March 1950');
  await popup(page).getByRole('button', { name: 'Clear' }).click();
  await expect(field).toHaveValue('');
  await field.click();
  await popup(page).getByRole('button', { name: 'Today' }).click();
  const today = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
  await expect(field).toHaveValue(today);
  expectNoConsoleErrors(errors);
});

test('keyboard, invalid text and the applied filter', async ({ page }) => {
  const errors = await openAs(page, token);
  const field = await openFilters(page);
  await setDate(field, '15/05/2024');
  await field.focus();
  await field.press('ArrowDown');
  const day = (name) => popup(page).getByRole('gridcell', { name });
  await expect(day('Wednesday 15 May 2024')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(day('Thursday 23 May 2024')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(day('Monday 20 May 2024')).toBeFocused();
  await page.keyboard.press('End');
  await expect(day('Sunday 26 May 2024')).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect(day('Wednesday 26 June 2024')).toBeFocused();
  await page.keyboard.press('Shift+PageUp');
  await expect(day('Monday 26 June 2023')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('26/06/2023');
  await expect(field).toBeFocused();
  await field.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(popup(page)).toHaveCount(0);
  await expect(field).toBeFocused();

  await setDate(field, '31/02/2024');
  await expect(page.getByRole('alert').filter({ hasText: 'Enter a date as DD/MM/YYYY.' })).toBeVisible();

  await setDate(field, '01/01/2000');
  await setDate(page, 'Registered to', '02/01/2000');
  await page.getByRole('button', { name: /Apply Filters/ }).click();
  await expect(page.getByTestId('date-chip')).toContainText('01/01/2000 to 02/01/2000');
  expectNoConsoleErrors(errors);
});

test('min and max disable days, and the calendar works inside a dialog in dark and light', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/intake/new');
  const dob = page.getByLabel(/^Date of birth/);
  await setDate(dob, '01/01/2090');
  await expect(page.getByRole('alert').filter({ hasText: 'Date must be on or before' })).toBeVisible();
  await setDate(dob, '01/01/1900');
  await expect(page.getByRole('alert').filter({ hasText: 'Date must be on or after 01/01/1920.' })).toBeVisible();
  await dob.fill('');
  await page.keyboard.press('Escape');
  await dob.click();
  await expect(popup(page).getByRole('button', { name: 'Next month' })).toBeDisabled();
  await page.keyboard.press('Escape');

  await page.goto('/');
  await page.getByTestId('audit-report-button').click();
  const dialog = page.getByTestId('report-dialog');
  const start = dialog.getByTestId('report-start');
  await expect(start).toBeVisible(); // opening the dialog does not open the calendar over its options
  await expect(popup(page)).toHaveCount(0);
  for (const theme of ['dark', 'light']) {
    await page.evaluate((t) => {
      document.documentElement.classList.remove('dark', 'light');
      document.documentElement.classList.add(t);
    }, theme);
    await start.click();
    await expect(popup(page)).toBeInViewport();
    await popup(page).getByLabel('Year').selectOption('2025');
    await popup(page).getByRole('gridcell', { name: /^\w+ 10 / }).first().click();
    await expect(start).toHaveValue(/^10\/\d{2}\/2025$/);
    await expect(dialog).toBeVisible();
  }
  await start.click();
  await page.keyboard.press('Escape');
  await expect(popup(page)).toHaveCount(0);
  await expect(dialog).toBeVisible();
  expectNoConsoleErrors(errors);
});
