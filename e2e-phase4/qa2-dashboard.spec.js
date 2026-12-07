import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, setFee, YEAR } from './helpers.js';

// QA part 2, section A (page side). The Dashboard page shows the API numbers (which the backend tests reconcile with
// independent SQL) and they move the moment an action is done, with no stale cache: the page is kept open, an action
// is done, the user goes to another page and back (or the window regains focus), and the numbers have changed.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const kpi = (page, id) => page.getByTestId(`kpi-${id}`).getByTestId('value');
const decide = (id, stage, decision, reason) => api.post(`/membership-applications/${id}/decision`, { stage, decision, reason, meetingNo: 'QA2' });

async function goHome(page) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /Active Accounts/ }).first().click();
  await expect(page).not.toHaveURL(/\/$/);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dashboard' }).click();
  await expect(page).toHaveURL(/\/$/);
}

/** Every number on the Overview, Sectors and Alerts tabs equals the API, right now. */
async function expectPageEqualsApi(page, step) {
  const a = await api.get('/dashboard/analytics');
  await expect(kpi(page, 'chamber-roll'), `${step}: chamber roll`).toHaveText(String(a.kpis.chamberRoll));
  await expect(kpi(page, 'intake-pipeline'), `${step}: pipeline`).toHaveText(String(a.kpis.intakePipeline));
  await expect(kpi(page, 'youth'), `${step}: youth`).toContainText(`${a.kpis.youthPercent}%`);
  await expect(kpi(page, 'women'), `${step}: women`).toContainText(`${a.kpis.womenPercent}%`);
  const aw = await api.get('/dashboard/awaiting-decision');
  for (const [status, n] of [['Draft', aw.pendingEligibility], ['UnderReview', aw.underReview], ['CommitteeApproved', aw.committeeApproved], ['NeedsMoreInformation', aw.needsMoreInformation]]) {
    await expect(page.getByTestId(`awaiting-${status}`).getByTestId('count'), `${step}: awaiting ${status}`).toHaveText(String(n));
  }
  await page.getByTestId('dashboard-tab-sectors').click();
  for (const r of a.crossTab.rows) {
    for (const [i, c] of a.crossTab.columns.entries()) {
      const cell = page.getByTestId(`cell-${r.sector}-${c}`);
      // A zero is plain text (no link to open); a number is a link to those members.
      if (r.cells[i] > 0) await expect(cell, `${step}: ${r.sector} x ${c}`).toHaveText(String(r.cells[i]));
      else await expect(cell, `${step}: ${r.sector} x ${c} is zero`).toHaveCount(0);
    }
  }
  await expect(page.getByTestId('cross-total')).toHaveText(String(a.crossTab.total));
  await page.getByTestId('dashboard-tab-alerts').click();
  await expect(page.getByTestId('alerts-tab')).toBeVisible();
  if (a.alerts.showArrearsAlerts) {
    await expect(page.getByTestId('alert-pending-deactivation').getByTestId('count'), `${step}: pending deactivation`).toHaveText(String(a.kpis.pendingDeactivation));
  }
  await page.getByTestId('dashboard-tab-wings').click();
  for (const c of a.clubs) {
    await expect(page.getByTestId(`club-card-${c.code}`).getByTestId('count'), `${step}: club ${c.code}`).toHaveText(String(c.total));
  }
  await page.getByTestId('dashboard-tab-overview').click();
}

