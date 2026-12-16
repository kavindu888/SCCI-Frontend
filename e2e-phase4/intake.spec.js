import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs } from './helpers.js';

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const stepper = (page) => page.getByRole('list', { name: 'Intake progress' });

test('P4-5: New Intake keeps 5 steps; fields save, survive a reload, and a cleared field is stored empty', async ({ page }) => {
  const stamp = Date.now().toString().slice(-6);
  const name = `Intake Reload ${stamp}`;
  const errors = await openAs(page, token);
  await page.goto('/intake/new');

  await expect(stepper(page).getByRole('listitem')).toHaveCount(5);
  for (const t of ['Participant', 'Business', 'Representatives & Wings', 'Application', 'Submit']) {
    await expect(stepper(page)).toContainText(t);
  }
  // The three quick-registration choices.
  for (const t of ['Register General Member', 'Register Corporate / Corporation', 'Register Association']) {
    await expect(page.getByRole('tab', { name: t })).toBeVisible();
  }

  await page.getByRole('tab', { name: 'Register Corporate / Corporation' }).click();
  await page.getByLabel('Display Name / Trading Name').fill(name);
  await page.getByLabel('Business Registration Number').fill(`PV ${stamp}`);
  await page.getByLabel('Registered Corporate / Legal Name').fill(`${name} (Private) Limited`);
  await page.getByRole('combobox', { name: 'Legal Status' }).click();
  await page.getByRole('option', { name: 'Private Limited' }).click();
  await page.getByLabel('Official Mobile / Contact').fill('0771234567');
  await page.getByLabel('WhatsApp / Viber').fill('0712223344');
  await page.getByLabel('Official Email').fill(`intake${stamp}@example.lk`);
  await page.getByRole('combobox', { name: 'District' }).click();
  await page.getByRole('option', { name: 'Ratnapura' }).click();
  // P4c-2: ONE main contact is required.
  await page.getByLabel('Contact name').fill('Intake Contact');
  await page.getByLabel('Contact mobile').fill('0771234568');
  await page.getByRole('button', { name: 'Register Corporate / Corporation' }).click();

  await expect(page.getByTestId('intake-applicant')).toContainText(name);
  await expect(page.getByText('Step 2 of 5')).toBeVisible();

  // A refresh keeps the intake where it was.
  await page.reload();
  await expect(page.getByTestId('intake-applicant')).toContainText(name);
  await expect(page.getByText('Step 2 of 5')).toBeVisible();

  // Step 3: wings are chips.
  await page.getByRole('button', { name: /Skip this step|Continue to Representatives/ }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  const womens = page.getByTestId('wing-chip-WomensWing');
  await expect(womens).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('wing-chip-YouthBusinessClub').click();
  await expect(page.getByTestId('wing-chip-YouthBusinessClub')).toHaveAttribute('aria-pressed', 'true');
  await expect(womens).toHaveAttribute('aria-pressed', 'false');

  // Step 1 reloads the saved values; clearing WhatsApp and saving stores it empty and keeps the rest.
  await stepper(page).getByRole('button', { name: /Participant/ }).click();
  await page.getByRole('button', { name: 'Edit Participant Details' }).click();
  const whatsapp = page.locator('input[name="whatsappOrViber"]');
  await expect(whatsapp).toHaveValue('0712223344');
  await expect(page.getByRole('combobox', { name: 'District' })).toContainText('Ratnapura');
  await whatsapp.fill('');
  await page.getByRole('button', { name: /Save & Update Details/ }).click();
  await expect(page.getByText('Participant details updated successfully!')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Edit Participant Details' }).click();
  await expect(page.locator('input[name="whatsappOrViber"]')).toHaveValue('');
  await expect(page.getByRole('combobox', { name: 'District' })).toContainText('Ratnapura');

  const list = await api.get(`/participants?search=${encodeURIComponent(name)}&page=1&pageSize=5`);
  const saved = await api.get(`/participants/${list.items[0].id}`);
  expect(saved.whatsappOrViber ?? null).toBeNull();
  expect(saved.district).toBe('Ratnapura');
  expect(saved.email).toBe(`intake${stamp}@example.lk`);
  expectNoConsoleErrors(errors);
});
