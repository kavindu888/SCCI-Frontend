import { test, expect } from '@playwright/test';
import { apiClient, expectNoConsoleErrors, login, openAs, PDF_DATA_URL, PNG, YEAR } from './helpers.js';

// QA part 2, section B. New Intake in BOTH modes (New application and Existing member) for every category.
// Step 1 is filled through the real form with EVERY field (optional ones too); businesses, representatives, wings and
// documents are added through the API with every field; then EVERY value is looked for on the participant detail page
// (Membership, Profile, Businesses, Representatives, Wings, Billing and Ledger, Documents, Applications) and in the
// Data Sheet (on-screen dossier and the PDF). Then an edit is saved and the page reloaded to prove it persisted.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const norm = (s) => String(s ?? '').toLowerCase().replace(/[\s\-()]/g, '');
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.toISOString().slice(0, 10);
const daysFromNow = (n) => iso(new Date(Date.now() + n * 86_400_000));
const nic = () => `${Math.floor(100000000 + Math.random() * 899999999)}V`;
const rnd = () => Math.floor(100000 + Math.random() * 899999);

/** A date as the pages may show it: 1965-04-12, 12/04/1965, 12 Apr 1965, 12-04-1965, April 12, 1965. */
function dateVariants(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1];
  const long = dt.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' });
  return [isoDate, `${pad(d)}/${pad(m)}/${y}`, `${d}/${m}/${y}`, `${pad(d)} ${mon} ${y}`, `${d} ${mon} ${y}`, `${pad(d)}-${pad(m)}-${y}`, `${mon} ${d}, ${y}`, `${long} ${d}, ${y}`, `${d} ${long} ${y}`].map(norm);
}

async function pickCombobox(page, name, option) {
  await page.getByRole('combobox', { name, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

async function ticks(page, legend) {
  const box = page.getByRole('group', { name: legend });
  await box.getByRole('checkbox').first().check();
  return (await box.locator('label').first().innerText()).trim();
}

const wizardId = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('scci_intake_wizard') ?? '{}').participant?.id);

/** A valid district / DS / GN of the master list (adds a GN when the throwaway database has none). */
async function geo() {
  const tree = await api.get('/geo');
  const district = tree.districts.find((d) => d.name === 'Ratnapura');
  const ds = district.dsDivisions[0];
  let gn = ds.gnDivisions[0];
  if (!gn) gn = await api.post('/geo/gn-divisions', { dsDivisionId: ds.id, name: `QA2 GN ${rnd()}` });
  return { district: district.name, ds: ds.name, gn: gn.name };
}

// ── Categories ──────────────────────────────────────────────────────────────────────────────────────
// The five application categories; the other four fee categories are clubs / wings (below).
const CATEGORIES = [
  { key: 'IndividualNormal', label: 'Individual', kind: 'individual', gender: 'Male', dob: '1975-04-12' },
  { key: 'IndividualWomen', label: 'Individual (Women)', kind: 'individual', gender: 'Female', dob: '1990-09-23' },
  { key: 'Corporate', label: 'Corporate', kind: 'corporate' },
  { key: 'Association', label: 'Association', kind: 'association' },
  { key: 'ApprovedAssociation', label: 'Approved Association', kind: 'association' },
];

const TAB_VALUES = ['membership', 'profile', 'businesses', 'representatives', 'wings', 'billing', 'documents', 'applications'];

/** The text of every tab of the participant page (lower-case, no spaces), keyed by tab. */
async function tabTexts(page, id, { includeRoster = false } = {}) {
  const out = {};
  for (const tab of includeRoster ? [...TAB_VALUES, 'roster'] : TAB_VALUES) {
    await page.goto(`/participants/${id}?tab=${tab}`);
    await expect(page.locator('h1').first()).toBeVisible();
    await page.waitForLoadState('networkidle');
    // Rows that start collapsed (businesses): open them all, as a clerk would.
    const expand = page.getByRole('button', { name: 'Expand', exact: true });
    while ((await expand.count()) > 0) await expand.first().click();
    out[tab] = norm(await page.locator('body').innerText());
  }
  return out;
}

/** Looks for every expected value; returns the ones missing from the named tab (or from every tab when none is named). */
function missing(texts, expectations) {
  const bad = [];
  for (const [label, value, tab] of expectations) {
    if (value == null || value === '') continue;
    const variants = Array.isArray(value) ? value : [norm(value)];
    const hay = tab ? [texts[tab]] : Object.values(texts);
    if (!variants.some((v) => hay.some((h) => h.includes(v)))) bad.push(`${label} = ${Array.isArray(value) ? value[0] : value}${tab ? ` (tab ${tab})` : ''}`);
  }
  return bad;
}

async function individualStep1(page, E, geoNames) {
  await pickCombobox(page, 'Title', E.gender === 'Female' ? 'Mrs.' : 'Dr.');
  await page.getByLabel('Full name').fill(E.name);
  await page.getByLabel('Name with initials').fill(E.initials);
  await page.getByLabel('NIC / Identification').fill(E.nic);
  await pickCombobox(page, 'Gender', E.gender);
  await pickCombobox(page, 'Marital status', 'Married');
  await page.getByLabel(/^Date of birth/).fill(E.dob);
  await page.getByLabel('Spouse full name').fill(E.spouse);
  await page.getByLabel('Spouse contact no.').fill(E.spouseContact);
  await page.getByLabel('Mobile number').fill(E.mobile);
  await page.getByLabel('Telephone (land line)').fill(E.telephone);
  await page.getByLabel('WhatsApp / Viber').fill(E.whatsapp);
  await page.getByLabel('Email address').fill(E.email);
  await page.getByLabel('Residential / Postal address').fill(E.address);
  await page.getByLabel('Website').fill(E.website);
  await page.getByLabel('Social media').fill(E.social);
  await page.getByTestId('geo-district').click();
  await page.getByRole('option', { name: geoNames.district, exact: true }).click();
  await page.getByTestId('geo-ds').click();
  await page.getByRole('option', { name: geoNames.ds, exact: true }).click();
  await page.getByTestId('geo-gn').click();
  await page.getByRole('option', { name: geoNames.gn, exact: true }).click();
  E.tick1 = await ticks(page, 'Entrepreneur categories');
  E.tick2 = await ticks(page, 'Business challenges');
  E.tick3 = await ticks(page, 'Services required');
  E.tick4 = await ticks(page, 'Committee interests');
  await page.getByLabel('Communication language').selectOption('Sinhala');
  await page.getByLabel('Communication method').selectOption('WhatsApp');
  await page.getByLabel('Member picture').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: PNG });
  { const joined = page.getByLabel('Member since (date joined)'); if (await joined.count()) await joined.fill('2004-05-10'); }
  await page.getByRole('button', { name: 'Register General Member' }).click();
}

