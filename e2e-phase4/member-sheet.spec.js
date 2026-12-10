import { test, expect } from '@playwright/test';
import ExcelJS from 'exceljs';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, PDF, setDate } from './helpers';

// Bulk member sheet: the "Member / Organisation Details Sheet" card in Step 4 of New Intake (new application and
// existing member), for Associate (Association) and Corporate (Organisation) registrations. Fake sample data only.

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const ASSOCIATE = [
  'Full Name*', 'NIC / Identification', 'Designation / Position*', 'Gender (Male/Female)', 'Phone/WhatsApp*',
  'Email', 'Address', 'DS Division', 'GN Division (Grama Niladhari Vasama)',
];
const CORPORATE = [
  'Registered Enterprise Name*', 'Display / Trading Name', 'Business Registration (BR) No*', 'Legal Entity Status (e.g. PrivateLimited)*',
  'Trade Sector / Line of Business*', 'Date of Incorporation (YYYY-MM-DD)', 'Registered Business Address*', 'District*', 'DS Division',
  'GN Division', 'Official Contact Mobile / Phone*', 'Telephone', 'Official Corporate Email*', 'Website',
  'Primary Executive Nominee / Representative Full Name*', 'Representative Designation (e.g. Director, CEO)*', 'Representative NIC',
  'Number of Employees', 'Annual Turnover (LKR Millions)',
];

async function sheet(headers, rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Sheet1');
  ws.addRow(headers);
  for (let r = 0; r < rows; r += 1) ws.addRow(headers.map((_, c) => `Fake ${r + 1}.${c + 1}`));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

let api;
let token;
test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

/** Opens New Intake on Step 4 for a registration made through the API (the wizard keeps its state in sessionStorage). */
async function openStep4(page, { participantId, name, type, applicationId = null, existing = false }) {
  const errors = await openAs(page, token);
  await page.addInitScript(
    (state) => sessionStorage.setItem('scci_intake_wizard', JSON.stringify(state)),
    {
      participant: { id: participantId, displayName: name, type, identifier: 'FAKE-1', scciCode: null },
      applicationId, step: 3, maxReached: 3, mode: existing ? 'existing' : 'new',
    },
  );
  await page.goto('/intake/new');
  await expect(page.getByText('Step 4 of 5')).toBeVisible();
  return errors;
}

async function exerciseCard(page, { headers, wrongHeaders, label, template }) {
  const card = page.getByTestId('member-sheet-card');
  await expect(card.getByRole('heading', { name: 'Member / Organisation Details Sheet' })).toBeVisible();

  // the dashboard's blank template (same file) is offered here
  const link = page.getByTestId('member-sheet-template-link');
  await expect(link).toContainText(`Download blank template (${label})`);
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  expect(download.suggestedFilename()).toBe(template);

  // a type that is not accepted is refused in the browser
  const input = page.getByTestId('member-sheet-input');
  await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByTestId('member-sheet-error')).toContainText('not accepted');
  await expect(page.getByTestId('member-sheet-saved')).toHaveCount(0);

  // legacy .xls is not accepted either
  await input.setInputFiles({ name: 'old.xls', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('x') });
  await expect(page.getByTestId('member-sheet-error')).toContainText('not accepted');

  // a sheet that is not the official template is saved with the warning
  await input.setInputFiles({ name: 'wrong-columns.xlsx', mimeType: XLSX, buffer: await sheet(wrongHeaders, 2) });
  await expect(page.getByTestId('member-sheet-saved')).toBeVisible();
  await expect(page.getByTestId('member-sheet-warning')).toContainText('Please use the official SCCI template');

  // Replace with the official template: no warning, row count shown
  await page.getByTestId('member-sheet-card').getByRole('button', { name: 'Replace', exact: true }).click();
  await input.setInputFiles({ name: 'members-fake.xlsx', mimeType: XLSX, buffer: await sheet(headers, 3) });
  await expect(page.getByTestId('member-sheet-line')).toContainText('members-fake.xlsx');
  await expect(page.getByTestId('member-sheet-line')).toContainText('3 rows');
  await expect(page.getByTestId('member-sheet-warning')).toHaveCount(0);

  // Preview: the sheet as a table
  await card.getByRole('button', { name: 'Preview', exact: true }).click();
  const table = page.getByTestId('member-sheet-table');
  await expect(table).toContainText(headers[0]);
  await expect(table).toContainText('Fake 3.1');
  await page.keyboard.press('Escape');

  // Download keeps the original name
  const [saved] = await Promise.all([page.waitForEvent('download'), card.getByRole('button', { name: 'Download', exact: true }).click()]);
  expect(saved.suggestedFilename()).toBe('members-fake.xlsx');
}

