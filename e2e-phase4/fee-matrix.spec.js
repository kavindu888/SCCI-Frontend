import { test, expect } from '@playwright/test';
import { YEAR, apiClient, expectNoConsoleErrors, login, openAs } from './helpers.js';

// Fee matrix: after Save, the screen shows what was saved (amounts, tenure, status) at once, in the matrix of the chosen
// year and in the "other years" tables, and it matches the API.

let token;
let api;

const CORPORATE = 'Corporate Enterprise';
const GENERAL = 'Individual (General Membership)';

const row = (category, year, entranceFee, annualFee) => ({
  category, year, entranceFee, annualFee, isActive: true, billingTenure: 'Annual', feeGroup: 'Category',
});

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

// Every test starts from the same rows, so the order of the tests does not matter.
test.beforeEach(async () => {
  const schedules = [2022, 2023, 2025, YEAR, YEAR + 1].flatMap((year) =>
    ['Corporate', 'IndividualNormal'].map((category) => row(category, year, 5000, 2500)));
  await api.put('/admin/settings/fees', { schedules });
});

const saved = async (category, year) =>
  (await api.get('/admin/settings/fees')).schedules.find((s) => s.category === category && s.year === year);

async function openFees(page) {
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Category & Club Fee Matrix/ }).click();
  await expect(page.getByTestId('fee-matrix')).toBeVisible();
  return errors;
}

const matrixRow = (page, category) => page.getByTestId(`fee-matrix-row-${category}`);
const otherRow = (page, name, year) =>
  page.getByRole('row').filter({ hasText: name }).filter({ has: page.getByRole('cell', { name: String(year), exact: true }) });
const dialog = (page) => page.locator('form').filter({ has: page.getByLabel('Effective from (optional)') });
const tenure = (page) => dialog(page).locator('select').nth(1);
const save = (page) => page.getByRole('button', { name: 'Save Fee Schedule' }).click();
const success = (page) => page.getByRole('status').filter({ hasText: /fee schedule (updated|added)/i });

async function fillFees(page, entrance, annual) {
  await page.getByLabel('Entrance Fee (1-Time) *').fill(entrance);
  await page.getByLabel('Subscription Amount *').fill(annual);
}

test('FEE-1: editing a row of another year updates the table at once', async ({ page }) => {
  const errors = await openFees(page);
  await otherRow(page, CORPORATE, 2022).getByRole('button', { name: /Edit/ }).click();
  await fillFees(page, '5100', '2600');
  await save(page);

  await expect(success(page)).toBeVisible();
  await expect(otherRow(page, CORPORATE, 2022)).toContainText('5,100.00');
  await expect(otherRow(page, CORPORATE, 2022)).toContainText('2,600.00');
  expect(await saved('Corporate', 2022)).toMatchObject({ entranceFee: 5100, annualFee: 2600 });
  // The same category in another year is untouched.
  await expect(otherRow(page, CORPORATE, 2023)).toContainText('5,000.00');
  expectNoConsoleErrors(errors);
});

test('FEE-2: editing a row of the matrix year updates the matrix at once', async ({ page }) => {
  const errors = await openFees(page);
  await matrixRow(page, 'Corporate').getByRole('button', { name: /Edit/ }).click();
  await fillFees(page, '11100', '4100');
  await save(page);

  await expect(success(page)).toBeVisible();
  await expect(matrixRow(page, 'Corporate')).toContainText('11,100.00');
  await expect(matrixRow(page, 'Corporate')).toContainText('4,100.00');
  expect(await saved('Corporate', YEAR)).toMatchObject({ entranceFee: 11100, annualFee: 4100 });
  expectNoConsoleErrors(errors);
});

test('FEE-3: a changed tenure shows in the matrix and in the other years table', async ({ page }) => {
  const errors = await openFees(page);
  await expect(matrixRow(page, 'IndividualNormal')).toContainText('/ Annual');
  await matrixRow(page, 'IndividualNormal').getByRole('button', { name: /Edit/ }).click();
  await tenure(page).selectOption('Monthly');
  await save(page);
  await expect(matrixRow(page, 'IndividualNormal')).toContainText('/ Monthly');
  expect(await saved('IndividualNormal', YEAR)).toMatchObject({ billingTenure: 'Monthly' });

  await otherRow(page, GENERAL, 2023).getByRole('button', { name: /Edit/ }).click();
  await tenure(page).selectOption('Monthly');
  await save(page);
  await expect(otherRow(page, GENERAL, 2023)).toContainText('/ Monthly');
  await expect(otherRow(page, GENERAL, 2022)).toContainText('/ Annual');
  expectNoConsoleErrors(errors);
});

