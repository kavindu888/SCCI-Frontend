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

export async function setFee(api, category, entranceFee, annualFee, year = YEAR) {
  const billed = await api.get('/admin/settings/fees/billed');
  if (billed.some((b) => b.category === category && b.year === year)) return; // BR-008: already final
  await api.put('/admin/settings/fees', {
    schedules: [{ category, year, entranceFee, annualFee, isActive: true, billingTenure: 'Annual', feeGroup: 'Category' }],
  });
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
