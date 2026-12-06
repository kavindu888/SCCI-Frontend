import { test, expect } from '@playwright/test';
import { YEAR, apiClient, expectNoConsoleErrors, login, openAs, randomNic, setFee } from './helpers.js';

// Phase 8a: content + console errors only; screenshots only on failure.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

test('P8-0: New Intake "Fees on approval" follows the selected category (3 states)', async ({ page }) => {
  const errors = await openAs(page, token);
  await setFee(api, 'IndividualNormal', 5000, 2500, YEAR);
  const settings = await api.get('/admin/settings/fees');
  const configured = (c) => settings.schedules.some((s) => s.category === c && Number(s.year) === YEAR && s.isActive !== false);
  const p = await api.post('/participants/individuals', { displayName: `P8 Fee ${Date.now()}`, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura' });
  await page.addInitScript(({ p }) => {
    sessionStorage.setItem('scci_intake_wizard', JSON.stringify({
      participant: { id: p.id, displayName: p.displayName, type: p.type, identifier: p.identifier, scciCode: p.scciCode },
      applicationId: null, step: 3, maxReached: 4, mode: 'new',
    }));
  }, { p });
  await page.goto('/intake/new');
  const fees = page.getByTestId('rail-fees');

  // State 1: no category yet.
  await expect(fees).toContainText('Select a membership category to see the fees.');

  // State 2: a configured category shows the entrance and annual fee at once.
  await page.getByRole('combobox', { name: 'Membership category' }).click();
  await page.getByRole('option', { name: 'General Membership' }).click();
  if (configured('IndividualNormal')) {
    await expect(fees.getByTestId('fee-entrance')).toBeVisible();
    await expect(fees.getByTestId('fee-annual')).toBeVisible();
  } else {
    await expect(fees.getByTestId('fee-not-configured')).toBeVisible();
  }

  // State 3: a category without a schedule shows the warning (otherwise it shows its fees: same rule as the API).
  await page.getByRole('combobox', { name: 'Membership category' }).click();
  await page.getByRole('option', { name: 'Women Entrepreneur' }).click();
  await expect(configured('IndividualWomen') ? fees.getByTestId('fee-entrance') : fees.getByTestId('fee-not-configured')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('P8-1: fee matrix lists every category; unset fees show Not configured; Set fee saves like the schedule form', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Category & Club Fee Matrix/ }).click();
  const matrix = page.getByTestId('fee-matrix');
  await expect(matrix.locator('tbody tr')).toHaveCount(9);
  // A far-away random year has no schedule at all: every row says Not configured.
  await matrix.getByLabel('Matrix year').fill(String(2060 + Math.floor(Math.random() * 39)));
  await expect(matrix.getByTestId('fee-not-configured-cell')).toHaveCount(9);
  await expect(matrix.getByTestId('fee-matrix-row-IndividualWomen')).toContainText('Not configured');
  // Set one: same form and save as the fee schedule; the row then shows the amounts.
  await matrix.getByTestId('fee-matrix-row-Corporate').getByRole('button', { name: 'Set fee' }).click();
  await page.getByLabel('Entrance Fee (1-Time) *').fill('4100');
  await page.getByLabel('Subscription Amount *').fill('2100');
  await page.getByRole('button', { name: 'Save Fee Schedule' }).click();
  await expect(matrix.getByTestId('fee-matrix-row-Corporate')).toContainText('4,100');
  await expect(matrix.getByTestId('fee-not-configured-cell')).toHaveCount(8);
  expectNoConsoleErrors(errors);
});

test('P8-3/P8-4: father with 3 businesses, son applies normally; family link + handover show on both profiles; new Filters work', async ({ page }) => {
  const errors = await openAs(page, token);
  const stamp = Date.now().toString().slice(-6);
  const fatherName = `Pfather ${stamp}`;
  const sonName = `Pson ${stamp}`;
  const person = (displayName, gender) =>
    api.post('/participants/individuals', { displayName, nic: randomNic(), mobile: '0771234567', gender, dateOfBirth: '1965-04-04', district: 'Ratnapura' });
  const father = await person(fatherName, 'Male');
  for (const n of ['Spices', 'Tea', 'Timber']) {
    await api.post(`/participants/${father.id}/business-profiles`, {
      businessName: `${fatherName} ${n}`, businessRegistrationNo: `PV ${stamp}${n.length}`, registrationDate: '2015-02-01', isPrimary: n === 'Spices',
      brDocumentUrl: 'data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK', brDocumentName: 'br.pdf',
    });
  }
  // The son applies through the normal flow (a normal new application, own number); the link is added afterwards.
  const son = await person(sonName, 'Male');
  const app = await api.post('/membership-applications', { participantId: son.id, categoryApplied: 'IndividualNormal' });
  expect(app.id).toBeTruthy();

  // Family link from the father's profile: Son, next successor.
  await page.goto(`/participants/${father.id}`);
  await page.getByRole('tab', { name: 'Profile' }).click();
  const card = page.getByTestId('family-card');
  await expect(card.getByTestId('family-empty')).toBeVisible();
  await card.getByRole('button', { name: 'Add link' }).click();
  await card.getByPlaceholder('Search by name, NIC or number').fill(sonName);
  await card.getByTestId('picker-result').filter({ hasText: sonName }).click();
  await card.getByLabel('Relation').selectOption('Son');
  await card.getByLabel('Next successor').check();
  await card.getByRole('button', { name: 'Save link' }).click();
  await expect(card.getByTestId('family-link')).toHaveCount(1);
  await expect(card.getByTestId('family-label')).toHaveText('Son');
  await expect(card.getByTestId('family-link')).toContainText(sonName);
  await expect(card.getByTestId('family-link')).toContainText('Next successor');

  // The son's profile shows the same record with the inverse label, and Open goes back to the father.
  await card.getByRole('link', { name: 'Open' }).click();
  await expect(page).toHaveURL(new RegExp(`/participants/${son.id}$`));
  await page.getByRole('tab', { name: 'Profile' }).click();
  const sonCard = page.getByTestId('family-card');
  await expect(sonCard.getByTestId('family-label')).toHaveText('Father');
  await expect(sonCard.getByTestId('family-link')).toContainText(fatherName);
  await expect(sonCard.getByTestId('family-link')).toContainText(/SCCI-/);
  // No side effect: the son is still a normal applicant without a member number.
  const sonAfter = await api.get(`/participants/${son.id}`);
  expect(sonAfter.isMember).toBeFalsy();

  // Handover of the first business from the father to the son.
  await page.goto(`/participants/${father.id}`);
  await page.getByRole('tab', { name: 'Businesses' }).click();
  await page.getByRole('button', { name: 'Expand' }).first().click();
  await page.getByTestId('record-handover').click();
  const form = page.getByTestId('handover-form');
  await form.getByPlaceholder('Search by name, NIC or number').fill(sonName);
  await form.getByTestId('picker-result').filter({ hasText: sonName }).click();
  await form.getByLabel('Effective date').fill('2026-03-01');
  await form.getByLabel('Handover note').fill('Retired');
  await form.getByRole('button', { name: 'Save handover' }).click();
  await expect(page.getByTestId('handed-over')).toContainText(`Handed over to ${sonName} on`);
  // The father's businesses are untouched: all 3 are still his.
  await expect(page.getByRole('button', { name: /^(Expand|Collapse)$/ })).toHaveCount(3);

  await page.goto(`/participants/${son.id}`);
  await page.getByRole('tab', { name: 'Businesses' }).click();
  await expect(page.getByTestId('taken-over-row')).toContainText(`Taken over from ${fatherName} on`);
  await expect(page.getByTestId('taken-over-row')).toContainText(new RegExp(`${fatherName} (Spices|Tea|Timber)`));

  // Remove the link with the shared dialog (reason optional); it disappears from both profiles.
  await page.getByRole('tab', { name: 'Profile' }).click();
  await page.getByRole('button', { name: `Remove link ${fatherName}` }).click();
  await page.getByTestId('app-dialog-confirm').click();
  await expect(page.getByTestId('family-empty')).toBeVisible();
  expect(await api.get(`/participants/${father.id}/links`)).toEqual([]);

  // New Filters: Category and registration date range on the Applications list.
  const today = new Date().toISOString().slice(0, 10);
  await page.goto('/participants');
  await page.getByPlaceholder(/Search by Name, NIC/).fill(sonName);
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByLabel('Membership category').selectOption('IndividualNormal');
  await page.getByLabel('Registered from').fill(today);
  await page.getByLabel('Registered to').fill(today);
  await page.getByRole('button', { name: /Apply Filters/ }).click();
  await expect(page.getByTestId('category-chip')).toContainText('General Membership');
  await expect(page.getByTestId('date-chip')).toContainText(today);
  const results = page.getByTestId('participant-results-list');
  await expect(results).toContainText(sonName);
  // Another category and an old date range both exclude the son.
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByLabel('Membership category').selectOption('Corporate');
  await page.getByRole('button', { name: /Apply Filters/ }).click();
  await expect(page.getByText(/No (active )?accounts match/)).toBeVisible();
  await page.getByRole('button', { name: 'Remove category filter' }).click();
  await expect(results).toContainText(sonName);
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByLabel('Registered from').fill('2000-01-01');
  await page.getByLabel('Registered to').fill('2000-01-02');
  await page.getByRole('button', { name: /Apply Filters/ }).click();
  await expect(page.getByText(/No (active )?accounts match/)).toBeVisible();
  expectNoConsoleErrors(errors);
});