test('FEE-4: any amount can be saved, not only multiples of 100', async ({ page }) => {
  const errors = await openFees(page);
  await otherRow(page, CORPORATE, 2025).getByRole('button', { name: /Edit/ }).click();
  await fillFees(page, '2950', '1250.50');
  await save(page);

  await expect(success(page)).toBeVisible();
  await expect(otherRow(page, CORPORATE, 2025)).toContainText('2,950.00');
  await expect(otherRow(page, CORPORATE, 2025)).toContainText('1,250.50');
  expect(await saved('Corporate', 2025)).toMatchObject({ entranceFee: 2950, annualFee: 1250.5 });
  expectNoConsoleErrors(errors);
});

test('FEE-5: a new row appears at once; the table is sorted by year (newest first), then category', async ({ page }) => {
  const errors = await openFees(page);
  const year = 2040 + Math.floor(Math.random() * 40);
  await page.getByRole('button', { name: 'Add Fee Schedule' }).click();
  await dialog(page).locator('select').first().selectOption('Corporate');
  await dialog(page).locator('input[type="number"]').first().fill(String(year));
  await fillFees(page, '7300', '3300');
  await save(page);

  await expect(success(page)).toBeVisible();
  await expect(otherRow(page, CORPORATE, year)).toContainText('7,300.00');
  const cells = await page.getByTestId('fee-table-Category').locator('tbody tr').evaluateAll((rows) =>
    rows.map((r) => ({ name: r.cells[0].textContent.trim(), year: Number(r.cells[1].textContent) })));
  const sorted = [...cells].sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));
  expect(cells).toEqual(sorted);
  await api.del(`/admin/settings/fees/schedule/Corporate/${year}`);
  expectNoConsoleErrors(errors);
});

test('FEE-6: deactivating shows Inactive at once, in both places', async ({ page }) => {
  const errors = await openFees(page);
  await otherRow(page, CORPORATE, 2023).getByRole('button', { name: 'Active', exact: true }).click();
  await expect(otherRow(page, CORPORATE, 2023).getByRole('button', { name: 'Inactive' })).toBeVisible();
  expect(await saved('Corporate', 2023)).toMatchObject({ isActive: false });

  await expect(matrixRow(page, 'Corporate')).toContainText('Active');
  await matrixRow(page, 'Corporate').getByRole('button', { name: /Edit/ }).click();
  await page.getByLabel('Mark Schedule as Active immediately').uncheck();
  await save(page);
  await expect(matrixRow(page, 'Corporate')).toContainText('Inactive');
  expect(await saved('Corporate', YEAR)).toMatchObject({ isActive: false });
  expectNoConsoleErrors(errors);
});

test('FEE-7: editing keeps the category and year, so it cannot create a second row by mistake', async ({ page }) => {
  const errors = await openFees(page);
  await otherRow(page, CORPORATE, 2022).getByRole('button', { name: /Edit/ }).click();
  await expect(dialog(page).locator('select').first()).toBeDisabled();
  await expect(dialog(page).locator('input[type="number"]').first()).toBeDisabled();
  expectNoConsoleErrors(errors);
});

test('FEE-8: the matrix shows the Effective from date that was saved', async ({ page }) => {
  const errors = await openFees(page);
  await matrixRow(page, 'Corporate').getByRole('button', { name: /Edit/ }).click();
  await page.getByLabel('Effective from (optional)').fill(`${YEAR}-04-01`);
  await save(page);
  await expect(matrixRow(page, 'Corporate')).toContainText(`from 01/04/${YEAR}`);
  expectNoConsoleErrors(errors);
});

test('FEE-9: a refused save shows the real message in red and keeps the form open', async ({ page }) => {
  await openFees(page);
  await otherRow(page, CORPORATE, 2022).getByRole('button', { name: /Edit/ }).click();
  await page.getByLabel('Effective from (optional)').fill('2030-01-01');
  await save(page);
  await expect(page.getByTestId('fee-error')).toContainText('must take effect within 2022');
  await expect(page.getByTestId('fee-error')).toHaveClass(/text-red/);
  await expect(page.getByRole('button', { name: 'Save Fee Schedule' })).toBeVisible();
  await expect(otherRow(page, CORPORATE, 2022)).toContainText('5,000.00');
});
