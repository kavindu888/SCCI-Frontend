import { test, expect } from '@playwright/test';
import { PDF, apiClient, expectNoConsoleErrors, login, openAs, randomNic, setDate } from './helpers';

// Phase 4c items 2 and 3: New Intake step 1 by participant type, the client form fields, and what is stored.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const stamp = () => Date.now().toString().slice(-6);

async function find(name) {
  const list = await api.get(`/participants?search=${encodeURIComponent(name)}&page=1&pageSize=5`);
  const hit = (list.items ?? list).find((p) => p.displayName.toLowerCase().includes(name.toLowerCase())); // names are stored title-cased
  expect(hit, `participant ${name}`).toBeTruthy();
  return api.get(`/participants/${hit.id}`);
}

async function pick(page, combobox, option) {
  await page.getByRole('combobox', { name: combobox }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('P4c-2/3: Individual: own details only, all 25 districts, age from DOB, categories; business employees and exact turnover', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `P4c Individual ${stamp()}`;
  await page.goto('/intake/new');

  // Organisation-only parts are not shown.
  await expect(page.getByTestId('main-contact')).toHaveCount(0);
  await expect(page.getByTestId('directors-table')).toHaveCount(0);

  await page.getByRole('combobox', { name: 'District' }).click();
  await expect(page.getByRole('listbox', { name: 'District' }).getByRole('option')).toHaveCount(25); // P9b: was Ratnapura and Kegalle only
  await page.getByRole('option', { name: 'Kegalle' }).click();

  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Name with initials').fill('P. Individual');
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await pick(page, 'Gender', 'Female');
  await setDate(page.getByLabel(/^Date of birth/), '2000-01-15');
  const expectedAge = new Date().getFullYear() - 2000 - (new Date() < new Date(new Date().getFullYear(), 0, 15) ? 1 : 0);
  await expect(page.getByTestId('individual-age')).toContainText(`${expectedAge} years`);
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`p4ci${stamp()}@example.lk`);
  await page.getByLabel('Website').fill('https://individual.lk');
  await page.getByLabel('Social media').fill('facebook.com/individual');
  const categories = page.getByTestId('entrepreneur-categories');
  await categories.getByLabel('Young Entrepreneur').check();
  await categories.getByLabel('Women Entrepreneur').check();
  await page.getByLabel('Access to finance').first().check();
  await page.getByLabel('Communication method').click(); await page.getByRole('option', { name: 'WhatsApp', exact: true }).click();
  await page.getByRole('button', { name: 'Register General Member' }).last().click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();

  // Step 2: the business with registration type, products, employees and the exact turnover.
  await page.getByLabel('Business name / Enterprise legal name').fill(`${name} Gems`);
  await page.getByLabel('Business Registration (BR) Number').fill(`PV ${stamp()}`);
  await pick(page, 'Sector / Line of business', 'Mining & Gemmology');
  await pick(page, 'Registration type', 'Sole proprietorship');
  await page.getByLabel('Main products / services').fill('Blue Sapphires');
  await page.getByLabel('Annual turnover (exact amount, LKR)').fill('12500000.50');
  for (const [label, n] of [['Permanent male', '3'], ['Permanent female', '2'], ['Temporary male', '1'], ['Temporary female', '1']]) {
    await page.getByLabel(`Employees: ${label}`).fill(n);
  }
  await expect(page.getByTestId('employee-total')).toHaveText('Total employees: 7');
  await page.getByLabel('BR certificate file').setInputFiles({ name: 'br.pdf', mimeType: 'application/pdf', buffer: PDF });
  await page.getByRole('button', { name: 'Add Business Profile' }).click();
  await expect(page.getByText('Business profile saved successfully!')).toBeVisible();

  const p = await find(name);
  expect(p.type).toBe('Individual');
  expect(p.district).toBe('Kegalle');
  expect(p.organisationProfile).toBeNull();
  expect(p.individualProfile.nameWithInitials).toBe('P. Individual');
  expect(p.website).toBe('https://individual.lk');
  expect(p.profileDetails.entrepreneurCategories).toEqual(['YoungEntrepreneur', 'WomenEntrepreneur']);
  expect(p.profileDetails.communicationMethod).toBe('WhatsApp');
  const b = p.businessProfiles[0];
  expect(b).toMatchObject({ registrationType: 'Sole', mainProducts: 'Blue Sapphires', sector: 'Mining & Gemmology', employeeCount: 7, annualTurnover: 12500000.5 });

  // The detail page shows the stored answers.
  await page.goto(`/participants/${p.id}`);
  await page.getByRole('tab', { name: 'Profile' }).click();
  await expect(page.getByText('Young Entrepreneur, Women Entrepreneur')).toBeVisible();
  await expect(page.getByText('P. Individual')).toBeVisible();

  expectNoConsoleErrors(errors);
});