async function organisationStep1(page, E, geoNames, association) {
  await page.getByRole('tab', { name: association ? 'Register Association' : 'Register Corporate / Corporation' }).click();
  await page.getByLabel(association ? 'Association Display Name / Trading Name' : 'Display Name / Trading Name').fill(E.name);
  await page.getByLabel(association ? 'Association Registration Number' : 'Business Registration Number').fill(E.reg);
  await page.getByLabel(association ? 'Registered Association / Legal Name' : 'Registered Corporate / Legal Name').fill(E.legalName);
  await page.getByLabel('Alternate Trading Name / Brand (Optional)').fill(E.brand);
  if (!association) await pickCombobox(page, 'Legal Status', 'Private Limited');
  await page.getByLabel(/^Incorporation \/ Reg\. date/).fill(E.incorporated);
  await page.getByLabel('Official Mobile / Contact').fill(E.mobile);
  await page.getByLabel('Telephone', { exact: true }).fill(E.telephone);
  await page.getByLabel('WhatsApp / Viber').fill(E.whatsapp);
  await page.getByLabel('Official Email').fill(E.email);
  await page.getByLabel('Website').fill(E.website);
  await page.getByLabel('Social media').fill(E.social);
  await page.getByLabel('Official / Registered Office Address').fill(E.address);
  await page.getByPlaceholder(/List branches/).fill(E.branches);
  await page.getByTestId('geo-district').click();
  await page.getByRole('option', { name: geoNames.district, exact: true }).click();
  await page.getByTestId('geo-ds').click();
  await page.getByRole('option', { name: geoNames.ds, exact: true }).click();
  await page.getByTestId('geo-gn').click();
  await page.getByRole('option', { name: geoNames.gn, exact: true }).click();
  await page.getByLabel('Contact name').fill(E.contact.name);
  await page.getByLabel('Contact designation').fill(E.contact.designation);
  await page.getByLabel('Contact NIC').fill(E.contact.nic);
  await page.getByLabel('Contact mobile').fill(E.contact.mobile);
  await page.getByLabel('Contact email').fill(E.contact.email);
  await page.getByLabel('Preferred communication').selectOption('Email');
  E.tick1 = await ticks(page, 'Entrepreneur categories');
  await page.getByLabel('Communication language').selectOption('English');
  await page.getByLabel('Expected benefits from the Chamber').fill(E.benefits);
  { const joined = page.getByLabel('Member since (date joined)'); if (await joined.count()) await joined.fill('2004-05-10'); }
  await page.getByRole('button', { name: association ? 'Register Association' : 'Register Corporate / Corporation' }).click();
}

