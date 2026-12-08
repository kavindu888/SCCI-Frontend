import { test, expect } from '@playwright/test';
import { apiClient, downloadReport, expectNoConsoleErrors, login, openAs, pdfPages, reportReady } from './helpers.js';

// R1 reports redesign: every report is built in the browser (jsPDF / ExcelJS) from the same API data the pages read.
// These tests read the REAL downloaded files: PDF text layer + drawing operators (pdf.js), Excel structure (ExcelJS).
// Run on the throwaway database (E2E_SEED=full gives every report something to show).

let api;
let token;
let chamber;
let signatories;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  chamber = (await api.get('/settings/Chamber')).value;
  signatories = (await api.get('/settings/Signatories')).value;
});

test.afterAll(async () => {
  await api.put('/settings/Chamber', { value: chamber, reason: 'R1 reports e2e: restore' });
  await api.put('/settings/Signatories', { value: signatories, reason: 'R1 reports e2e: restore' });
});

const PLACEHOLDERS = /lorem ipsum|placeholder|\bsample\b|your name here|xxx@|example\.com|\+94 ?11 ?2\d{6}|info@scci/i;

/** Colour operands of every fill/stroke op in the PDF: [r,g,b] arrays (0..255). */
async function pdfColours(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: false, disableFontFace: true, verbosity: 0 });
  const doc = await task.promise;
  const { OPS } = pdfjs;
  const out = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const ops = await (await doc.getPage(i)).getOperatorList();
    ops.fnArray.forEach((fn, k) => {
      if (fn === OPS.setFillRGBColor || fn === OPS.setStrokeRGBColor) {
        const a = ops.argsArray[k];
        // pdf.js reports either [r,g,b] or a single '#rrggbb' string
        out.push(typeof a[0] === 'string' ? [1, 3, 5].map((j) => parseInt(a[0].slice(j, j + 2), 16)) : a);
      }
    });
  }
  await task.destroy();
  return out;
}
const isGrey = (c) => c[0] === c[1] && c[1] === c[2];
const loadWorkbook = async (bytes) => {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(bytes);
  return wb;
};
const bwStep = async (page) => page.getByTestId('report-mode-bw').check();

test('R1-1: Dashboard report: only the ticked tabs, page per tab, API numbers, "Page X of Y", no Type 3 fonts, logo, no placeholders', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/');
  const a = await api.get('/dashboard/analytics');
  const { bytes } = await downloadReport(page, 'dashboard-report-button', {
    steps: [
      async (p) => {
        await p.getByTestId('report-select-all').uncheck();
        await p.getByTestId('report-section-overview').check();
        await p.getByTestId('report-section-alerts').check();
      },
    ],
  });
  const pages = await pdfPages(bytes);
  const text = pages.join(' ');
  expect(text.toLowerCase()).toContain('overview & kpis');
  expect(text).toContain('Alerts & Renewals');
  expect(text).not.toContain('Sectors & Enterprise Scale');
  expect(text).not.toContain('Wings & Gender Split');
  expect(text).toContain('TAB 1 OF 2');
  expect(text).toContain('TAB 2 OF 2');
  expect(pages.length).toBeGreaterThanOrEqual(2);
  for (const n of [a.kpis.chamberRoll, a.kpis.intakePipeline]) expect(text).toContain(String(n));
  pages.forEach((t, i) => expect(t, `footer on page ${i + 1}`).toContain(`Page ${i + 1} of ${pages.length}`));
  expect(text).toContain('Confidential');
  expect(text).toContain('|');
  expect(text).not.toContain('�');
  expect(text).not.toMatch(PLACEHOLDERS);
  expect(text).not.toMatch(/SCCI-APP/);
  const raw = bytes.toString('latin1');
  expect(raw).not.toContain('/Subtype /Type3'); // embedded static TrueType only
  expect(raw).toMatch(/CIDFontType2|TrueType/);
  expect(raw).toMatch(/\/Subtype \/Image/); // the real logo
  expectNoConsoleErrors(errors);
});

test('R1-2: Black & white is greyscale only; a colour switch right after it is not overwritten by the earlier build', async ({ page }) => {
  await openAs(page, token);
  await page.goto('/');
  const bw = await downloadReport(page, 'dashboard-report-button', { steps: [bwStep] });
  const bwColours = await pdfColours(bw.bytes);
  expect(bwColours.length).toBeGreaterThan(20);
  expect(bwColours.filter((c) => !isGrey(c)), 'non-grey colour operands in the B&W PDF').toEqual([]);

  // flip B&W then Colour quickly: the final preview/download must be the Colour build (stale response ignored)
  await page.reload();
  await page.getByTestId('dashboard-report-button').first().click();
  await reportReady(page);
  await page.getByTestId('report-mode-bw').check();
  await page.getByTestId('report-mode-colour').check();
  await reportReady(page);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('report-download').click()]);
  const { readFile } = await import('node:fs/promises');
  const colours = await pdfColours(await readFile(await dl.path()));
  expect(colours.some((c) => !isGrey(c)), 'colour build has brand colours').toBe(true);
});

