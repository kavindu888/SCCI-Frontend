import { test, expect } from '@playwright/test';
import { API, apiClient, downloadReport, expectNoConsoleErrors, login, openAs, PDF, PDF_DATA_URL } from './helpers.js';

// One set of scale limits, editable sectors and the businesses-by-scale page.

let request;
let token;
let api;
let original;

test.beforeAll(async ({ playwright }) => {
  request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  original = (await api.get('/settings/Scale')).value;
});

test.afterAll(async () => {
  if (original) await api.put('/settings/Scale', { value: original, reason: 'Single scale e2e: restore' });
  await request.dispose();
});

const rnd = () => Math.floor(100000 + Math.random() * 899999);

async function business(name, turnover, employees) {
  const org = await api.post('/participants/organisations', {
    existingMember: true, entityType: 'Organisation', registrationNo: `PV ${rnd()}`, registeredName: `${name} Holdings`,
    displayName: `${name} Holdings`, mobile: '0771234567', district: 'Ratnapura',
  });
  const biz = await api.post(`/participants/${org.id}/business-profiles`, {
    businessName: name, businessRegistrationNo: `PV ${rnd()}`, brDocumentUrl: PDF_DATA_URL, registrationDate: '2020-01-01',
    isPrimary: true, sector: 'Tourism & Hospitality', annualTurnoverMillions: turnover, employeeCount: employees,
  });
  const until = new Date();
  until.setFullYear(until.getFullYear() + 1);
  await api.post(`/participants/${org.id}/existing-member`, { memberSince: '2005-04-01', category: 'Corporate', validUntil: until.toISOString().slice(0, 10) });
  return { participantId: org.id, businessId: biz.id };
}

const tierCount = async (tier) => (await api.get('/scale/businesses?pageSize=1')).counts.find((c) => c.tier === tier).count;

async function openScaleSettings(page) {
  await page.goto('/admin/settings?tab=scale');
  const panel = page.getByTestId('settings-panel-Scale');
  await expect(panel.getByTestId('scale-limits')).toBeVisible();
  return panel;
}

test('a limit change is previewed, saved, kept in the history, and drives the simulator, counts and list', async ({ page }) => {
  await api.put('/settings/Scale', { value: original, reason: 'Single scale e2e: start' });
  const name = `Single Scale ${rnd()}`;
  const m = await business(name, 100, 30);
  expect((await api.get(`/participants/${m.participantId}`)).businessProfiles[0].sizeCategory).toBe('Small');

  const errors = await openAs(page, token);
  const panel = await openScaleSettings(page);
  await expect(panel).not.toContainText(/sector group|Manufacturing:|Trading:/i);
  const reason = `Single scale ${rnd()}`;
  await panel.getByLabel('Small: employees up to').fill('20');
  await panel.getByLabel(/Reason for the change/).fill(reason);
  await expect(panel.getByRole('button', { name: 'Confirm and save' })).toBeDisabled();
  await panel.getByRole('button', { name: 'Preview impact' }).click();
  await expect(panel.getByTestId('preview-tiers')).toContainText('Medium');
  // A short list of the businesses that move (it need not hold this one when many move).
  await expect(panel.getByTestId('settings-preview-Scale').getByRole('listitem').filter({ hasText: '→' }).first()).toBeVisible();
  await panel.getByRole('button', { name: 'Confirm and save' }).click();
  await expect(panel.getByTestId('settings-save-success-Scale')).toBeVisible();

  await page.reload();
  await expect(panel.getByLabel('Small: employees up to')).toHaveValue('20');
  await panel.getByRole('button', { name: 'Change history' }).click();
  const history = panel.getByTestId('settings-history-Scale');
  await expect(history).toContainText(reason);
  await expect(history).toContainText('Small: employees up to');
  await expect(history.getByTestId('settings-history-effect').first()).toContainText('changed size');

  await panel.getByLabel('Simulator turnover (LKR Mn)').fill('100');
  await panel.getByLabel('Simulator employees').fill('30');
  await panel.getByRole('button', { name: 'Classify' }).click();
  await expect(panel.getByTestId('scale-simulator-result')).toContainText('Medium');

  const medium = await tierCount('Medium');
  await expect(panel.getByTestId('scale-count-Medium')).toHaveText(String(medium));
  await panel.getByTestId('scale-count-Medium').click();
  await expect(page.getByTestId('scale-card-Medium').getByTestId('count')).toHaveText(String(medium));
  await expect(page.getByTestId('scale-total')).toHaveText(`${medium} business(es)`);
  const analytics = await api.get('/dashboard/analytics');
  expect(analytics.scales.find((s) => s.label === 'Medium').count).toBe(medium);

  await page.getByLabel('Search businesses').fill(name);
  await expect(page.getByTestId('scale-row')).toHaveCount(1);
  await expect(page.getByTestId('scale-row')).toContainText('Medium');
  const file = await downloadReport(page, 'report-button', { format: 'xlsx' });
  expect(file.name).toMatch(/Businesses_By_Scale.*\.xlsx$/);
  expect(file.bytes.length).toBeGreaterThan(1000);

  await page.getByTestId('scale-row').getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`/participants/${m.participantId}`));
  expectNoConsoleErrors(errors);
});