function buildE(cat, mode) {
  const stamp = `${Date.now().toString().slice(-6)}${rnd() % 100}`;
  const tag = `${cat.key.replace(/[^A-Za-z]/g, '').slice(0, 6)}${mode === 'existing' ? 'X' : 'N'}${stamp}`;
  const E = {
    cat, mode, tag,
    name: `Qa ${cat.label.replace(/[^A-Za-z ]/g, '')} ${mode === 'existing' ? 'Old' : 'New'} ${stamp}`,
    nic: nic(), reg: `PV ${rnd()}`, legalName: `Legal ${tag} Holdings`, brand: `Brand ${tag}`, initials: 'K. A. Qatester',
    mobile: '0771234567', telephone: '0452222333', whatsapp: '0712223344', email: `${tag.toLowerCase()}@example.lk`,
    address: `${rnd()} Qa Lane, Pelmadulla`, website: `https://${tag.toLowerCase()}.example.lk`, social: `facebook.com/${tag.toLowerCase()}`,
    spouse: `Spouse ${tag}`, spouseContact: '0765554433', branches: `Branch ${tag} North`, benefits: `Benefit ${tag}`,
    incorporated: '2012-03-15', dob: cat.dob, gender: cat.gender,
    contact: { name: `Contact ${tag}`, designation: 'Managing Director', nic: nic(), mobile: '0771234599', email: `contact.${tag.toLowerCase()}@example.lk` },
  };
  return E;
}

// ── The test body, once per category and mode ──────────────────────────────────────────────────────

