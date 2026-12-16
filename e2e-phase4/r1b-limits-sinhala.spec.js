import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, randomNic, setDate, fillNominee } from './helpers';

// R1 final verification, part B: task 3 (text limits in the web form match the server) and task 5 (Sinhala and Tamil typed
// in the browser: intake, save, participant page, search).

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

async function pick(page, label, option) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
const wizardId = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('scci_intake_wizard') ?? '{}').participant?.id);
// Required labels carry a " *": match the start of the label.
const box = (page, label) => page.getByLabel(new RegExp('^' + label.replace(/[.*+?^${}()|[\]\/]/g, '\\$&')));
const nfc = (s) => String(s).normalize('NFC');

test('R1B-3: the intake boxes stop at the server limits (name 200, address 300, ...), show a counter, and the save is not refused', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/intake/new');

  await pick(page, 'Marital status', 'Married'); // the spouse boxes appear
  // The limits of the individual form (read from the backend models: Participant, IndividualProfile).
  const individual = [['Full name', 196], ['Name with initials', 150], ['Email address', 200], ['Spouse full name', 150], ['Residential / Postal address', 300], ['Website', 255], ['Social media', 500]];
  for (const [label, max] of individual) await expect(box(page, label), label).toHaveAttribute('maxlength', String(max));

  // Typing more than the limit: the box stops at it, and the counter says so (Sinhala letters count one each).
  const name = box(page, 'Full name');
  await name.pressSequentially('Kasun ' + 'ක'.repeat(230));
  expect([...(await name.inputValue())].length).toBe(196); // 200 minus "Mr. " (the server stores the title in front)
  await expect(page.getByTestId('displayName-count')).toContainText('196 / 196');
  const address = box(page, 'Residential / Postal address');
  await address.pressSequentially('No 1, ' + 'ර'.repeat(340));
  expect([...(await address.inputValue())].length).toBe(300);
  await expect(page.getByTestId('address-count')).toContainText('300 / 300');

  // A short text shows no counter.
  await page.getByLabel('Name with initials').fill('K. A. Perera');
  await expect(page.getByTestId('nameWithInitials-count')).toHaveCount(0);

  // It saves (no 400 "is too long").
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await pick(page, 'Gender', 'Male');
  await setDate(page.getByLabel(/^Date of birth/), '1985-05-05');
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`limit${Date.now().toString().slice(-7)}@example.lk`);
  await pick(page, 'District', 'Ratnapura');
  await page.getByRole('button', { name: 'Register General Member' }).last().click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  const saved = await api.get(`/participants/${await wizardId(page)}`);
  expect([...saved.displayName].length).toBe(200); // the longest allowed, saved without a 400
  expect([...saved.address].length).toBe(300);

  // The corporate form (the wizard keeps its state in sessionStorage: start a fresh intake).
  await page.evaluate(() => sessionStorage.clear());
  await page.goto('/intake/new');
  await page.getByRole('tab', { name: 'Register Corporate / Corporation' }).click();
  for (const [label, max] of [['Display Name / Trading Name', 200], ['Registered Corporate / Legal Name', 200], ['Alternate Trading Name / Brand (Optional)', 200], ['Official / Registered Office Address', 300], ['Official Email', 200], ['Website', 255], ['Contact name', 150], ['Contact designation', 100], ['Contact email', 150]]) {
    await expect(box(page, label), label).toHaveAttribute('maxlength', String(max));
  }
  expectNoConsoleErrors(errors);
});

const PEOPLE = [
  { key: 'Sinhala', existing: false, name: 'ප්‍රසන්න රණසිංහ', initials: 'පී. රණසිංහ', address: '12, ගාල්ල පාර, රත්නපුර', find: 'රණසිංහ' },
  { key: 'Tamil', existing: true, name: 'கார்த்திகேயன் சுப்பிரமணியம்', initials: 'க. சுப்பிரமணியம்', address: '45, பிரதான வீதி, இரத்தினபுரி', find: 'சுப்பிரமணியம்' },
  { key: 'Mixed', existing: false, name: 'Kasun කසුන් Perera', initials: 'K. කසුන්', address: '7 Temple Road, පැල්මඩුල්ල', find: 'කසුන්' },
];

for (const person of PEOPLE) {
  test(`R1B-5: ${person.key} name and address typed in the intake (${person.existing ? 'Existing member' : 'New application'}): saved, shown on the participant page, found by search`, async ({ page }) => {
    test.setTimeout(180_000);
    const errors = await openAs(page, token);
    // Unique per run: a Latin tag after the script text would be title-cased, so the tag is a number inside the text.
    const tag = String(Date.now()).slice(-5);
    const full = `${person.name} ${tag}`;
    await page.goto('/intake/new');
    if (person.existing) await page.getByTestId('intake-mode-existing').click();
    await box(page, 'Full name').fill(full);
    await page.getByLabel('Name with initials').fill(person.initials);
    await page.getByLabel('NIC / Identification').fill(randomNic());
    await pick(page, 'Gender', 'Male');
    await setDate(page.getByLabel(/^Date of birth/), '1980-03-03');
    await page.getByLabel('Mobile number').fill('0771234567');
    await page.getByLabel('Email address').fill(`script${tag}${Date.now().toString().slice(-4)}@example.lk`);
    await box(page, 'Residential / Postal address').fill(person.address);
    await pick(page, 'District', 'Ratnapura');
    if (person.existing) await setDate(page.getByLabel('Member since (date joined)'), '2006-02-02');
    await page.getByRole('button', { name: 'Register General Member' }).last().click();
    await expect(page.getByTestId('intake-applicant')).toContainText(nfc(person.name), { ignoreCase: true });
    const id = await wizardId(page);

    if (person.existing) {
      await page.getByRole('button', { name: /Skip this step|Continue to Representatives/ }).click();
      await page.getByRole('button', { name: /^(Continue|Skip this step)$/ }).click();
      await expect(page.getByText('Step 4 of 5')).toBeVisible();
      await page.getByLabel('Membership category (required)').selectOption('IndividualNormal');
      await fillNominee(page);
      await page.getByRole('button', { name: 'Continue to Save' }).click();
      await page.getByRole('button', { name: 'Save as existing member' }).click();
      await expect(page.getByTestId('existing-saved')).toBeVisible();
    }

    // What the server stored is exactly what was typed (no corruption, no "?" replacement).
    const saved = await api.get(`/participants/${id}`);
    expect(nfc(saved.displayName)).toContain(nfc(person.name));
    expect(nfc(saved.address)).toBe(nfc(person.address));
    expect(nfc(saved.individualProfile.nameWithInitials)).toBe(nfc(person.initials));

    // Participant page.
    await page.goto(`/participants/${id}?tab=profile`);
    await expect(page.locator('h1').first()).toContainText(nfc(person.name));
    const body = nfc(await page.locator('body').innerText());
    expect(body).toContain(nfc(person.address));
    expect(body).toContain(nfc(person.initials));

    // Search by a part of the name.
    await page.goto('/participants');
    await page.getByPlaceholder(/Search by Name, NIC/).fill(person.find);
    await expect(page.getByTestId('participant-directory')).toContainText(nfc(full), { timeout: 20_000 });
    const hits = await api.get(`/participants?search=${encodeURIComponent(person.find)}&pageSize=50`);
    expect(hits.items.some((p) => p.id === id), 'the API search finds the person').toBe(true);
    expectNoConsoleErrors(errors);
  });
}
