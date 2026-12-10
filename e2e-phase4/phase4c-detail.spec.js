import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, randomNic, setDate } from './helpers';

// Phase 4c item 6: the participant detail page agrees with itself, and the Wings tab applies the wing rules.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const stamp = () => Date.now().toString().slice(-6);
const individual = (gender) =>
  api.post('/participants/individuals', {
    displayName: `P4c Wing ${gender} ${stamp()}`, nic: randomNic(), mobile: '0771234567', district: 'Kegalle', gender,
  });

test('P4c-6: header state and membership state agree, also after deactivation', async ({ page }) => {
  const errors = await openAs(page, token);
  const p = await individual('Female');
  await page.goto(`/participants/${p.id}`);

  const header = page.getByTestId('account-state');
  await expect(header).toHaveText('Active · not a member');
  await page.getByRole('tab', { name: 'Membership' }).click();
  await expect(page.getByTestId('membership-state').first()).toHaveText('Active · not a member');

  await api.patch(`/participants/${p.id}/status`, { isActive: false });
  await page.reload();
  await expect(header).toHaveText('Deactivated');
  await page.getByRole('tab', { name: 'Membership' }).click();
  await expect(page.getByTestId('membership-state').first()).toHaveText('Deactivated');
  await expect(page.getByText('Active member', { exact: true })).toHaveCount(0);

  expectNoConsoleErrors(errors);
});

test("P4c-6: the Wings tab blocks the Women Entrepreneurs' Wing for a male member and an exit date before the enrolled date", async ({ page }) => {
  const errors = await openAs(page, token);
  const male = await individual('Male');
  await page.goto(`/participants/${male.id}`);
  await page.getByRole('tab', { name: 'Wings' }).click();

  await page.getByTestId('wing-chip-WomensWing').click();
  await page.getByRole('button', { name: 'Enrol Applicant' }).click();
  await expect(page.getByTestId('womens-wing-blocked')).toHaveText(
    "The Women Entrepreneurs' Wing is for female members only. Set the gender of this person to Female in their details, or choose another wing.",
  );
  await expect(page.getByRole('button', { name: 'Enrol in Wing' })).toBeDisabled();

  // Youth Club alumni: exit date before the enrolled date is refused.
  await page.getByTestId('wing-chip-YouthBusinessClub').click();
  await page.getByRole('button', { name: 'Enrol Applicant' }).click();
  await setDate(page.getByLabel('Enrolment Date'), '2020-05-01');
  await page.getByRole('button', { name: /Historical \/ Alumni Member/ }).click();
  await setDate(page.getByLabel('Graduation / Exit Date'), '2019-12-31');
  await expect(page.getByRole('alert').filter({ hasText: 'The exit date cannot be before the enrolled date.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enrol in Wing' })).toBeDisabled();
  await setDate(page.getByLabel('Graduation / Exit Date'), '2024-05-01');
  await expect(page.getByRole('button', { name: 'Enrol in Wing' })).toBeEnabled();

  // A female member can enrol in the Women Entrepreneurs' Wing.
  const female = await individual('Female');
  await page.goto(`/participants/${female.id}`);
  await page.getByRole('tab', { name: 'Wings' }).click();
  await page.getByTestId('wing-chip-WomensWing').click();
  await page.getByRole('button', { name: 'Enrol Applicant' }).click();
  await expect(page.getByTestId('womens-wing-blocked')).toHaveCount(0);
  await page.getByRole('button', { name: 'Enrol in Wing' }).click();
  await expect(page.getByRole('button', { name: 'Edit Wing Details' })).toBeVisible();

  expectNoConsoleErrors(errors);
});