test('P4c-2/3: Corporate: organisation details, ONE main contact, directors table, markets and export countries', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `P4c Corporate ${stamp()}`;
  await page.goto('/intake/new');
  await page.getByRole('tab', { name: 'Register Corporate / Corporation' }).click();

  await page.getByLabel('Display Name / Trading Name').fill(name);
  await page.getByLabel('Business Registration Number').fill(`PV ${stamp()}`);
  await page.getByLabel('Registered Corporate / Legal Name').fill(`${name} (Pvt) Ltd`);
  await pick(page, 'Organisation type', 'State-Owned Enterprise (SOE)');
  await pick(page, 'Corporate membership form', 'Institutional');
  await page.getByLabel('Official Mobile / Contact').fill('0451234567');
  await page.getByLabel('Telephone').fill('0452233445');
  await page.getByLabel('Official Email').fill(`p4cc${stamp()}@example.lk`);
  await pick(page, 'District', 'Colombo'); // P9b: 'Other' is no longer offered

  // Directors / owners: more than 100 % is refused.
  const table = page.getByTestId('directors-table');
  await table.getByRole('button', { name: 'Add director / owner' }).click();
  await table.getByRole('button', { name: 'Add director / owner' }).click();
  await table.getByLabel('Name 1').fill('Sunil Silva');
  await table.getByLabel('NIC 1').fill('601234567V');
  await table.getByLabel('Position 1').fill('Chairman');
  await table.getByLabel('Ownership % 1').fill('60');
  await table.getByLabel('Name 2').fill('Rani Silva');
  await table.getByLabel('Position 2').fill('Director');
  await table.getByLabel('Ownership % 2').fill('50');
  await expect(page.getByTestId('ownership-total')).toHaveText('Total ownership: 110%');

  // The main contact is required.
  await page.getByRole('button', { name: 'Register Corporate / Corporation' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Enter the main contact: a name and a mobile number.' })).toBeVisible();
  const contact = page.getByTestId('main-contact');
  await contact.getByLabel('Contact name').fill('Nimal Perera');
  await contact.getByLabel('Contact designation').fill('Manager');
  await contact.getByLabel('Contact mobile').fill('0771112223');
  await contact.getByLabel('Contact email').fill('nimal@example.lk');
  await contact.getByLabel('Preferred communication').click(); await page.getByRole('option', { name: 'Email', exact: true }).click();
  await page.getByRole('button', { name: 'Register Corporate / Corporation' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'cannot be more than 100 %' })).toBeVisible();
  await table.getByLabel('Ownership % 2').fill('30');
  await expect(page.getByTestId('ownership-total')).toHaveText('Total ownership: 90%');

  // Markets: export countries only once Export is ticked.
  await expect(page.getByLabel('Export countries')).toHaveCount(0);
  await page.getByTestId('major-markets').getByLabel('Local').check();
  await page.getByTestId('major-markets').getByLabel('Export').check();
  await page.getByLabel('Export countries').fill('Japan, UAE');
  await page.getByLabel('Expected benefits from the Chamber').fill('Trade fairs');
  await page.getByRole('button', { name: 'Register Corporate / Corporation' }).click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();

  const p = await find(name);
  expect(p.type).toBe('Organisation');
  expect(p.district).toBe('Colombo');
  expect(p.individualProfile).toBeNull();
  expect(p.organisationProfile).toMatchObject({ organisationType: 'StateOwnedEnterprise', corporateForm: 'Institutional' });
  expect(p.telephone).toBe('0452233445');
  expect(p.profileDetails).toMatchObject({ majorMarkets: ['Local', 'Export'], exportCountries: 'Japan, UAE', expectedBenefits: 'Trade fairs' });
  const main = p.representatives.filter((r) => r.role === 'MainContact');
  expect(main).toHaveLength(1);
  expect(main[0]).toMatchObject({ name: 'Nimal Perera', contactNo: '0771112223', preferredCommunication: 'Email' });
  const directors = p.representatives.filter((r) => r.role === 'Director');
  expect(directors.map((d) => [d.name, d.ownershipPercentage])).toEqual(expect.arrayContaining([['Sunil Silva', 60], ['Rani Silva', 30]]));

  expectNoConsoleErrors(errors);
});

