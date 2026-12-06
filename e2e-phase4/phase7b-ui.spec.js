import { test, expect } from '@playwright/test';
import { apiClient, draftApplication, expectNoConsoleErrors, login, openAs, randomNic } from './helpers.js';

// Phase 7b (visual rebuild, part 2): content and console errors, light and dark. Screenshots only on failure.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const sidebarLink = (page, name) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: new RegExp(`^${name} Accounts`) });

test('P7b-1: Applications: header from the sidebar, quick registration, toolbar, rows with type line and codes', async ({
  page,
}) => {
  const draft = await draftApplication(api, { name: `P7b Row ${Date.now().toString().slice(-6)}` });
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => localStorage.setItem('scci_theme', t), theme);
    await page.goto('/participants');
    await expect(page.getByRole('heading', { name: 'Active Accounts' })).toBeVisible();
    for (const b of ['Register General Member', 'Register Corporate', 'Register Association']) {
      await expect(page.getByRole('button', { name: b, exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder(/Search by Name, NIC/)).toBeVisible();
    await expect(page.getByLabel('Membership standing')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Print/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Export Excel/ })).toBeVisible();

    await page.getByPlaceholder(/Search by Name, NIC/).fill(draft.name);
    const row = page.getByTestId('participant-results-list').getByRole('listitem').filter({ hasText: draft.name });
    await expect(row).toHaveAttribute('data-type', 'Organisation');
    expect(await row.evaluate((el) => el.style.boxShadow)).toContain('inset');
    await expect(row).toContainText(/SCCI-A-/);
    await expect(row.getByRole('link', { name: 'Open' })).toBeVisible();

    // Filters panel opens (glass drawer) and closes.
    await page.getByRole('button', { name: /^Filters/ }).click();
    await expect(page.getByText('Directory Filters')).toBeVisible();
    await expect(page.getByLabel('District')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto('/participants');

    // Deactivated view: header switches from the sidebar; no quick registration there.
    await sidebarLink(page, 'Deactivated').click();
    await expect(page.getByRole('heading', { name: 'Deactivated Accounts' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Register General Member', exact: true })).toHaveCount(0);
  }
  expectNoConsoleErrors(errors);
});

test('P7b-2: participant detail: header numbers, tabs and actions kept, timeline + eligibility in light and dark', async ({ page }) => {
  const draft = await draftApplication(api, { complete: false });
  const applicant = await api.get(`/participants/${draft.participantId}`);
  const members = await api.get('/participants?page=1&pageSize=1&memberStatus=Member');
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => localStorage.setItem('scci_theme', t), theme);
    await page.goto(`/participants/${draft.participantId}`);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(applicant.displayName);
    await expect(page.getByTestId('header-number')).toContainText(`Request No. ${applicant.scciCode}`);
    for (const t of ['Profile', 'Businesses', 'Representatives', 'Wings', 'Applications']) {
      await expect(page.getByRole('tab', { name: t, exact: true })).toBeVisible();
    }
    for (const b of [/Download Data Sheet/, /^Deactivate$/, /^Delete$/]) {
      await expect(page.getByRole('button', { name: b }).first()).toBeVisible();
    }
    await page.getByRole('tab', { name: 'Applications', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Applications', exact: true })).toHaveAttribute('data-state', 'active');
    await expect(page.getByRole('columnheader', { name: 'Eligibility Decision' })).toBeVisible();
    await expect(page.locator(`a[href="/applications/${draft.appId}"]`).first()).toBeVisible();
    // The application page has the approval timeline (Committee then Board) in the new style.
    await page.locator(`a[href="/applications/${draft.appId}"]`).first().click();
    await expect(page.getByTestId('status-timeline').first()).toContainText('Committee approved');
    await expect(page.getByTestId('status-timeline').first()).toContainText('Board approved');

    if (members.items.length) {
      const m = await api.get(`/participants/${members.items[0].id}`);
      await page.goto(`/participants/${m.id}`);
      await expect(page.getByTestId('header-number')).toContainText(`Member No. ${m.member.membershipNo}`);
      await expect(page.getByTestId('header-number')).toContainText('SCCI-M');
    }
  }
  expectNoConsoleErrors(errors);
});

test('P7b-2b: Phase 6b screens: membership details + edit with reason, change history, historical payment and marks', async ({
  page,
}) => {
  const name = `P7b Paper ${Date.now().toString().slice(-6)}`;
  const p = await api.post('/participants/individuals', { existingMember: true, displayName: name, nic: randomNic(), mobile: '0771234567' });
  const future = new Date(Date.now() + 100 * 86400000).toISOString().slice(0, 10);
  const saved = await api.post(`/participants/${p.id}/existing-member`, {
    memberSince: '2006-06-06', category: 'IndividualNormal', validUntil: future, oldMembershipNo: 'P7B-OLD',
  });
  await api.post(`/members/${saved.memberId}/payments/historical`, {
    paidDate: '2015-01-10', amount: 1500, year: 2015, purpose: 'Annual fee', receiptNo: 'R-7B',
  });
  const errors = await openAs(page, token);
  for (const theme of ['dark', 'light']) {
    await page.addInitScript((t) => localStorage.setItem('scci_theme', t), theme);
    await page.goto(`/participants/${p.id}`);
    await expect(page.getByTestId('header-number')).toContainText(`Member No. ${saved.membershipNo}`);
    await expect(page.getByTestId('header-old-number')).toContainText('P7B-OLD');
    await expect(page.getByTestId('historical-entry-chip').first()).toBeVisible();

    const details = page.getByTestId('existing-member-details');
    await expect(details.getByTestId('old-member-no')).toHaveText('P7B-OLD');
    await details.getByRole('button', { name: 'Edit membership details' }).click();
    const form = page.getByTestId('existing-member-edit');
    await expect(form.getByLabel(/Reason/)).toBeVisible();
    await form.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByTestId('change-history')).toContainText('Historical entry');

    await page.getByRole('tab', { name: /Billing/ }).click();
    await page.getByTestId('add-historical-payment').click();
    await expect(page.getByLabel('Payment date')).toBeVisible();
    await expect(page.getByLabel('Receipt / reference')).toBeVisible();
    await expect(page.getByTestId('historical-payment-chip').first()).toHaveText('Historical');
  }
  expectNoConsoleErrors(errors);
});