test('R1-3: Dossier: ticked sections only, Request No. / Member No., real text layer (member number, dates, slash, pipe)', async ({ page }) => {
  const errors = await openAs(page, token);
  const members = await api.get('/participants?pageSize=50&status=active');
  const m = members.items.find((p) => p.member?.membershipNo) || members.items[0];
  await page.goto(`/participants/${m.id}`);
  const only = await downloadReport(page, 'dossier-report-button', {
    steps: [
      async (p) => {
        await p.getByTestId('report-select-all').uncheck();
        await p.getByTestId('report-section-membership').check();
      },
    ],
  });
  const t1 = (await pdfPages(only.bytes)).join(' ');
  expect(t1).toContain('Membership');
  expect(t1).not.toContain('Audit trail (change history)');
  expect(t1).not.toContain('Application stage history');
  expect(t1).not.toContain('Payment ledger log');
  const all = await downloadReport(page, 'dossier-report-button');
  const pages = await pdfPages(all.bytes);
  const t2 = pages.join(' ');
  expect(t2).toContain(m.displayName);
  if (m.member?.membershipNo) expect(t2).toContain(m.member.membershipNo);
  expect(t2).toMatch(/SCCI-M-\d{4}-\d{4}|SCCI-A-\d{4}-\d{4}/);
  expect(t2).toContain('Request No.');
  expect(t2).not.toMatch(/SCCI-APP/);
  expect(t2).toMatch(/\d{2}\/\d{2}\/\d{4}/);
  expect(t2).not.toMatch(/ \/ \s*$/m);
  expect(t2).not.toContain('�');
  expect(t2).not.toMatch(PLACEHOLDERS);
  pages.forEach((t, i) => expect(t).toContain(`Page ${i + 1} of ${pages.length}`));
  expectNoConsoleErrors(errors);
});

test('R1-4: Signature and seal: names under lines, two "Authorised signatory" lines and a blank seal circle when none are configured', async ({ page }) => {
  const sig = structuredClone(signatories);
  sig.signatories = sig.signatories.map((s) => ({ ...s, name: '', title: '', signature: '' }));
  sig.seal = '';
  await api.put('/settings/Signatories', { value: sig, reason: 'R1 reports e2e: no signatories' });
  await openAs(page, token);
  await page.goto('/');
  const empty = (await pdfPages((await downloadReport(page, 'dashboard-report-button')).bytes)).join(' ');
  expect((empty.match(/Authorised signatory/g) || []).length).toBeGreaterThanOrEqual(2);
  expect(empty).toContain('Official seal');

  const named = structuredClone(sig);
  named.signatories[0] = { ...named.signatories[0], name: 'R. Tester', title: 'President' };
  await api.put('/settings/Signatories', { value: named, reason: 'R1 reports e2e: one signatory' });
  await page.reload();
  const withName = (await pdfPages((await downloadReport(page, 'dashboard-report-button')).bytes)).join(' ');
  expect(withName).toContain('R. Tester');
  expect(withName).toContain('President');
});

test('R1-5: Letterhead lines come from Chamber settings only: nothing hard-coded, nothing placeholder when empty', async ({ page }) => {
  await api.put('/settings/Chamber', { value: { ...chamber, name: 'R1 Test Chamber', headOffice: '', hotline: '', email: '', website: '', legalStatus: '' }, reason: 'R1 reports e2e' });
  await openAs(page, token);
  await page.goto('/');
  const bare = (await pdfPages((await downloadReport(page, 'dashboard-report-button')).bytes)).join(' ');
  expect(bare.toLowerCase()).toContain('r1 test chamber');
  expect(bare).not.toMatch(/Hotline:|Email:|Web:/);
  expect(bare).not.toMatch(PLACEHOLDERS);
  await api.put('/settings/Chamber', { value: { ...chamber, name: 'R1 Test Chamber', headOffice: '9 Report Road, Testville', hotline: '011 555 0100', email: 'office@r1test.invalid', website: 'https://r1test.invalid' }, reason: 'R1 reports e2e' });
  await page.reload();
  const full = (await pdfPages((await downloadReport(page, 'dashboard-report-button')).bytes)).join(' ');
  for (const v of ['9 Report Road, Testville', '011 555 0100', 'office@r1test.invalid']) expect(full).toContain(v);
});