for (const flow of ['new', 'existing']) {
  test(`Associate, ${flow} registration: upload, warning, replace, preview, download, review in Step 5, delete`, async ({ page }) => {
    const draft = flow === 'new' ? await draftApplication(api, { category: 'Association', complete: true }) : null;
    const reg = draft ?? (await api.post('/participants/organisations', {
      entityType: 'Association', registrationNo: `PV ${Date.now().toString().slice(-6)}`, registeredName: 'Fake Assoc Existing', displayName: 'Fake Assoc Existing', mobile: '0771234567', district: 'Ratnapura',
    }));
    const participantId = draft ? draft.participantId : reg.id;
    const errors = await openStep4(page, { participantId, name: 'Fake Associate', type: 'Association', applicationId: draft?.appId, existing: flow === 'existing' });

    await exerciseCard(page, { headers: ASSOCIATE, wrongHeaders: CORPORATE, label: 'Associate', template: 'SCCI_Association_Member_Roster_Template.xlsx' });

    // Step 5 review shows the file name with a Preview link
    if (flow === 'existing') {
      await setDate(page.getByLabel('Member since (required)'), '2015-03-01');
      await page.getByLabel('Membership category (required)').selectOption({ index: 1 });
      await page.getByRole('button', { name: 'Continue to Save' }).click();
    } else {
      await page.getByRole('button', { name: 'Continue to submit' }).click();
    }
    await expect(page.getByText('Step 5 of 5')).toBeVisible();
    await expect(page.getByTestId('member-sheet-review-name')).toHaveText('members-fake.xlsx');
    await page.getByTestId('member-sheet-review-preview').click();
    await expect(page.getByTestId('member-sheet-table')).toContainText('Fake 1.1');
    await page.keyboard.press('Escape');

    // back to Step 4: delete with confirm
    await page.getByRole('button', { name: /^Back/ }).click();
    await page.getByTestId('member-sheet-card').getByRole('button', { name: 'Delete', exact: true }).click();
    await page.getByTestId('app-dialog-confirm').click();
    await expect(page.getByTestId('member-sheet-saved')).toHaveCount(0);
    expectNoConsoleErrors(errors.filter((e) => !/status of (400|409)/.test(e)));
  });
}

test('Corporate, new registration: PDF upload is previewed inline; the Excel flow works too', async ({ page }) => {
  const draft = await draftApplication(api, { category: 'Corporate', complete: true });
  const errors = await openStep4(page, { participantId: draft.participantId, name: draft.name, type: 'Organisation', applicationId: draft.appId });

  await exerciseCard(page, { headers: CORPORATE, wrongHeaders: ASSOCIATE, label: 'Corporate', template: 'SCCI_Corporate_Organisation_Template.xlsx' });

  // replace with a PDF: no table, no row count; the preview shows it inline
  await page.getByTestId('member-sheet-card').getByRole('button', { name: 'Replace', exact: true }).click();
  await page.getByTestId('member-sheet-input').setInputFiles({ name: 'scan-fake.pdf', mimeType: 'application/pdf', buffer: PDF });
  await expect(page.getByTestId('member-sheet-line')).toContainText('scan-fake.pdf');
  await expect(page.getByTestId('member-sheet-line')).not.toContainText('rows');
  await page.getByTestId('member-sheet-card').getByRole('button', { name: 'Preview' }).click();
  await expect(page.getByTestId('member-sheet-preview').locator('iframe')).toBeVisible();
  await page.keyboard.press('Escape');
  expectNoConsoleErrors(errors.filter((e) => !/status of (400|409)/.test(e)));
});

test('Individual registrations have no details sheet card', async ({ page }) => {
  const person = await api.post('/participants/individuals', { displayName: 'Fake Person', nic: `${Math.floor(100000000 + Math.random() * 899999999)}V`, mobile: '0771234567', district: 'Ratnapura' });
  await openStep4(page, { participantId: person.id, name: 'Fake Person', type: 'Individual', existing: true });
  await expect(page.getByTestId('existing-membership-step')).toBeVisible();
  await expect(page.getByTestId('member-sheet-card')).toHaveCount(0);
});