test('a sector added in Settings can be picked in New Intake, then renamed and deleted; the badge follows the numbers', async ({ page }) => {
  await api.put('/settings/Scale', { value: original, reason: 'Single scale e2e: start' });
  const sector = `E2E Sector ${rnd()}`;
  const errors = await openAs(page, token);
  let panel = await openScaleSettings(page);
  let manager = panel.getByTestId('sector-manager');
  await manager.getByLabel('New sector name').fill(sector);
  await manager.getByRole('button', { name: 'Add sector' }).click();
  await expect(manager.getByRole('button', { name: `Rename ${sector}` })).toBeVisible();

  // New Intake: applicant, then the business.
  const name = `Badge Co ${rnd()}`;
  await page.goto('/intake/new');
  await page.getByRole('tab', { name: 'Register Corporate / Corporation' }).click();
  await page.getByLabel('Display Name / Trading Name').fill(name);
  await page.getByLabel('Business Registration Number').fill(`PV ${rnd()}`);
  await page.getByLabel('Registered Corporate / Legal Name').fill(`${name} (Private) Limited`);
  await page.getByRole('combobox', { name: 'Legal Status' }).click();
  await page.getByRole('option', { name: 'Private Limited' }).click();
  await page.getByLabel('Official Mobile / Contact').fill('0771234567');
  await page.getByLabel('Official Email').fill(`badge${rnd()}@example.lk`);
  await page.getByRole('combobox', { name: 'District' }).click();
  await page.getByRole('option', { name: 'Ratnapura' }).click();
  await page.getByLabel('Contact name').fill('Badge Contact');
  await page.getByLabel('Contact mobile').fill('0771234568');
  await page.getByRole('button', { name: 'Register Corporate / Corporation' }).click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();

  const badge = page.getByTestId('scale-badge');
  await expect(badge).toContainText('Not classified');
  await page.getByLabel('Annual turnover (exact amount, LKR)').fill('100000000');
  await page.getByLabel('Employees: Permanent male').fill('30');
  await expect(badge).toContainText('Enterprise scale: Small (calculated)');
  await page.getByLabel('Employees: Permanent male').fill('300');
  await expect(badge).toContainText('Enterprise scale: Large (calculated)');

  await page.getByLabel('Business name / Enterprise legal name').fill(name);
  await page.getByLabel('Business Registration (BR) Number').fill(`PV ${rnd()}`);
  await page.getByRole('combobox', { name: 'Sector / Line of business' }).click();
  await page.getByRole('option', { name: sector, exact: true }).click();
  await page.getByLabel('BR certificate file').setInputFiles({ name: 'br.pdf', mimeType: 'application/pdf', buffer: PDF });
  await page.getByRole('button', { name: 'Add Business Profile' }).click();
  await expect(page.getByText('Business profile saved successfully!')).toBeVisible();

  // In use: rename carries the business along; delete is refused; hide works.
  panel = await openScaleSettings(page);
  manager = panel.getByTestId('sector-manager');
  const renamed = `${sector} B`;
  await manager.getByRole('button', { name: `Rename ${sector}` }).click();
  await manager.getByLabel(`New name for ${sector}`).fill(renamed);
  await manager.getByRole('button', { name: 'Save name' }).click();
  await expect(manager.getByRole('button', { name: `Delete ${renamed}` })).toBeVisible();
  await manager.getByRole('button', { name: `Delete ${renamed}` }).click();
  await page.getByRole('alertdialog').or(page.getByRole('dialog')).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(manager.getByTestId('sector-error')).toContainText('cannot be deleted');
  await manager.getByRole('button', { name: `Hide ${renamed} from new registrations` }).click();
  await expect(manager.getByRole('button', { name: `Offer ${renamed} to new registrations` })).toBeVisible();

  // Duplicate names are refused; an unused sector is deleted.
  await manager.getByLabel('New sector name').fill(renamed.toUpperCase());
  await manager.getByRole('button', { name: 'Add sector' }).click();
  await expect(manager.getByTestId('sector-error')).toContainText('already exists');
  const unused = `E2E Unused ${rnd()}`;
  await manager.getByLabel('New sector name').fill(unused);
  await manager.getByRole('button', { name: 'Add sector' }).click();
  await manager.getByRole('button', { name: `Delete ${unused}` }).click();
  await page.getByRole('alertdialog').or(page.getByRole('dialog')).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(manager.getByRole('button', { name: `Delete ${unused}` })).toHaveCount(0);

  await panel.getByRole('button', { name: 'Change history' }).click();
  const history = panel.getByTestId('settings-history-Scale');
  await expect(history).toContainText(renamed);
  await expect(history).toContainText(unused);
  // The two refused requests (409 and 400) are expected console lines.
  expectNoConsoleErrors(errors.filter((e) => !/status of (400|409)/.test(e)));
});

test('a non-admin cannot open the by-scale page or change sectors and limits', async ({ page }) => {
  const username = `scale.officer${rnd()}`;
  const temporary = `Temp-${rnd()}-Officer!`;
  const password = `Own-${rnd()}-Officer!`;
  await api.post('/admin/users', { username, displayName: 'Scale Officer', role: 'MembershipOfficer', temporaryPassword: temporary });
  const signIn = async (pw) => (await (await request.post(`${API}/auth/login`, { data: { username, password: pw } })).json()).token;
  const first = await signIn(temporary);
  await request.post(`${API}/auth/change-password`, { headers: { Authorization: `Bearer ${first}` }, data: { currentPassword: temporary, newPassword: password, confirmPassword: password } });
  const officer = await signIn(password);
  const headers = { Authorization: `Bearer ${officer}` };

  expect((await request.get(`${API}/scale/businesses`, { headers })).status()).toBe(403);
  expect((await request.post(`${API}/sectors`, { headers, data: { name: 'Officer sector' } })).status()).toBe(403);
  expect((await request.put(`${API}/settings/Scale`, { headers, data: { value: original } })).status()).toBe(403);
  expect((await request.get(`${API}/scale/businesses`)).status()).toBe(401);

  await openAs(page, officer);
  await page.goto('/scale-businesses');
  await expect(page.getByRole('link', { name: 'Businesses by scale' })).toHaveCount(0);
  await expect(page.getByTestId('scale-businesses')).toHaveCount(0);
});
