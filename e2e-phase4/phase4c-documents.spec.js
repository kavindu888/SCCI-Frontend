import { test, expect } from '@playwright/test';
import { PDF, PDF_DATA_URL, PNG, apiClient, expectNoConsoleErrors, login, openAs, randomNic } from './helpers.js';

// Phase 4c item 1 (documents), item 5 (one toast) and the Documents count of item 6, in the browser.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const stamp = () => Date.now().toString().slice(-6);
const PNG_DATA_URL = `data:image/png;base64,${PNG.toString('base64')}`;
const toasts = (page, text) => page.getByRole('status').filter({ hasText: text });

async function individualWithBusiness(name) {
  const p = await api.post('/participants/individuals', {
    displayName: name, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura',
    nicDocumentUrl: PNG_DATA_URL, nicDocumentName: 'nic-front.png',
  });
  await api.post(`/participants/${p.id}/business-profiles`, {
    businessName: `${name} Spices`, businessRegistrationNo: `PV ${stamp()}`, registrationDate: '2019-02-01', isPrimary: true,
    brDocumentUrl: PDF_DATA_URL, brDocumentName: 'spices-br.pdf',
  });
  const app = await api.post('/membership-applications', { participantId: p.id, categoryApplied: 'IndividualNormal' });
  return { participantId: p.id, appId: app.id };
}

