import { test, expect } from '@playwright/test';
import { apiClient, login, openAs, randomNic, setDate, expectNoConsoleErrors } from './helpers.js';

// Release 1.1: membership transfer, from the member's page to the new holder.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const NOMINEE = { nomineeName: 'Kin Perera', nomineeRelationship: 'Brother', nomineeContact: '0771112223' };
const person = (name, existingMember = false) =>
  api.post('/participants/individuals', { existingMember, displayName: name, nic: randomNic(), mobile: '0771234567', ...NOMINEE });

test('an admin transfers a membership: the number and business move, and both pages show the history', async ({ page }) => {
  const tag = Date.now().toString().slice(-7);
  const holder = await person(`Holder ${tag}`, true);
  const { membershipNo } = await api.post(`/participants/${holder.id}/existing-member`, { memberSince: '2015-06-06', category: 'IndividualNormal', validUntil: '2030-12-31', ...NOMINEE });
  await api.post(`/participants/${holder.id}/business-profiles`, { businessName: `Stores ${tag}`, businessRegistrationNo: `PV ${tag}`, isPrimary: true });
  await person(`Brother ${tag}`);

  const errors = await openAs(page, token);
  await page.goto(`/participants/${holder.id}`);
  await page.getByTestId('transfer-membership').click();
  await page.getByTestId('transfer-picker').getByRole('textbox').fill(`Brother ${tag}`);
  await page.getByTestId('picker-result').first().click();
  await expect(page.getByTestId('transfer-to')).toContainText(`Brother ${tag}`);
  await setDate(page.getByLabel('Board meeting date'), '01/12/2026');
  await page.getByLabel('Board meeting number').fill('BM-77');
  await page.getByLabel('Reason').fill('The holder has died');
  await page.getByLabel(`Stores ${tag}`).check();
  await page.getByRole('button', { name: 'Transfer membership' }).click();
  await page.getByRole('button', { name: 'Transfer', exact: true }).click();

  await expect(page.getByTestId('tag-transferred')).toBeVisible();
  await expect(page.getByTestId('header-number')).toContainText(membershipNo);
  const history = page.getByTestId('transfer-history');
  for (const text of ['received from', `Holder ${tag}`, 'BM-77', 'The holder has died', `Stores ${tag}`]) await expect(history).toContainText(text);

  await history.getByRole('link', { name: `Holder ${tag}` }).click();
  await expect(page.getByTestId('tag-transfer-history')).toBeVisible();
  await expect(page.getByTestId('transfer-history')).toContainText('transferred to');
  await expect(page.getByTestId('transfer-membership')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
