import { test, expect } from '@playwright/test';
import ExcelJS from 'exceljs';
import { apiClient, downloadReport, draftApplication, expectNoConsoleErrors, login, openAs, setFee, addFees } from './helpers.js';

// Life Member number (SCCI-LM-YYYY-NNNN): issued at grant, shown next to the unchanged member number.

let token;
let api;
let life; // granted in LM-1
let normal; // never a Life Member

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  await setFee(api, 'LifeMember', 25000, null);
  const stamp = Date.now().toString().slice(-6);
  life = await approved(`Lmno Life ${stamp}`);
  normal = await approved(`Lmno Normal ${stamp}`);
});

async function approved(name) {
  const { appId, participantId } = await draftApplication(api, { category: 'Corporate', name });
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'LM e2e' });
  for (const stage of ['Eligibility', 'Committee', 'Board']) {
    await api.post(`/membership-applications/${appId}/decision`, { stage, decision: 'Approved', meetingNo: 'LM-1', overrideReason: 'LM e2e' });
  }
  const p = await api.get(`/participants/${participantId}`);
  return { participantId, name, memberNo: p.member.membershipNo };
}

const year = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', year: 'numeric' }).format(new Date());
const full = () => `Life Member No: ${life.lifeNo} (Member No: ${life.memberNo})`;

async function workbookText(bytes) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(bytes);
  const cells = [];
  wb.eachSheet((sheet) => sheet.eachRow((row) => row.eachCell((cell) => cells.push(String(cell.text)))));
  return cells.join(' | ');
}

/** Turns a paged dashboard list until the row with `name` is shown. */
async function rowInPagedList(block, name) {
  const row = block.getByRole('listitem').filter({ hasText: `${name} · Life` });
  await expect(block.getByRole('listitem').first()).toBeVisible();
  const size = block.getByLabel('Per page');
  if (await size.count()) await size.selectOption('20');
  const next = block.getByRole('button', { name: 'Next page' });
  while (!(await row.count()) && (await next.count()) && (await next.getAttribute('aria-disabled')) !== 'true') await next.click();
  return row;
}

test('LM-1: granting Life Membership issues the number; profile shows both; the member number is unchanged', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto(`/participants/${life.participantId}?tab=membership`);
  const card = page.getByTestId('life-membership-card');
  await card.getByRole('button', { name: 'Life Membership request' }).click();
  await card.getByLabel(/Reason/).fill('Founding member, paper records seen');
  await card.getByRole('button', { name: 'Grant Life Membership' }).click();
  await expect(card).toContainText('Life Member. No yearly chamber fee.');

  const p = await api.get(`/participants/${life.participantId}`);
  expect(p.member.membershipNo).toBe(life.memberNo);
  expect(p.member.lifeMemberNo).toMatch(new RegExp(`^SCCI-LM-${year}-\\d{4}$`));
  life.lifeNo = p.member.lifeMemberNo;
  await addFees(api, p.member.id, ['LifeMemberEntranceFee']); // an unpaid Life fee for the lists below

  await expect(card.getByTestId('life-member-no')).toHaveText(full());
  await page.reload();
  await expect(page.getByTestId('header-number')).toContainText(full());
  expectNoConsoleErrors(errors);
});

test('LM-2: accounts list, search, Life Members filter, sort and quick find', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/participants');
  const list = page.getByTestId('participant-results-list');
  const search = page.getByLabel('Search by Name, NIC, or business registration number');

  await search.fill(life.lifeNo);
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).toContainText(life.name);
  await expect(list).toContainText(life.lifeNo);

  await search.fill('');
  await page.getByLabel('Membership standing').selectOption('LifeMember');
  await page.getByLabel('Sort accounts').selectOption('lifeMemberNoDesc');
  await expect(list.getByRole('listitem').first()).toContainText(life.lifeNo);
  await expect(list).not.toContainText(normal.name);

  await page.getByLabel('Membership standing').selectOption('All');
  await search.fill(normal.name);
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).not.toContainText(/SCCI-LM-|Life Member No/);

  await page.keyboard.press('Control+k');
  const palette = page.getByTestId('command-palette');
  await palette.getByPlaceholder(/member no/).fill(life.lifeNo);
  await expect(palette).toContainText(full());
  await palette.getByText(life.name).click();
  await expect(page).toHaveURL(new RegExp(`/participants/${life.participantId}`));
  expectNoConsoleErrors(errors);
});

test('LM-3: Life fee rows, Life Members Wing page and export, Businesses by scale, dashboard, accounts export', async ({ page }) => {
  const errors = await openAs(page, token);

  await page.goto(`/participants/${life.participantId}?tab=billing`);
  await expect(page.getByRole('tabpanel').getByTestId('life-member-no').first()).toHaveText(full());

  await page.goto('/wings/LifeMember');
  await expect(page.getByRole('main')).toContainText(life.lifeNo);
  const club = await downloadReport(page, 'club-report-button', { format: 'xlsx' });
  const clubText = await workbookText(club.bytes);
  expect(clubText).toContain('Life Member No.');
  expect(clubText).toContain(life.lifeNo);

  await page.goto('/scale-businesses');
  await page.getByLabel('Which businesses').selectOption({ index: 0 });
  await page.getByLabel('Search businesses').fill(life.lifeNo);
  const row = page.getByTestId('scale-row');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(life.memberNo);
  await expect(row).toContainText(`Life Member No: ${life.lifeNo}`);
  const scale = await downloadReport(page, 'report-button', { format: 'xlsx' });
  expect(await workbookText(scale.bytes)).toContain(`${life.memberNo} / ${life.lifeNo}`);

  await page.goto('/dashboard');
  const unpaid = await rowInPagedList(page.getByTestId('dash-unpaid'), life.name);
  await expect(unpaid).toContainText(full());
  expectNoConsoleErrors(errors);
});

test('LM-4: phone width, dark and light theme: the two numbers stay inside the screen', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const theme of ['dark', 'light']) {
    await page.goto(`/participants/${life.participantId}?tab=membership`);
    await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), theme === 'dark');
    const shown = page.getByTestId('life-membership-card').getByTestId('life-member-no');
    await expect(shown).toHaveText(full());
    const box = await shown.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  }
  expectNoConsoleErrors(errors);
});
