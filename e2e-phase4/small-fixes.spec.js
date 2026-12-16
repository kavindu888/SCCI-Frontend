import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, randomNic, screen } from './helpers.js';

// No automatic club enrolment, the optional email, and the two fee switches in the Edit dialog and on the Wings tab.

let token;
let api;
const stamp = () => `${Date.now()}`.slice(-7);

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

test('SF-1: the intake form asks no email and ticks no club', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/intake/new');
  const email = page.getByLabel('Email address');
  await expect(email).toBeVisible();
  await expect(email).not.toHaveAttribute('required', '');
  await expect(page.locator(`label[for="${await email.getAttribute('id')}"]`)).not.toContainText('*');
  // The form's "entrepreneur category" answers name the same groups; they are not club selections and none is pre-ticked.
  for (const box of await page.getByRole('checkbox', { name: /Youth|Women|Differently|Life Members/ }).all()) {
    await expect(box).not.toBeChecked();
  }
  await expect(page.getByRole('checkbox', { name: 'Link Parent' })).not.toBeChecked();
  expectNoConsoleErrors(errors);
});

for (const [wing, gender] of [['YouthBusinessClub', 'Male'], ['WomensWing', 'Female'], ['DifferentlyAbledNetwork', 'Female']]) {
  test(`SF-2: an approved applicant who fits ${wing} has no club until staff add it`, async ({ page }) => {
    const person = (name, extra) => api.post('/participants/individuals', { displayName: `${name} ${stamp()}`, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura', ...extra });
    const parent = await person('Parent', { gender: 'Male', dateOfBirth: '1960-01-01' });
    const child = await person('Fits', { gender, dateOfBirth: `${new Date().getFullYear() - 25}-01-01`, parentParticipantId: parent.id });
    const app = await api.post('/membership-applications', { participantId: child.id, categoryApplied: 'IndividualNormal' });
    await api.post(`/membership-applications/${app.id}/submit`, { overrideReason: 'E2E' });
    await screen(api, app.id);
    for (const stage of ['Committee', 'Board']) {
      await api.post(`/membership-applications/${app.id}/decision`, { stage, decision: 'Approved', meetingNo: 'E2E', overrideReason: 'E2E' });
    }
    const clubs = async () => ((await api.get(`/participants/${child.id}`)).wingEnrollments ?? []).map((w) => w.wingType);
    expect(await clubs()).toEqual([]);

    const errors = await openAs(page, token);
    await page.goto(`/participants/${child.id}?tab=wings`);
    await expect(page.getByTestId(`wing-chip-${wing}`)).not.toContainText('Enrolled');
    await api.post(`/participants/${child.id}/wing-enrollments`, { wingType: wing, enrolledDate: new Date().toISOString().slice(0, 10) });
    await page.reload();
    await expect(page.getByTestId(`wing-chip-${wing}`)).toContainText('Enrolled');
    expect(await clubs()).toEqual([wing]);
    await page.goto(`/participants/${child.id}?tab=profile`);
    await expect(page.locator('body')).toContainText('Not provided');
    expectNoConsoleErrors(errors);
  });
}

test('SF-3: one switch off shows "Fee not charged" for that fee only', async ({ page }) => {
  const errors = await openAs(page, token);
  await api.put('/fees/WomensWing', { entranceActive: false, yearlyActive: true });
  try {
    await page.goto('/?tab=wings');
    const card = page.getByTestId('club-dues-WomensWing');
    await expect(card).toContainText('Entrance fee: Fee not charged');
    await expect(card).not.toContainText('Yearly subscription: Fee not charged');
  } finally {
    await api.put('/fees/WomensWing', { entranceActive: true, yearlyActive: true });
  }
  expectNoConsoleErrors(errors);
});