test('R1-6: Applications Excel: structure (Summary + Details), logo on every sheet, typed cells, filter, frozen header, print setup, row count = API', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/participants');
  const { bytes, name } = await downloadReport(page, 'applications-report-button', { format: 'xlsx' });
  expect(name).toMatch(/^SCCI_Applications_Report_\d{4}-\d{2}-\d{2}\.xlsx$/);
  const wb = await loadWorkbook(bytes);
  expect(wb.worksheets.map((w) => w.name)).toEqual(['Summary', 'Details']);
  const api1 = await api.get('/participants?page=1&pageSize=5000&status=active');
  for (const ws of wb.worksheets) {
    expect(ws.getImages().length, `${ws.name}: logo`).toBeGreaterThanOrEqual(1);
    expect(ws.pageSetup.orientation).toBe('landscape');
    expect(ws.pageSetup.fitToWidth).toBe(1);
    expect(ws.headerFooter.oddFooter).toBe('&LSCCI | Applications Report&CPage &P of &N&RConfidential');
    expect(ws.views[0].showGridLines).toBe(false);
  }
  const d = wb.getWorksheet('Details');
  expect(d.views[0].state).toBe('frozen');
  expect(d.pageSetup.printTitlesRow).toBeTruthy();
  const headerRow = d.views[0].ySplit;
  expect(d.autoFilter).toBeTruthy();
  expect(d.rowCount - headerRow).toBe(api1.total);
  let dates = 0;
  d.eachRow((row, n) => { if (n > headerRow) row.eachCell((c) => { if (c.value instanceof Date) dates += 1; }); });
  expect(dates).toBeGreaterThan(0);
  let text = '';
  wb.eachSheet((ws) => ws.eachRow((r) => r.eachCell((c) => { text += ` ${c.value}`; })));
  expect(text).not.toMatch(PLACEHOLDERS);
  expect(text).not.toMatch(/SCCI-APP/);
  expectNoConsoleErrors(errors);
});

test('R1-7: Club Excel: Summary counts equal the dashboard analytics and the Wing Directory header; one Members sheet per club', async ({ page }) => {
  await openAs(page, token);
  await page.goto('/wings/YouthBusinessClub');
  const a = await api.get('/dashboard/analytics');
  const youth = a.clubs.find((c) => c.name?.toLowerCase().includes('youth'));
  const { bytes } = await downloadReport(page, 'club-report-button', { format: 'xlsx' });
  const wb = await loadWorkbook(bytes);
  expect(wb.worksheets.length).toBe(2);
  const s = wb.getWorksheet('Summary');
  let enrolled = null;
  s.eachRow((row) => {
    if (String(row.getCell(1).value).toLowerCase().includes('youth') && typeof row.getCell(2).value === 'number') enrolled = row.getCell(2).value;
  });
  expect(enrolled).toBe(youth.total);
  for (const ws of wb.worksheets) expect(ws.getImages().length).toBeGreaterThanOrEqual(1);
});

test('R1-8: Dashboard Excel: Summary + one sheet per tab, authorisation block on Summary, B&W header is dark grey', async ({ page }) => {
  await openAs(page, token);
  await page.goto('/');
  const { bytes } = await downloadReport(page, 'dashboard-report-button', { format: 'xlsx', steps: [bwStep] });
  const wb = await loadWorkbook(bytes);
  expect(wb.worksheets.map((w) => w.name)).toEqual(['Summary', 'Overview and KPIs', 'Sectors and Enterprise Scale', 'Wings and Gender Split', 'Alerts and Renewals', 'Official Blank Templates']);
  let sum = '';
  wb.getWorksheet('Summary').eachRow((r) => r.eachCell((c) => { sum += ` ${c.value}`; }));
  expect(sum).toContain('Authorised by');
  const fills = new Set();
  wb.eachSheet((ws) => ws.eachRow((r) => r.eachCell((c) => { const f = c.fill?.fgColor?.argb; if (f) fills.add(f); })));
  for (const f of fills) expect(f.slice(2, 4) === f.slice(4, 6) && f.slice(4, 6) === f.slice(6, 8), `grey fill ${f}`).toBe(true);
});

test('R1-9: the print fallback hides the app chrome (sidebar, header, buttons)', async ({ page }) => {
  await openAs(page, token);
  await page.goto('/participants');
  await expect(page.getByTestId('applications-report-button')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('aside').first()).toBeHidden();
  await expect(page.getByTestId('applications-report-button')).toBeHidden();
});