async function openDocuments(page, participantId) {
  await page.goto(`/participants/${participantId}`);
  await page.getByRole('tab', { name: /^Documents \(/ }).click();
  await expect(page.getByTestId('documents-summary')).toBeVisible();
}

test('P4c-1/5/6: Documents tab: slots, file details, bank statements 1 to 3, supplementary table, one toast, count = vault total', async ({ page }) => {
  const errors = await openAs(page, token);
  page.on('dialog', (d) => d.accept()); // "Remove ...?" confirmations
  const name = `P4c Docs ${stamp()}`;
  const { participantId } = await individualWithBusiness(name);
  await openDocuments(page, participantId);

  // Summary, then slot cards with file name, type and size.
  await expect(page.getByRole('tab', { name: 'Documents (2)' })).toBeVisible();
  await expect(page.getByTestId('documents-total')).toHaveText('2');
  await expect(page.getByTestId('documents-core')).toHaveText('2');
  await expect(page.getByTestId('documents-supplementary')).toHaveText('0');
  const br = page.getByTestId('br-slot');
  await expect(br).toHaveCount(1);
  await expect(br).toContainText(`${name} Spices`);
  await expect(br.getByTestId('slot-state')).toHaveText('Attached');
  await expect(br.getByTestId('slot-file')).toHaveText(/^spices-br\.pdf · PDF · \d+ B$/);
  const identity = page.getByTestId('identity-slot');
  await expect(identity.getByTestId('slot-state')).toHaveText('Attached');
  await expect(identity.getByTestId('slot-file')).toHaveText(/^nic-front\.png · PNG · \d+ B$/);
  await expect(page.getByTestId('photo-slot').getByTestId('slot-state')).toHaveText('Optional');

  // A file of another type is refused with a clear message, and nothing is saved.
  await page.getByLabel('Upload passport copy').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByText('The passport copy must be a PDF, PNG or JPG file (up to 10 MB). "notes.txt" is not accepted.')).toBeVisible();
  await expect(page.getByTestId('documents-total')).toHaveText('2');

  // Replace the NIC copy: exactly one success toast (P4c-5), and the new file is shown.
  await page.getByLabel('Replace NIC copy').setInputFiles({ name: 'nic-scan.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(toasts(page, 'NIC copy saved.')).toHaveCount(1);
  await expect(identity.getByTestId('slot-file')).toHaveText(/^nic-scan\.pdf · PDF · /);
  await page.waitForTimeout(1500); // a second toast would arrive right after the first
  await expect(toasts(page, 'NIC copy saved.')).toHaveCount(1);
  await expect(toasts(page, /updated successfully/i)).toHaveCount(0);

  // Bank statements: Missing, then 1, 2, 3 of 3; the 4th cannot be added.
  const bank = page.getByTestId('bank-slot');
  await expect(bank).toContainText('Bank statements 0 of 3');
  await expect(bank.getByTestId('slot-state')).toHaveText('Missing');
  const files = [
    { name: 'statement-jan.pdf', mimeType: 'application/pdf', buffer: PDF },
    { name: 'statement-feb.png', mimeType: 'image/png', buffer: PNG },
    { name: 'statement-mar.pdf', mimeType: 'application/pdf', buffer: PDF },
  ];
  for (const [i, file] of files.entries()) {
    await bank.getByLabel('Add bank statement').setInputFiles(file);
    await expect(bank).toContainText(`Bank statements ${i + 1} of 3`);
  }
  await expect(bank.getByTestId('slot-state')).toHaveText('Attached');
  await expect(bank.getByRole('listitem')).toHaveCount(3);
  await expect(bank.getByRole('listitem').nth(1)).toContainText('statement-feb.png · PNG ·');
  await expect(bank.getByTestId('bank-limit')).toHaveText('3 of 3 attached. Remove or replace one to add another.');
  await expect(bank.getByLabel('Add bank statement')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Documents (5)' })).toBeVisible();
  await expect(page.getByTestId('documents-total')).toHaveText('5');

  // Replace and remove one.
  await bank.getByLabel('Replace bank statement 1').setInputFiles({ name: 'statement-jan-v2.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(bank.getByRole('listitem').first()).toContainText('statement-jan-v2.pdf');
  await bank.getByRole('button', { name: 'Remove bank statement 2' }).click();
  await expect(bank).toContainText('Bank statements 2 of 3');
  await expect(bank.getByLabel('Add bank statement')).toHaveCount(1);

  // Supplementary documents table: upload a tax receipt; name, type and size are listed.
  await page.getByRole('button', { name: 'Upload document' }).click();
  const dialog = page.getByRole('dialog', { name: 'Upload document' });
  await dialog.getByLabel('Document type').selectOption('TaxReceipt');
  await dialog.getByLabel(/^File \(PDF, PNG or JPG/).setInputFiles({ name: 'tax-2025.pdf', mimeType: 'application/pdf', buffer: PDF });
  await dialog.getByRole('button', { name: 'Attach' }).click();
  const table = page.getByTestId('supplementary-table');
  await expect(table.getByRole('row').filter({ hasText: 'tax-2025.pdf' })).toContainText('PDF');
  await expect(page.getByTestId('documents-supplementary')).toHaveText('1');
  await expect(page.getByTestId('documents-total')).toHaveText('5');
  await expect(page.getByRole('tab', { name: 'Documents (5)' })).toBeVisible();

  expectNoConsoleErrors(errors);
});

test('P4c-1: New Intake step 2 needs the BR certificate unless the business is a future venture; step 4 shows a BR slot per business and bank statements', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `P4c Intake ${stamp()}`;
  await page.goto('/intake/new');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('1984-05-20');
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`p4c${stamp()}@example.lk`);
  await page.getByLabel('NIC / ID card copy').setInputFiles({ name: 'nic.png', mimeType: 'image/png', buffer: PNG });
  await page.getByRole('button', { name: 'Register General Member' }).last().click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();

  // A registered business without its certificate is not saved.
  await page.getByLabel('Business name / Enterprise legal name').fill(`${name} Gems`);
  await page.getByLabel('Business Registration (BR) Number').fill(`PV ${stamp()}`);
  await page.getByRole('button', { name: 'Add Business Profile' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Upload the BR certificate of this business' })).toBeVisible();

  // A WebP image is refused by type.
  await page.getByLabel('BR certificate file').setInputFiles({ name: 'br.webp', mimeType: 'image/webp', buffer: Buffer.from('RIFF0000WEBP') });
  await expect(page.getByRole('alert').filter({ hasText: 'The BR certificate must be a PDF, PNG or JPG file' })).toBeVisible();

  await page.getByLabel('BR certificate file').setInputFiles({ name: 'gems-br.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(page.getByText('gems-br.pdf')).toBeVisible();
  await page.getByRole('button', { name: 'Add Business Profile' }).click();
  await expect(page.getByText('Business profile saved successfully!')).toBeVisible();

  // A proposed / future venture is saved without BR.
  await page.getByLabel('Proposed / Future Business Venture').check();
  await page.getByLabel('Business name / Enterprise legal name').fill(`${name} Planned Cafe`);
  await page.getByRole('button', { name: 'Add Business Profile' }).click();
  await expect(page.getByText('Business profile saved successfully!').first()).toBeVisible();
  await expect(page.getByText(`${name} Planned Cafe`).first()).toBeVisible();

  await page.getByRole('button', { name: 'Continue to Representatives & Wings' }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await page.getByRole('button', { name: /Skip this step|Continue/ }).last().click();
  await expect(page.getByText('Step 4 of 5')).toBeVisible();
  await page.getByRole('combobox', { name: 'Membership category' }).click();
  await page.getByRole('option', { name: 'General Membership' }).click();
  await page.getByRole('button', { name: 'Create draft application' }).click();

  const slots = page.getByTestId('br-slot');
  await expect(slots).toHaveCount(2);
  await expect(slots.filter({ hasText: `BR certificate for ${name} Gems` }).getByTestId('slot-state')).toHaveText('Attached');
  await expect(slots.filter({ hasText: `${name} Planned Cafe` }).getByTestId('slot-state')).toHaveText('BR pending (future venture)');
  const bank = page.getByTestId('bank-statements-slot');
  await expect(bank).toContainText('Bank statements 0 of 3');
  await bank.getByLabel('Add bank statement').setInputFiles({ name: 'stmt.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(bank).toContainText('Bank statements 1 of 3');

  expectNoConsoleErrors(errors);
});