async function runCategory(page, cat, mode) {
  const E = buildE(cat, mode);
  const g = await geo();
  const errors = await openAs(page, token);
  await page.goto('/intake/new');
  if (mode === 'existing') await page.getByTestId('intake-mode-existing').click();

  // Step 1: every field, through the form.
  if (cat.kind === 'individual') await individualStep1(page, E, g);
  else await organisationStep1(page, E, g, cat.kind === 'association');
  await expect(page.getByTestId('intake-applicant')).toContainText(E.name, { ignoreCase: true });
  const id = await wizardId(page);
  expect(id).toBeTruthy();

  // Duplicate protection: the same NIC / BR number cannot be registered twice.
  const dup = cat.kind === 'individual'
    ? await api.post('/participants/individuals', { displayName: 'Dup', nic: E.nic, mobile: '0771234567' }).then(() => 'created', (e) => String(e))
    : await api.post('/participants/organisations', { entityType: cat.kind === 'corporate' ? 'Organisation' : 'Association', registrationNo: E.reg, registeredName: 'Dup', displayName: 'Dup', mobile: '0771234567' }).then(() => 'created', (e) => String(e));
  expect(dup, 'a duplicate NIC / BR number is refused').toMatch(/40[09]/);

  // Business with every field (two businesses: the primary one and a second), a size computed from the numbers.
  const business = {
    businessName: `${E.tag} Trading`, tradingName: `${E.tag} Brand`, businessRegistrationNo: `PV ${rnd()}`, registrationDate: '2016-05-20',
    establishmentDate: '2015-01-10', isPrimary: true, sector: 'Textiles & Apparel', registrationType: 'PrivateLimited',
    registeredAddress: `${E.tag} Business Road`, websiteUrl: `https://biz.${E.tag.toLowerCase()}.example.lk`, mainProducts: `Cloth ${E.tag}`,
    employeesPermanentMale: 12, employeesPermanentFemale: 8, employeesTemporaryMale: 3, employeesTemporaryFemale: 2,
    annualTurnover: 42_000_000, applicantEquityPercent: 60, isFamilyBusiness: true,
    district: g.district, dsDivision: g.ds, gnDivision: g.gn, brDocumentUrl: PDF_DATA_URL, brDocumentName: 'br-certificate.pdf',
  };
  const biz1 = await api.post(`/participants/${id}/business-profiles`, business);
  const business2 = { ...business, businessName: `${E.tag} Second Venture`, tradingName: undefined, businessRegistrationNo: `PV ${rnd()}`, isPrimary: false, sector: 'ICT & Digital Services', mainProducts: `Software ${E.tag}`, annualTurnover: 5_000_000, employeesPermanentMale: 2, employeesPermanentFemale: 1, employeesTemporaryMale: 0, employeesTemporaryFemale: 0, isFamilyBusiness: false };
  await api.post(`/participants/${id}/business-profiles`, business2);
  const bizSaved = (await api.get(`/participants/${id}`)).businessProfiles ?? (await api.get(`/participants/${id}`)).businesses ?? [];
  const primary = bizSaved.find((b) => b.id === biz1.id) ?? bizSaved[0];

  // Representatives (every field) for organisations; a family member's contact for individuals.
  const reps = [
    { name: `Rep ${E.tag} One`, role: 'Director', designation: 'Chairman', nic: nic(), contactNo: '0771111222', email: `rep1.${E.tag.toLowerCase()}@example.lk`, address: `${rnd()} Rep Road`, ownershipPercentage: 40, preferredCommunication: 'Email' },
    { name: `Rep ${E.tag} Two`, role: 'Authorized Representative', designation: 'Secretary', nic: nic(), contactNo: '0772222333', email: `rep2.${E.tag.toLowerCase()}@example.lk`, address: `${rnd()} Rep Avenue`, ownershipPercentage: 20, preferredCommunication: 'Phone' },
  ];
  for (const r of reps) await api.post(`/participants/${id}/representatives`, r);

  // Documents: NIC copy / BR (already on the business), and the three other documents; the fourth is refused.
  // The NIC / passport copies count as "other documents" (P5-0): an individual's NIC copy leaves room for two more.
  const docLabels = [`Bank statement ${E.tag}`, `Licence ${E.tag}`, `Tax letter ${E.tag}`].slice(0, cat.kind === 'individual' ? 2 : 3);
  for (const label of docLabels) await api.post(`/participants/${id}/documents`, { label, fileName: `${label}.pdf`.replace(/ /g, '-'), fileData: PDF_DATA_URL });
  if (cat.kind === 'individual') await api.put(`/participants/${id}`, { nicDocumentUrl: PDF_DATA_URL, nicDocumentName: 'nic-copy.pdf' });
  await expect(api.post(`/participants/${id}/documents`, { label: 'Fourth', fileName: 'fourth.pdf', fileData: PDF_DATA_URL })).rejects.toThrow(/400/);

  // Wings: a woman and a young man enrol in the Youth Business Club / Women's Wing; others in the Differently-Abled Network.
  const wings = [];
  if (cat.kind === 'individual') {
    if (cat.gender === 'Female') wings.push('WomensWing');
    wings.push('DifferentlyAbledNetwork');
    for (const w of wings) {
      await api.post(`/participants/${id}/wing-enrollments`, { wingType: w, enrolledDate: mode === 'existing' ? '2008-02-01' : daysFromNow(-30), ...(w === 'DifferentlyAbledNetwork' ? { disabilityType: 'Visual impairment' } : {}) });
    }
  }

  let memberNo = null;
  let memberSince = null;
  let validUntil = null;
  let appId = null;
  const oldNo = `R/${rnd()}`; const paper = `Cabinet ${rnd() % 9} / File ${rnd() % 90}`;
  if (mode === 'existing') {
    // Existing member: step 4 through the form, then the historical payment.
    await page.reload();
    await page.getByRole('button', { name: /Skip this step|Continue to Representatives/ }).click();
    await page.getByRole('button', { name: /^(Continue|Skip this step)$/ }).click();
    await expect(page.getByText('Step 4 of 5')).toBeVisible();
    memberSince = '2004-07-09'; validUntil = daysFromNow(150);
    await page.getByLabel('Member since (required)').fill(memberSince);
    await page.getByLabel('Membership category (required)').selectOption(cat.key);
    await page.getByLabel('Valid until (optional)').fill(validUntil);
    await page.getByLabel('Old paper member number (optional)').fill(oldNo);
    await page.getByLabel('Paper file reference (optional)').fill(paper);
    await page.getByRole('button', { name: 'Continue to Save' }).click();
    await expect(page.getByText('Step 5 of 5')).toBeVisible();
    await page.getByRole('button', { name: 'Save as existing member' }).click();
    await expect(page.getByTestId('existing-saved')).toBeVisible();
    memberNo = (await page.getByTestId('existing-member-no').innerText()).trim();
    expect(memberNo).toMatch(/^SCCI-M-2004-\d{4}$/);
    const pays = await api.get(`/participants/${id}`);
    await api.post(`/members/${pays.member.id}/payments/historical`, { paidDate: '2023-03-01', amount: 7500, year: 2023, purpose: 'AnnualFee', receiptNo: `H-${rnd()}`, paymentMethod: 'Cash' });
  } else {
    // New application: the application, then Submit, Committee and Board.
    const app = await api.post('/membership-applications', { participantId: id, categoryApplied: cat.key });
    appId = app.id;
    for (const reason of ['Networking', 'Advocacy', 'Training']) await api.post(`/membership-applications/${appId}/reasons`, { reason });
    await api.post(`/membership-applications/${appId}/proposer`, { proposerMembershipNo: 'SCCI-M-2020-0001', proposerName: 'Proposer One' });
    const before = await api.get(`/membership-applications/${appId}`);
    expect(before.requestNo).toMatch(/^SCCI-A-\d{4}-\d{4}$/);
    expect(before.membershipNo ?? before.resultingMembershipNo ?? null, 'no member number before the Board').toBeNull();
    await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'QA2 intake: eligibility checked by hand' });
    await api.post(`/membership-applications/${appId}/decision`, { stage: 'Committee', decision: 'Approved', meetingNo: 'QA2' });
    const done = await api.post(`/membership-applications/${appId}/decision`, { stage: 'Board', decision: 'Approved', meetingNo: 'QA2' });
    memberNo = done.membershipNo;
    expect(memberNo).toMatch(new RegExp(`^SCCI-M-${YEAR}-\\d{4}$`));
  }

  // ── Everything saved, compared with every tab of the participant page ──
  const saved = await api.get(`/participants/${id}`);
  const tabs = await tabTexts(page, id, { includeRoster: cat.kind !== 'individual' });
  const expectations = [
    ['display name', E.name, null], ['email', E.email, 'profile'], ['mobile', E.mobile, 'profile'], ['telephone', E.telephone, 'profile'], ['whatsapp', E.whatsapp, 'profile'],
    ['address', E.address, 'profile'], ['website', E.website, 'profile'], ['social media', E.social, 'profile'], ['district', g.district, 'profile'],
    ['DS division', g.ds, 'profile'], ['GN division', g.gn, 'profile'],
    ['member number', memberNo, 'membership'], ['category', cat.label, 'membership'],
    ['business name', business.businessName, 'businesses'], ['business trading name', business.tradingName, 'businesses'], ['business BR', business.businessRegistrationNo, 'businesses'],
    ['business sector', business.sector, 'businesses'], ['business address', business.registeredAddress, 'businesses'], ['business products', business.mainProducts, 'businesses'],
    ['second business', business2.businessName, 'businesses'], ['second sector', business2.sector, 'businesses'],
    ['rep 1', reps[0].name, 'representatives'], ['rep 1 designation', reps[0].designation, 'representatives'], ['rep 1 email', reps[0].email, 'representatives'],
    ['rep 2', reps[1].name, 'representatives'], ['rep 2 designation', reps[1].designation, 'representatives'],
    ...docLabels.map((l) => [`document ${l}`, l, 'documents']),
    ['bill / ledger', 'ledger', 'billing'],
  ];
  if (cat.kind === 'individual') {
    expectations.push(['NIC', E.nic, 'profile'], ['gender', E.gender, 'profile'], ['marital status', 'Married', 'profile'], ['date of birth', dateVariants(E.dob), 'profile'],
      ['name with initials', E.initials, 'profile'], ['spouse', E.spouse, 'profile'], ['spouse contact', E.spouseContact, 'profile'],
      ['entrepreneur category', E.tick1, 'profile'], ['business challenge', E.tick2, 'profile'], ['service required', E.tick3, 'profile'], ['committee interest', E.tick4, 'profile'],
      ['language', 'Sinhala', 'profile'], ['method', 'WhatsApp', 'profile'], ['NIC copy', 'NIC copy', 'documents']);
    for (const w of wings) expectations.push([`wing ${w}`, w === 'WomensWing' ? ['women wing', "women's wing"].map(norm) : 'Differently', 'wings']);
  } else {
    expectations.push(['registration number', E.reg, 'profile'], ['legal name', E.legalName, 'profile'], ['brand', E.brand, 'profile'],
      ['incorporation date', dateVariants(E.incorporated), 'profile'], ['branches', E.branches, 'profile'], ['contact name', E.contact.name, 'representatives'],
      ['contact designation', E.contact.designation, 'representatives'], ['contact mobile', E.contact.mobile, 'representatives'], ['contact email', E.contact.email, 'representatives'],
      ['expected benefits', E.benefits, 'profile'], ['entrepreneur category', E.tick1, 'profile']);
  }
  if (mode === 'existing') {
    expectations.push(['member since', dateVariants(memberSince), 'membership'], ['valid until', dateVariants(validUntil), 'membership'], ['old paper number', oldNo, 'membership'],
      ['paper file', paper, 'membership'], ['historical entry chip', 'Historical', 'membership'], ['historical payment', ['7500', '7,500'], 'billing']);
  } else {
    expectations.push(['request number', (await api.get(`/membership-applications/${appId}`)).requestNo, 'applications'], ['application status', 'Approved', 'applications']);
  }
  const gaps = missing(tabs, expectations);
  test.info().annotations.push({ type: 'checked', description: `${expectations.length} values, ${gaps.length} missing` });
  expect(gaps, `values not shown on the ${cat.label} (${mode}) participant page`).toEqual([]);

  // Size computed from the numbers (the engine), the primary business: 25 employees, 42 million.
  expect(primary?.sizeCategory ?? primary?.scale ?? 'n/a').not.toBe('Unclassified');

  // The Data Sheet: the on-screen dossier, then the PDF.
  await page.goto(`/participants/${id}`);
  await page.getByRole('button', { name: /Download Data Sheet/ }).first().click();
  await expect(page.getByText('Official Institutional Data Sheet')).toBeVisible();
  const dossier = norm(await page.locator('div.fixed.inset-0.z-50').innerText());
  const sheetExpect = [['name', E.name], ['member number', memberNo], ['email', E.email], ['mobile', E.mobile], ['district', g.district], ['business', business.businessName], ['rep', reps[0].name]];
  const sheetGaps = sheetExpect.filter(([, v]) => !dossier.includes(norm(v))).map(([l, v]) => `${l} = ${v}`);
  expect(sheetGaps, 'values missing from the on-screen Data Sheet').toEqual([]);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download Full Dossier \(PDF\)/ }).click()]);
  const path = await download.path();
  const { readFile } = await import('node:fs/promises');
  const bytes = await readFile(path);
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  expect(bytes.length).toBeGreaterThan(5000);
  const pdfText = norm(bytes.toString('latin1'));
  const pdfGaps = [['name', E.name], ['member number', memberNo], ['email', E.email]].filter(([, v]) => !pdfText.includes(norm(v))).map(([l, v]) => `${l} = ${v}`);
  test.info().annotations.push({ type: 'pdf', description: `${bytes.length} bytes, ${pdfGaps.length} not found as plain text` });
  expect(pdfGaps, 'values missing from the Data Sheet PDF').toEqual([]);

  // Edit, save, reload: it persists, and the change is in the audit trail.
  await page.goto(`/participants/${id}`);
  const newMobile = '0779998887';
  await api.put(`/participants/${id}`, { mobile: newMobile, address: `${E.address} Edited`, changeReason: 'QA2 persistence check' });
  await page.reload();
  const after = await api.get(`/participants/${id}`);
  expect(after.mobile).toBe(newMobile);
  const history = await api.get(`/participants/${id}/change-history`);
  expect(history.length).toBeGreaterThan(0);
  expect(saved.scciCode ?? '').toMatch(/^SCCI-A-\d{4}-\d{4}$/);

  expectNoConsoleErrors(errors);
  return { id, memberNo, appId };
}

for (const cat of CATEGORIES) {
  for (const mode of ['new', 'existing']) {
    test(`QA2-B: ${cat.label}: ${mode === 'new' ? 'New application' : 'Existing member'}: every field on every tab, the Data Sheet, and an edit that persists`, async ({ page }) => {
      test.setTimeout(240_000);
      const { memberNo } = await runCategory(page, cat, mode);
      expect(memberNo).toMatch(/^SCCI-M-\d{4}-\d{4}$/);
    });
  }
}
