import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { apiClient, downloadReport, login, openAs, pdfPages, randomNic } from './helpers.js';

// Release 1.1: the rating history in the Rating section of a member. Screenshots go to E2E_SHOTS_DIR.

const SHOTS = process.env.E2E_SHOTS_DIR || 'test-results/rating-history';
const tag = `Hist ${Date.now().toString().slice(-7)}`;

let token;
let api;
let person;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  await mkdir(SHOTS, { recursive: true });
  person = (await api.post('/participants/individuals', { displayName: `${tag} Person`, nic: randomNic(), mobile: '0771234567', gender: 'Male', dateOfBirth: '1980-01-01', district: 'Ratnapura' })).id;
  await api.post(`/ratings/${person}/entries`, { colour: 'Yellow' });
});

const theme = (page, value) =>
  page.addInitScript((t) => (localStorage.setItem('scci_theme', t), localStorage.setItem('scci_theme_default_light', '1')), value);
const section = (page) => page.getByRole('region', { name: 'Member rating' });
const rows = (page) => page.getByTestId('rating-log-row');
const chip = (page, name) => page.getByRole('group', { name: 'History filter' }).getByRole('button', { name, exact: true });

test('a name on the Ratings page opens the Rating section, focused; Back keeps the filters', async ({ page }) => {
  const errors = await openAs(page, token);
  await page.goto('/ratings');
  await page.getByLabel('Search ratings').fill(`${tag} Person`);
  await page.getByTestId('ratings-rating-filter').getByRole('button', { name: '3 stars, Average' }).click();
  await expect(page.getByTestId('ratings-row')).toHaveCount(1);
  const link = page.getByTestId('ratings-row').getByRole('link', { name: `${tag} Person` });
  await expect(link).toHaveAttribute('href', `/participants/${person}?tab=rating`);
  await link.click();
  await expect(section(page)).toBeFocused();
  await expect(section(page)).toBeInViewport();
  await page.reload();
  await expect(section(page)).toBeFocused();
  await page.goBack();
  await expect(page.getByLabel('Search ratings')).toHaveValue(`${tag} Person`);
  await expect(page.getByTestId('ratings-rating-filter').getByRole('button', { name: '3 stars, Average' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('ratings-row')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('a correction is labelled, the filters narrow the history and the export follows them', async ({ page }) => {
  await theme(page, 'light');
  const errors = await openAs(page, token);
  await page.goto(`/participants/${person}?tab=rating`);
  await page.getByTestId('rating-add').click();
  await page.getByRole('radio', { name: '4 stars, Good' }).click();
  await page.getByLabel('This is a correction of a mistake').check();
  await page.getByLabel('Reason', { exact: true }).fill('Entered the wrong level');
  await page.getByRole('button', { name: 'Save rating' }).click();

  const top = rows(page).first();
  await expect(top).toContainText('Correction');
  await expect(top.getByTestId('mistake-fix')).toHaveText('Mistake fix');
  await expect(top).toContainText('Reason: Entered the wrong level');
  await expect(top).toContainText('(System Administrator)');
  await expect(top).toContainText(/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/);
  await expect(top.getByRole('img', { name: '3 out of 5 stars, Average' })).toBeVisible();
  await expect(top.getByRole('img', { name: '4 out of 5 stars, Good' })).toBeVisible();

  await api.post(`/ratings/${person}/blacklist`, { reason: 'Cheque fraud confirmed by the Board', confirm: 'BLACKLIST' });
  await page.reload();
  await expect(page.getByTestId('rating-status')).toContainText('Blacklisted — Cheque fraud confirmed by the Board (since ');
  await expect(rows(page).first()).toHaveAttribute('data-type', 'Blacklisted');
  await expect(rows(page).first().locator('.history-card-red')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/history-light.png`, fullPage: true, animations: 'disabled' });

  await chip(page, 'Corrections').click();
  await expect(rows(page)).toHaveCount(1);
  await chip(page, 'Blacklist').click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('Cheque fraud');
  await chip(page, 'Notes').click();
  await expect(page.getByTestId('history-empty')).toHaveText('No history for this filter');

  await chip(page, 'Blacklist').click();
  const xlsx = await downloadReport(page, 'report-button', { format: 'xlsx' });
  expect(xlsx.name).toMatch(/Rating_History.*\.xlsx$/);
  const pdf = await downloadReport(page, 'report-button', { format: 'pdf' });
  const text = (await pdfPages(pdf.bytes)).join(' ');
  for (const word of [`${tag} Person`, 'BLACKLISTED', 'Cheque fraud']) expect(text).toContain(word);
  // Only the filtered rows, and no vendor mark on a report.
  expect(text).not.toContain('Entered the wrong level');
  expect(text).not.toContain('Ceybase');
  expect(errors).toEqual([]);
});

test('dark theme', async ({ page }) => {
  await theme(page, 'dark');
  const errors = await openAs(page, token);
  await page.goto(`/participants/${person}?tab=rating`);
  await expect(rows(page)).toHaveCount(3);
  await page.screenshot({ path: `${SHOTS}/history-dark.png`, fullPage: true, animations: 'disabled' });
  await page.getByTestId('rating-add').click();
  await expect(page.getByTestId('blacklist-form')).toContainText('You are removing a blacklist');
  await page.screenshot({ path: `${SHOTS}/dialog-remove-dark.png`, animations: 'disabled' });
  expect(errors).toEqual([]);
});
