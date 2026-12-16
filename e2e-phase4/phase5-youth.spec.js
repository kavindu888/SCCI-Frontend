import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, randomNic } from './helpers.js';

// Phase 5 item 4: Youth Club rules come from the YouthClub settings. With maxAge 35 a 36-year-old is refused by the
// API, and the wing form and the dashboard say 35.

let token;
let api;
let original;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  original = (await api.get('/settings/YouthClub')).value;
});

test.afterAll(async () => {
  if (original) await api.put('/settings/YouthClub', { value: original, reason: 'Youth e2e: restore' });
});

const dobForAge = (age) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
};

test('P5-4: max age 35 refuses a 36-year-old; form and dashboard say 35', async ({ page }) => {
  await api.put('/settings/YouthClub', { value: { ...original, minAge: 18, maxAge: 35 }, reason: 'Youth e2e' });

  const person = (age) =>
    api.post('/participants/individuals', {
      displayName: `P5 Youth ${age} ${Date.now()}`, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura', gender: 'Male', dateOfBirth: dobForAge(age),
    });
  const old = await person(36);
  const refused = await api
    .post(`/participants/${old.id}/wing-enrollments`, { wingType: 'YouthBusinessClub', enrolledDate: new Date().toISOString().slice(0, 10) })
    .then(() => null, (e) => e.message);
  expect(refused).toContain('-> 400');
  expect(refused).toContain('aged 18 to 35. This person is 36');

  const errors = await openAs(page, token);
  const young = await person(30);
  await page.goto(`/participants/${young.id}`);
  await page.getByRole('tab', { name: 'Wings' }).click();
  await page.getByTestId('wing-chip-YouthBusinessClub').click();
  await expect(page.getByText('Ages 18 to 35.')).toBeVisible();
  await page.getByRole('button', { name: 'Enrol Applicant' }).click();
  await expect(page.getByText('Active Youth Member (18 to 35)')).toBeVisible();

  await page.goto('/');
  await expect(page.getByText(/Ages 18 to 35/).first()).toBeVisible();
  expectNoConsoleErrors(errors);
});