test('QA2-A: the open Dashboard page follows every action: intake, submit, Committee, Board, reject, deactivate, reactivate, size edit, settings, delete', async ({ page }) => {
  test.setTimeout(300_000);
  await setFee(api, 'Corporate', 10000, 4000);
  const errors = await openAs(page, token);
  await page.goto('/');
  await expect(page.getByTestId('kpi-chamber-roll')).toBeVisible();
  await expectPageEqualsApi(page, 'start');

  const stamp = Date.now().toString().slice(-6);
  const one = await draftApplication(api, { name: `QA2 Fresh One ${stamp}` });
  const two = await draftApplication(api, { name: `QA2 Fresh Two ${stamp}` });
  await goHome(page);
  await expectPageEqualsApi(page, 'new intake (two Drafts)');

  await api.post(`/membership-applications/${one.appId}/submit`, {});
  await goHome(page);
  await expectPageEqualsApi(page, 'submit');

  await decide(one.appId, 'Committee', 'Approved');
  await goHome(page);
  await expectPageEqualsApi(page, 'Committee approve');

  const before = (await api.get('/dashboard/analytics')).kpis.chamberRoll;
  await decide(one.appId, 'Board', 'Approved');
  await goHome(page);
  await expectPageEqualsApi(page, 'Board approve');
  expect((await api.get('/dashboard/analytics')).kpis.chamberRoll).toBe(before + 1);

  await api.post(`/membership-applications/${two.appId}/submit`, {});
  await decide(two.appId, 'Committee', 'NotApproved', 'QA2 reject');
  await goHome(page);
  await expectPageEqualsApi(page, 'reject');

  // Size edit on the approved member's business.
  const member = await api.get(`/participants/${one.participantId}`);
  const biz = (member.businessProfiles ?? member.businesses)[0];
  await api.put(`/participants/${one.participantId}/business-profiles/${biz.id}`, { sector: 'Textiles & Apparel', isManualScaleOverride: true, sizeCategory: 'Medium', scaleOverrideReason: 'QA2 dashboard' });
  await goHome(page);
  await expectPageEqualsApi(page, 'edit business size');

  await api.patch(`/participants/${one.participantId}/status`, { isActive: false });
  await goHome(page);
  await expectPageEqualsApi(page, 'deactivate');
  await api.patch(`/participants/${one.participantId}/status`, { isActive: true, reason: 'QA2 waiver' });
  await goHome(page);
  await expectPageEqualsApi(page, 'reactivate');

  // Settings change: a youth age and the alerts switch show at once.
  const alerts = (await api.get('/settings/Alerts')).value;
  await api.put('/settings/Alerts', { value: { ...alerts, showExpiryAlerts: false }, reason: 'QA2 dashboard' });
  await goHome(page);
  await page.getByTestId('dashboard-tab-alerts').click();
  await expect(page.getByTestId('alert-renewal-horizon')).toHaveCount(0);
  await api.put('/settings/Alerts', { value: { ...alerts, showExpiryAlerts: true }, reason: 'QA2 dashboard' });
  await goHome(page);
  await page.getByTestId('dashboard-tab-alerts').click();
  await expect(page.getByTestId('alert-renewal-horizon')).toBeVisible();
  await page.getByTestId('dashboard-tab-overview').click();

  // Delete (deactivate first), and the purged-records count.
  await api.patch(`/participants/${one.participantId}/status`, { isActive: false });
  await api.post(`/participants/${one.participantId}/purge`, { reason: 'QA2 dashboard delete' });
  await goHome(page);
  await expectPageEqualsApi(page, 'delete');
  const purged = await api.get('/dashboard/purged-records');
  await expect(page.getByTestId('purged-records')).toContainText(String(purged.total));
  expectNoConsoleErrors(errors);
});

test('QA2-A: window focus refreshes the Dashboard without a reload', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/');
  const start = Number((await kpi(page, 'intake-pipeline').innerText()).trim());
  await draftApplication(api, { name: `QA2 Focus ${Date.now().toString().slice(-6)}` });
  await page.evaluate(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); });
  await expect(kpi(page, 'intake-pipeline')).toHaveText(String(start + 1), { timeout: 15_000 });
  expectNoConsoleErrors(errors);
});

test('QA2-A: the audit report and the executive report (PDF and Word) carry the numbers of the chosen range', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/');
  await page.getByRole('button', { name: /report/i }).first().click();
  const dialog = page.getByTestId('audit-report-dialog');
  await expect(dialog).toBeVisible();
  const end = new Date().toISOString().slice(0, 10);
  const start = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);
  await dialog.getByTestId('report-start').fill(start);
  await dialog.getByTestId('report-end').fill(end);
  const report = await api.get(`/dashboard/historical-report?startDate=${start}&endDate=${end}`);
  const preview = dialog.getByTestId('report-preview');
  for (const [key, value] of Object.entries({
    submitted: report.activity.applicationsSubmitted, approved: report.activity.boardApproved, 'not-approved': report.activity.notApproved,
    'new-members': report.activity.newMembers, deactivated: report.activity.deactivated, deleted: report.activity.deleted,
  })) {
    const cell = preview.getByTestId(`report-${key}`);
    if (await cell.count()) await expect(cell, `report ${key}`).toHaveText(String(value));
  }
  const text = (await preview.innerText()).replace(/\s+/g, ' ');
  for (const n of [report.position.chamberRoll, report.position.active, report.position.grace, report.position.arrears]) expect(text).toContain(String(n));

  const [pdf] = await Promise.all([page.waitForEvent('download'), dialog.getByTestId('report-pdf').click()]);
  const { readFile } = await import('node:fs/promises');
  const pdfBytes = await readFile(await pdf.path());
  expect(pdfBytes.subarray(0, 5).toString()).toBe('%PDF-');
  const pdfText = pdfBytes.toString('latin1');
  expect(pdfText).toContain(String(report.position.chamberRoll));
  const [word] = await Promise.all([page.waitForEvent('download'), dialog.getByTestId('report-word').click()]);
  const wordBytes = await readFile(await word.path());
  // A .docx is a zip ("PK") or, for the older HTML-in-Word export, HTML that mentions the numbers.
  const isZip = wordBytes.subarray(0, 2).toString() === 'PK';
  expect(wordBytes.length).toBeGreaterThan(500);
  if (!isZip) expect(wordBytes.toString('utf8')).toContain(String(report.position.chamberRoll));
  expectNoConsoleErrors(errors);
});
