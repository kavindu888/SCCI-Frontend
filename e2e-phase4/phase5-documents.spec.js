import { test, expect } from '@playwright/test';
import { PDF, PDF_DATA_URL, PNG, apiClient, expectNoConsoleErrors, login, openAs, randomNic, setDate } from './helpers';

// Phase 5 item 0: only the BR certificate is required; one optional photo (placeholder avatar when none);
// up to 3 optional other documents, each with a typed name. Counts agree with the vault total.

let token;
let api;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const stamp = () => Date.now().toString().slice(-6);
const toasts = (page, text) => page.getByRole('status').filter({ hasText: text });

async function individual(name, { business = false } = {}) {
  const p = await api.post('/participants/individuals', { displayName: name, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura' });
  if (business) {
    await api.post(`/participants/${p.id}/business-profiles`, {
      businessName: `${name} Spices`, businessRegistrationNo: `PV ${stamp()}`, registrationDate: '2019-02-01', isPrimary: true,
      brDocumentUrl: PDF_DATA_URL, brDocumentName: 'spices-br.pdf',
    });
  }
  return p;
}

async function openDocuments(page, participantId) {
  await page.goto(`/participants/${participantId}`);
  await page.getByRole('tab', { name: /^Documents \(/ }).click();
  await expect(page.getByTestId('documents-summary')).toBeVisible();
}

async function addOther(page, label, file) {
  const form = page.getByTestId('add-other-document');
  await form.getByLabel('Document name').fill(label);
  await form.getByLabel('Document file').setInputFiles(file);
  await form.getByRole('button', { name: 'Add document' }).click();
  // Wait until it is listed (the form is cleared then), before the next action.
  await expect(page.getByTestId('other-document-row').filter({ hasText: label })).toHaveCount(1);
}

test('P5-0: Documents tab: BR slot, photo placeholder/replace/remove, 3 named documents then blocked, one toast, count = total', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.addLocatorHandler(page.getByTestId('app-dialog-confirm'), (b) => b.click()); // "Remove ...?" confirmations (P8-0d shared dialog)
  const name = `Pfive Docs ${stamp()}`;
  const p = await individual(name, { business: true });
  await openDocuments(page, p.id);

  // Only the BR certificate is on file; no NIC / bank statement slots.
  await expect(page.getByRole('tab', { name: 'Documents (1)' })).toBeVisible();
  await expect(page.getByTestId('documents-total')).toHaveText('1');
  const br = page.getByTestId('br-slot');
  await expect(br).toHaveCount(1);
  await expect(br.getByTestId('slot-state')).toHaveText('Attached');
  await expect(br.getByTestId('slot-file')).toHaveText(/^spices-br\.pdf · PDF · \d+ B$/);
  await expect(page.getByText(/bank statement/i)).toHaveCount(0);
  await expect(page.getByTestId('identity-slot-NIC copy')).toBeVisible(); // Release 1.1: its own slot, empty here

  // No photo: the placeholder avatar (initials) in the header and the photo slot.
  await expect(page.getByTestId('header-avatar')).toHaveAttribute('data-avatar', 'placeholder');
  await expect(page.getByTestId('header-avatar')).toContainText('PD');
  const photo = page.getByTestId('photo-slot');
  await expect(photo.getByTestId('slot-state')).toHaveText(p.type === 'Organisation' || p.type === 'Association' ? 'Optional' : 'Missing');
  await expect(photo.getByTestId('documents-avatar')).toHaveAttribute('data-avatar', 'placeholder');

  // A PDF is not a photo.
  await photo.getByLabel('Upload photo').setInputFiles({ name: 'me.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(page.getByText(/The photo must be a PNG or JPG/)).toBeVisible();

  // Upload, then replace (one toast each), then remove back to the placeholder.
  await photo.getByLabel('Upload photo').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
  await expect(toasts(page, 'Photo saved.')).toHaveCount(1);
  await expect(page.getByTestId('header-avatar')).toHaveAttribute('data-avatar', 'photo');
  await expect(photo.getByTestId('slot-file')).toHaveText(/^me\.png · PNG · /);
  await expect(page.getByTestId('documents-total')).toHaveText('2');
  await page.waitForTimeout(1500); // a second toast would arrive right after the first
  await expect(toasts(page, 'Photo saved.')).toHaveCount(1);
  await photo.getByLabel('Replace photo').setInputFiles({ name: 'me-2.png', mimeType: 'image/png', buffer: PNG });
  await expect(photo.getByTestId('slot-file')).toHaveText(/^me-2\.png · PNG · /);
  await expect(page.getByTestId('documents-photo')).toHaveText('1');
  await photo.getByRole('button', { name: 'Remove photo' }).click();
  await expect(page.getByTestId('header-avatar')).toHaveAttribute('data-avatar', 'placeholder');
  await expect(page.getByTestId('documents-total')).toHaveText('1');

  // Other documents: a name is required.
  const form = page.getByTestId('add-other-document');
  await form.getByLabel('Document file').setInputFiles({ name: 'x.pdf', mimeType: 'application/pdf', buffer: PDF });
  await form.getByRole('button', { name: 'Add document' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Type a name for the document' })).toBeVisible();

  await addOther(page, 'Bank statement', { name: 'stmt.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(toasts(page, '"Bank statement" attached.')).toHaveCount(1);
  await addOther(page, 'NIC front', { name: 'nic.png', mimeType: 'image/png', buffer: PNG });
  await addOther(page, 'Tax receipt 2025', { name: 'tax.pdf', mimeType: 'application/pdf', buffer: PDF });
  const rows = page.getByTestId('other-document-row');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toContainText('NIC front');
  await expect(rows.nth(1)).toContainText('nic.png · PNG');
  await expect(page.getByTestId('other-limit')).toHaveText('3 of 3 used. Remove or replace one to add another.');
  await expect(page.getByTestId('add-other-document')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Documents (4)' })).toBeVisible();
  await expect(page.getByTestId('documents-total')).toHaveText('4');

  // The API refuses a 4th as well.
  await expect(api.post(`/participants/${p.id}/documents`, { label: 'Fourth', fileName: 'f.pdf', fileData: PDF_DATA_URL })).rejects.toThrow(/Up to 3 other documents/);

  // Replace and remove.
  await page.getByLabel('Replace Bank statement').setInputFiles({ name: 'stmt-v2.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(rows.first()).toContainText('stmt-v2.pdf');
  await page.getByRole('button', { name: 'Remove NIC front' }).click();
  await expect(rows).toHaveCount(2);
  await expect(page.getByTestId('add-other-document')).toBeVisible();
  await expect(page.getByTestId('documents-total')).toHaveText('3');

  expectNoConsoleErrors(errors);
});

test('P5-0: the Applications list rows have no avatar (P7d-1); the photo stays on the participant page', async ({ page }) => {
  const errors = await openAs(page, token);
  const tag = `Pfive Avatar ${stamp()}`;
  const withPhoto = await individual(`${tag} Has`);
  await api.put(`/participants/${withPhoto.id}/photo`, { photoUrl: `data:image/png;base64,${PNG.toString('base64')}`, photoName: 'p.png' });
  await individual(`${tag} None`);
  await page.goto('/participants');
  await page.getByPlaceholder(/Search by Name, NIC/).fill(tag);
  const rowOf = (n) => page.getByRole('listitem').filter({ hasText: n });
  await expect(rowOf(`${tag} Has`)).toBeVisible();
  await expect(rowOf(`${tag} None`)).toBeVisible();
  await expect(page.getByTestId('row-avatar')).toHaveCount(0);
  await page.getByRole('link', { name: 'Open' }).first().click();
  await expect(page.getByTestId('header-avatar')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('P5-0: New Intake: an individual without a business passes the documents rule with no documents; step 4 shows the new panel', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `Pfive Intake ${stamp()}`;
  await page.goto('/intake/new');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('NIC / Identification').fill(randomNic());
  await setDate(page.getByLabel(/^Date of birth/), '1984-05-20');
  await page.getByLabel('Mobile number').fill('0771234567');
  await page.getByLabel('Email address').fill(`p5${stamp()}@example.lk`);
  await expect(page.getByLabel('NIC / ID card copy')).toHaveCount(0);
  await page.getByRole('button', { name: 'Register General Member' }).last().click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Skip this step' }).click();
  await expect(page.getByText('Step 4 of 5')).toBeVisible();
  await page.getByRole('combobox', { name: 'Membership category' }).click();
  await page.getByRole('option', { name: 'Individual', exact: true }).click();
  await page.getByRole('button', { name: 'Create draft application' }).click();

  await expect(page.getByTestId('documents-panel')).toBeVisible();
  await expect(page.getByTestId('br-slot')).toHaveCount(0);
  await expect(page.getByTestId('photo-slot')).toBeVisible();
  await addOther(page, 'Bank statement', { name: 'stmt.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(page.getByTestId('other-document-row')).toHaveCount(1);

  await page.getByRole('button', { name: /Continue to submit/ }).click();
  // The right column lists every document by name; an individual without a business needs no BR certificate.
  const list = page.getByTestId('rail-checklist');
  await expect(list.getByTestId('rail-checklist-identity')).toBeVisible();
  await expect(list.getByTestId('rail-checklist-br')).toHaveCount(0);
  await expect(page.getByTestId('eligibility-checks')).not.toContainText('NIC or passport');
  await expect(page.getByTestId('eligibility-checks')).not.toContainText('Bank statements');
  expectNoConsoleErrors(errors);
});

test('P5-0: an organisation is blocked until its BR certificate is attached; a future venture is not required yet', async ({ page }) => {
  const errors = await openAs(page, token);
  const name = `Pfive Org ${stamp()}`;
  const org = await api.post('/participants/organisations', {
    entityType: 'Organisation', registrationNo: `PV ${stamp()}`, registeredName: name, displayName: name, mobile: '0771234567', district: 'Ratnapura',
  });
  const biz = await api.post(`/participants/${org.id}/business-profiles`, {
    businessName: `${name} Works`, businessRegistrationNo: `PV ${stamp()}`, registrationDate: '2018-06-01', isPrimary: true,
    brDocumentUrl: PDF_DATA_URL, brDocumentName: 'br.pdf',
  });
  // The certificate is removed again (e.g. the wrong file), so the BR slot is Missing.
  await api.put(`/participants/${org.id}/business-profiles/${biz.id}`, { brDocumentUrl: null, brDocumentName: null });
  await api.post(`/participants/${org.id}/business-profiles`, { businessName: `${name} Planned`, isFuture: true });
  const app = await api.post('/membership-applications', { participantId: org.id, categoryApplied: 'Corporate' });

  await page.goto(`/applications/${app.id}`);
  await page.getByRole('list', { name: 'Application progress' }).getByRole('button', { name: /Eligibility & submit/ }).click();
  const docs = page.getByTestId('eligibility-checks').getByRole('listitem').filter({ hasText: 'Required documents' });
  await expect(docs).toContainText('Missing:');
  await expect(docs).toContainText('Not required yet:');

  await api.put(`/participants/${org.id}/business-profiles/${biz.id}`, { brDocumentUrl: PDF_DATA_URL, brDocumentName: 'br.pdf' });
  await page.reload();
  await page.getByRole('list', { name: 'Application progress' }).getByRole('button', { name: /Eligibility & submit/ }).click();
  await expect(docs).toContainText('All required documents are attached.');
  expectNoConsoleErrors(errors);
});
