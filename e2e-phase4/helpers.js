import { expect } from '@playwright/test';

export const API = process.env.E2E_API_URL || 'http://localhost:5100/api';
export const ADMIN_USER = process.env.E2E_ADMIN_USER || 'admin';
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'E2e-Phase4-Admin!';
export const FIRST_LOGIN_PASSWORD = 'Scci@FirstLogin-2026';
export const YEAR = new Date().getFullYear();

export async function login(request, password = ADMIN_PASSWORD) {
  const r = await request.post(`${API}/auth/login`, { data: { username: ADMIN_USER, password } });
  if (!r.ok()) return null;
  return (await r.json()).token;
}

export function apiClient(request, token) {
  const call = async (method, path, data) => {
    const res = await request[method](`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, data });
    const body = await res.json().catch(() => null);
    if (!res.ok()) throw new Error(`${method.toUpperCase()} ${path} -> ${res.status()} ${JSON.stringify(body)}`);
    return body;
  };
  return {
    get: (p) => call('get', p),
    post: (p, d) => call('post', p, d ?? {}),
    put: (p, d) => call('put', p, d ?? {}),
    patch: (p, d) => call('patch', p, d ?? {}),
    del: (p) => call('delete', p),
  };
}

// Smallest valid files the API accepts (P4c-1: PDF, PNG or JPG up to 10 MB).
export const PDF_DATA_URL = 'data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK';
export const PDF = Buffer.from('JVBERi0xLjQKJSVFT0YK', 'base64');
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const rnd = () => Math.floor(100000 + Math.random() * 899999);
export const randomNic = () => `${Math.floor(100000000 + Math.random() * 899999999)}V`;

/** A Draft application. complete: meets every eligibility rule. */
export async function draftApplication(api, { category = 'Corporate', complete = true, name = `E2E Co ${rnd()}` } = {}) {
  const org = await api.post('/participants/organisations', {
    entityType: category === 'Corporate' ? 'Organisation' : 'Association',
    registrationNo: `PV ${rnd()}`, registeredName: name, displayName: name, mobile: '0771234567',
    district: complete ? 'Ratnapura' : 'Colombo',
  });
  if (complete) {
    await api.put(`/participants/${org.id}`, { district: 'Ratnapura' });
    await api.post(`/participants/${org.id}/business-profiles`, {
      businessName: `${name} Trading`, businessRegistrationNo: `PV ${rnd()}`, registrationDate: '2018-06-01', isPrimary: true,
      brDocumentUrl: PDF_DATA_URL, brDocumentName: 'br-certificate.pdf', // P4c-1: every business needs its BR certificate
    });
  }
  const app = await api.post('/membership-applications', { participantId: org.id, categoryApplied: category });
  if (complete) {
    for (const reason of ['Business networking', 'Policy advocacy', 'Training programmes']) {
      await api.post(`/membership-applications/${app.id}/reasons`, { reason });
    }
    await api.post(`/membership-applications/${app.id}/proposer`, { proposerMembershipNo: 'SCCI-M-2020-0001', proposerName: 'Proposer One' });
  }
  return { appId: app.id, participantId: org.id, name };
}

/** Release 1.1: attaches the profile photo and NIC copy an individual needs before "Eligible" can be recorded. */
export async function attachMandatory(api, appId) {
  const app = await api.get(`/membership-applications/${appId}`);
  const missing = new Set((app.checklist ?? []).filter((i) => !i.ok).map((i) => i.key));
  if (missing.has('photo')) await api.put(`/participants/${app.participantId}/photo`, { photoUrl: `data:image/png;base64,${PNG.toString('base64')}`, photoName: 'photo.png' });
  if (missing.has('identity')) await api.post(`/participants/${app.participantId}/documents`, { label: 'NIC copy', fileName: 'nic-copy.pdf', fileData: PDF_DATA_URL });
}

/** Records "Eligible" for a submitted application, so the Committee decides next. */
export async function screen(api, appId) {
  await attachMandatory(api, appId);
  return api.post(`/membership-applications/${appId}/decision`, { stage: 'Eligibility', decision: 'Approved', meetingNo: 'E2E', overrideReason: 'E2E screening' });
}

/** The nominee an existing individual member is saved with. */
export const NOMINEE = { nomineeName: 'Kamala Perera', nomineeRelationship: 'Mother', nomineeContact: '0712223334' };

export async function fillNominee(page) {
  const section = page.getByTestId('nominee-section');
  await section.getByLabel(/^Nominee name/).fill(NOMINEE.nomineeName);
  await section.getByLabel(/^Relationship/).fill(NOMINEE.nomineeRelationship);
  await section.getByLabel(/^Contact number/).fill(NOMINEE.nomineeContact);
}

/** No bill is created automatically: adds fees the way the ledger's "Add fee" does (amount from the Fees screen). */
export async function addFees(api, memberId, types = ['EntranceFee', 'AnnualFee']) {
  const added = [];
  for (const type of types) added.push(await api.post(`/members/${memberId}/fees`, { type, year: YEAR }));
  return added;
}

export const approvalRecord = () => ({
  approvedBy: 'Board of Directors', approverName: 'E2E Approver', approverPosition: 'President',
  approvalDate: new Date().toISOString().slice(0, 10), meetingNo: 'BD-E2E',
});

/** Sets one line of the Fees screen (a main category or a club), in last year, next year and (last) this year. */
export async function setFee(api, code, entranceFee, yearlyFee) {
  const { years } = await api.get('/fees');
  let saved = null;
  for (const year of [YEAR - 1, YEAR + 1, YEAR]) {
    if (!years.includes(year)) await api.post('/fees/years', { year, reason: 'E2E fee year', approval: approvalRecord() });
    saved = await api.put(`/fees/${code}`, {
      entranceFee: entranceFee ?? 0, yearlyFee: code === 'LifeMember' ? null : (yearlyFee ?? 0),
      year, reason: 'E2E amounts', approval: approvalRecord(),
    });
  }
  return saved;
}

/** Fills the approval record that the Fees dialogs ask for when an amount changes. */
export async function fillFeeApproval(dialog, reason) {
  await dialog.getByLabel(/^Approved by/).selectOption('Board of Directors');
  await dialog.getByLabel(/^Approver.s name/).fill('E2E Approver');
  await dialog.getByLabel(/^Approver.s position/).fill('President');
  await setDate(dialog.getByLabel(/^Approval date/), '2026-12-01');
  await dialog.getByLabel(/^Reason/).fill(reason);
}

export async function feeLine(api, code) {
  return (await api.get('/fees')).lines.find((l) => l.code === code);
}

/** Signs the page in with a token planted before any app code runs, and records console errors. */
export async function openAs(page, token) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.addInitScript((t) => localStorage.setItem('scci_membership_token', t), token);
  return errors;
}

export function expectNoConsoleErrors(errors) {
  expect(errors, `console errors:\n${errors.join('\n')}`).toEqual([]);
}

// ---- Dashboard paging ----

/**
 * Turns the "Applications Awaiting Administrative Decision" table to the page that lists `name` (it shows 5 rows at a
 * time, longest waiting first). When the name is not listed every page has been looked at, so toHaveCount(0) is true.
 */
export async function showAwaitingRow(page, name) {
  const widget = page.getByTestId('recent-applications');
  const row = widget.getByTestId('awaiting-row').filter({ hasText: name });
  await expect(widget.getByTestId('awaiting-row').first().or(widget.getByTestId('dashboard-empty'))).toBeVisible();
  const size = widget.getByLabel('Per page');
  if (!(await size.count())) return row;
  await size.selectOption('20');
  const next = widget.getByRole('button', { name: 'Next page' });
  for (;;) {
    await expect(widget.locator('[aria-busy="false"]')).toBeVisible();
    if ((await row.count()) || (await next.getAttribute('aria-disabled')) === 'true') return row;
    await next.click();
  }
}

// ---- Reports (R1 redesign): shared dialog helpers ----

/** Waits until the report dialog's preview is the finished file (PDF page view, Excel sheet view or the Word notice). */
export async function reportReady(page) {
  await page.getByTestId('report-dialog').waitFor();
  await page.waitForFunction(
    () =>
      !document.querySelector('[data-testid=report-preview-loading]') &&
      (document.querySelector('[data-testid=report-page-indicator]') ||
        document.querySelector('[data-testid=report-xlsx-preview]') ||
        document.querySelector('[data-testid=report-doc-notice]') ||
        document.querySelector('[data-testid=report-preview-error]') ||
        document.querySelector('[data-testid=report-preview-empty]')),
    null,
    { timeout: 90_000 },
  );
  await page.waitForTimeout(700); // the debounce may still be about to rebuild after an option change
  await page.waitForFunction(() => !document.querySelector('[data-testid=report-preview-loading]'), null, { timeout: 90_000 });
}

/** Opens a report dialog from its button, applies the optional steps, and returns the downloaded file bytes + name. */
export async function downloadReport(page, buttonTestId, { format, steps = [] } = {}) {
  await page.getByTestId(buttonTestId).first().click();
  await page.getByTestId('report-dialog').waitFor();
  if (format) await page.getByTestId(`report-format-${format}`).check();
  await reportReady(page);
  for (const step of steps) {
    await step(page);
    await reportReady(page);
  }
  await expect(page.getByTestId('report-download')).toBeEnabled();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('report-download').click()]);
  const { readFile } = await import('node:fs/promises');
  const result = { bytes: await readFile(await dl.path()), name: dl.suggestedFilename() };
  await page.getByTestId('report-close').click();
  await page.getByTestId('report-dialog').waitFor({ state: 'hidden' });
  return result;
}

/** Text layer of a PDF, one string per page (what a person can select and search). */
export async function pdfPages(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: false, disableFontFace: true, verbosity: 0 });
  const doc = await task.promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const content = await (await doc.getPage(i)).getTextContent();
    pages.push(content.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim());
  }
  await task.destroy();
  return pages;
}

/**
 * Types a date into the app's DatePicker and leaves the field. `target` is a locator, or the field's label on `page`.
 * The date is DD/MM/YYYY (an ISO date is accepted and converted).
 */
export async function setDate(pageOrField, targetOrDate, maybeDate) {
  const direct = maybeDate === undefined;
  const target = direct ? pageOrField : targetOrDate;
  const field = typeof target === 'string' ? pageOrField.getByLabel(target) : target;
  const date = direct ? targetOrDate : maybeDate;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const text = iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : date;
  await field.fill(text);
  await field.press('Tab');
}