test('P4c-2/3: Association: organisation details and ONE main contact; no corporate form or markets', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `P4c Association ${stamp()}`;
  await page.goto('/intake/new');
  await page.getByRole('tab', { name: 'Register Association' }).click();

  await expect(page.getByRole('combobox', { name: 'Corporate membership form' })).toHaveCount(0);
  await expect(page.getByTestId('major-markets')).toHaveCount(0);
  await expect(page.getByText('Office bearers / directors')).toBeVisible();

  await page.getByLabel('Association Display Name / Trading Name').fill(name);
  await page.getByLabel('Association Registration Number').fill(`AS ${stamp()}`);
  await page.getByLabel('Registered Association / Legal Name').fill(`${name} Society`);
  await page.getByLabel('Association Type / Category (BR-019)').fill('Trade Guild');
  await pick(page, 'Organisation type', 'Trade Association');
  await page.getByLabel('Official Mobile / Contact').fill('0451234567');
  await page.getByLabel('Official Email').fill(`p4ca${stamp()}@example.lk`);
  const contact = page.getByTestId('main-contact');
  await contact.getByLabel('Contact name').fill('Secretary Perera');
  await contact.getByLabel('Contact mobile').fill('0779998887');
  await page.getByRole('button', { name: 'Register Association' }).last().click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();

  const p = await find(name);
  expect(p.type).toBe('Association');
  expect(p.organisationProfile).toMatchObject({ organisationType: 'TradeAssociation', corporateForm: null });
  expect(p.representatives.filter((r) => r.role === 'MainContact')).toHaveLength(1);

  expectNoConsoleErrors(errors);
});

test('P4c-3: Youth Club and Differently-abled wing fields are saved', async ({ page }) => {
  const errors = await openAs(page, token);
  const p = await api.post('/participants/individuals', {
    displayName: `P4c Youth ${stamp()}`, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura', gender: 'Male',
    dateOfBirth: `${new Date().getFullYear() - 27}-01-01`,
  });
  await page.goto(`/participants/${p.id}`);
  await page.getByRole('tab', { name: 'Wings' }).click();

  await page.getByTestId('wing-chip-YouthBusinessClub').click();
  await page.getByRole('button', { name: 'Enrol Applicant' }).click();
  await expect(page.getByTestId('youth-age-category')).toHaveValue('25-30'); // from the date of birth
  const youth = page.getByTestId('youth-profile');
  await youth.getByLabel('Business type').selectOption('Innovation');
  await youth.getByLabel('Current status').selectOption('Seeking Business Opportunity');
  await youth.getByLabel('Education level').selectOption('Degree');
  await page.getByRole('button', { name: 'Enrol in Wing' }).click();
  await expect(page.getByRole('button', { name: 'Edit Wing Details' })).toBeVisible();

  await page.getByTestId('wing-chip-DifferentlyAbledNetwork').click();
  await page.getByRole('button', { name: 'Enrol Applicant' }).click();
  await pick(page, 'Disability type', 'Prefer not to say');
  await page.getByTestId('support-level').selectOption('Prefer not to say');
  await page.getByRole('button', { name: 'Enrol in Wing' }).click();
  await expect(page.getByRole('button', { name: 'Edit Wing Details' })).toBeVisible();

  const saved = await api.get(`/participants/${p.id}`);
  const wing = (type) => saved.wingEnrollments.find((w) => w.wingType === type);
  expect(wing('YouthBusinessClub').wingData).toMatchObject({
    ageCategory: '25-30', youthBusinessType: 'Innovation', youthStatus: 'Seeking Business Opportunity', educationLevel: 'Degree',
  });
  expect(wing('DifferentlyAbledNetwork').disabilityType).toBe('Prefer not to say');
  expect(wing('DifferentlyAbledNetwork').wingData).toMatchObject({ supportLevel: 'Prefer not to say' });

  expectNoConsoleErrors(errors);
});
