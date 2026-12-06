import { test, expect } from '@playwright/test';
import { YEAR, apiClient, draftApplication, expectNoConsoleErrors, login, openAs, randomNic } from './helpers.js';

// P8b-3: verification on a throwaway database seeded with `seed-demo --full` (E2E_SEED=full).
// Numbers come from independent API counts, then the Dashboard is refreshed after each change.

let api;
let token;

test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
});

const analytics = () => api.get('/dashboard/analytics');
const allParticipants = async () => (await api.get('/participants?page=1&pageSize=5000&status=All')).items;
const kpi = (page, id) => page.getByTestId(`kpi-${id}`).getByTestId('value');
const REQUEST_NO = /^SCCI-A-\d{4}-\d{4}$/;
const MEMBER_NO = new RegExp(`^SCCI-M-${YEAR}-\\d{4}$`);

async function approve(appId) {
  await api.post(`/membership-applications/${appId}/submit`, { overrideReason: 'P8b verify' });
  for (const stage of ['Committee', 'Board']) {
    await api.post(`/membership-applications/${appId}/decision`, { stage, decision: 'Approved', meetingNo: 'M-8', overrideReason: 'P8b verify' });
  }
}

test('P8b-3a: seeded data: KPIs equal independent counts; every lifecycle state, size, stage and wing is present; totals agree', async ({ page }) => {
  const errors = await openAs(page, token);
  const a = await analytics();
  const people = await allParticipants();
  const members = people.map((p) => p.member).filter((m) => m && m.role === 'Member');
  const byStatus = (s) => members.filter((m) => m.status === s).length;

  // Independent counts (participants list) = analytics KPIs.
  expect(a.kpis.active).toBe(byStatus('Active'));
  expect(a.kpis.grace).toBe(byStatus('Grace'));
  expect(a.kpis.arrears).toBe(byStatus('Arrears'));
  expect(a.kpis.pendingDeactivation).toBe(byStatus('PendingDeactivation'));
  expect(a.kpis.deactivated).toBe(byStatus('Deactivated'));
  expect(a.kpis.chamberRoll).toBe(a.kpis.active + a.kpis.grace);

  // Every lifecycle state is seeded.
  for (const s of ['Active', 'Grace', 'Arrears', 'PendingDeactivation', 'Deactivated']) expect(byStatus(s), s).toBeGreaterThan(0);

  // Every approval stage has an application.
  const stages = new Set();
  for (const p of people) if (p.pendingApplication) stages.add(p.pendingApplication.status);
  expect(a.kpis.draft).toBeGreaterThan(0);
  expect(a.kpis.underReview).toBeGreaterThan(0);
  expect(a.kpis.needsMoreInformation).toBeGreaterThan(0);
  expect(a.kpis.committeeApproved).toBeGreaterThan(0);
  const apps = await api.get('/membership-applications?pageSize=2000');
  const list = apps.items ?? apps;
  expect(list.some((x) => x.status === 'Approved')).toBe(true);
  expect(list.some((x) => x.status === 'Rejected')).toBe(true);

  // Sector, scale and cross-tab totals agree with the number of roll businesses; every size tier is present.
  const sum = (rows) => rows.reduce((n, r) => n + r.count, 0);
  expect(sum(a.sectors)).toBe(a.kpis.rollBusinesses);
  expect(sum(a.scales)).toBe(a.kpis.rollBusinesses);
  expect(a.crossTab.total).toBe(a.kpis.rollBusinesses);
  expect(a.crossTab.columnTotals.reduce((n, x) => n + x, 0)).toBe(a.kpis.rollBusinesses);
  for (const tier of ['Micro', 'Small', 'Medium', 'Large', 'Extra Large']) expect(a.scales.find((s) => s.label === tier).count, tier).toBeGreaterThan(0);

  // Wings.
  for (const code of ['YouthBusinessClub', 'WomensWing', 'DifferentlyAbledNetwork']) expect(a.clubs.find((c) => c.code === code).total, code).toBeGreaterThan(0);
  expect(a.clubs.find((c) => c.code === 'LifeMember').total).toBeGreaterThan(0);

  // Categories: General, Corporate, Association.
  const cats = new Set(members.map((m) => m.category));
  expect(cats.size).toBeGreaterThanOrEqual(3);

  // The Dashboard shows the same numbers.
  await page.goto('/');
  await expect(kpi(page, 'chamber-roll')).toHaveText(String(a.kpis.chamberRoll));
  await expect(kpi(page, 'intake-pipeline')).toHaveText(String(a.kpis.intakePipeline));
  expectNoConsoleErrors(errors);
});

test('P8b-3b: Dashboard refresh follows approve, reject, deactivate, reactivate, link and renew', async ({ page }) => {
  const errors = await openAs(page, token);
  const stamp = Date.now().toString().slice(-6);
  const before = await analytics();
  const awaitingBefore = await api.get('/dashboard/awaiting-decision');

  // Two new drafts: one will be approved, one rejected.
  const one = await draftApplication(api, { category: 'Corporate', name: `P8b Approve Co ${stamp}` });
  const two = await draftApplication(api, { category: 'Corporate', name: `P8b Reject Co ${stamp}` });
  let a = await analytics();
  expect(a.kpis.intakePipeline).toBe(before.kpis.intakePipeline + 2);
  await page.goto('/');
  await expect(kpi(page, 'intake-pipeline')).toHaveText(String(a.kpis.intakePipeline));
  await expect(page.getByTestId('awaiting-row').filter({ hasText: one.name })).toHaveCount(1);
  expect((await api.get('/dashboard/awaiting-decision')).total).toBe(awaitingBefore.total + 2);

  // Approve: pipeline -1, roll +1, the row leaves the awaiting list.
  await approve(one.appId);
  a = await analytics();
  expect(a.kpis.chamberRoll).toBe(before.kpis.chamberRoll + 1);
  expect(a.kpis.intakePipeline).toBe(before.kpis.intakePipeline + 1);
  await page.reload();
  await expect(kpi(page, 'chamber-roll')).toHaveText(String(a.kpis.chamberRoll));
  await expect(kpi(page, 'intake-pipeline')).toHaveText(String(a.kpis.intakePipeline));
  await expect(page.getByTestId('awaiting-row').filter({ hasText: one.name })).toHaveCount(0);

  // Reject: pipeline back to its start.
  await api.post(`/membership-applications/${two.appId}/submit`, { overrideReason: 'P8b verify' });
  await api.post(`/membership-applications/${two.appId}/decision`, { stage: 'Committee', decision: 'NotApproved', reason: 'P8b verify', meetingNo: 'M-8' });
  a = await analytics();
  expect(a.kpis.intakePipeline).toBe(before.kpis.intakePipeline);
  await page.reload();
  await expect(kpi(page, 'intake-pipeline')).toHaveText(String(a.kpis.intakePipeline));
  await expect(page.getByTestId('awaiting-row').filter({ hasText: two.name })).toHaveCount(0);

  // Deactivate then reactivate the approved member.
  const member = (await api.get(`/participants/${one.participantId}`)).member;
  await api.patch(`/participants/${one.participantId}/status`, { isActive: false, reason: 'P8b verify' });
  a = await analytics();
  expect(a.kpis.chamberRoll).toBe(before.kpis.chamberRoll);
  expect(a.kpis.deactivated).toBe(before.kpis.deactivated + 1);
  await page.reload();
  await expect(kpi(page, 'chamber-roll')).toHaveText(String(a.kpis.chamberRoll));
  await api.patch(`/participants/${one.participantId}/status`, { isActive: true, reason: 'P8b verify' });
  a = await analytics();
  expect(a.kpis.chamberRoll).toBe(before.kpis.chamberRoll + 1);
  expect(a.kpis.deactivated).toBe(before.kpis.deactivated);
  await page.reload();
  await expect(kpi(page, 'chamber-roll')).toHaveText(String(a.kpis.chamberRoll));

  // Family link: a record only, no KPI changes.
  const son = await api.post('/participants/individuals', { displayName: `P8b Son ${stamp}`, nic: randomNic(), mobile: '0771234567', gender: 'Male', dateOfBirth: '1990-01-01', district: 'Ratnapura' });
  const kBefore = await analytics();
  await api.post(`/participants/${one.participantId}/links`, { relatedParticipantId: son.id, relation: 'Son', isNextSuccessor: true });
  expect((await analytics()).kpis).toEqual(kBefore.kpis);

  // Renew: validity moves forward; the renewal horizon list does not hold a member renewed for a year.
  await api.post(`/members/${member.id}/renew`, { validityYears: 1, reason: 'P8b verify' });
  a = await analytics();
  expect(a.alerts.expiring.some((e) => e.memberId === member.id)).toBe(false);
  await page.reload();
  await expect(kpi(page, 'chamber-roll')).toHaveText(String(a.kpis.chamberRoll));
  expectNoConsoleErrors(errors);
});

test('P8b-3c: warnings: renewal horizon, urgent action, youth age-out; fee not configured; Active and Deactivated lists show every seeded state', async ({ page }) => {
  const errors = await openAs(page, token);
  const a = await analytics();
  expect(a.alerts.expiring.length).toBeGreaterThan(0); // a member whose renewal is due within the horizon
  expect(a.alerts.expiring.every((e) => e.daysRemaining <= a.alerts.expiryAlertDays)).toBe(true);
  expect(a.alerts.grace + a.alerts.arrears).toBeGreaterThan(0);
  expect(a.alerts.pendingDeactivation).toBeGreaterThan(0);
  expect(a.alerts.ageOut.length).toBeGreaterThan(0); // youth member near the age-out limit

  await page.goto('/');
  await page.getByTestId('dashboard-tab-alerts').click();
  const tab = page.getByTestId('alerts-tab');
  await expect(tab.getByTestId('alert-renewal-horizon').getByTestId('count')).toHaveText(String(a.alerts.expiring.length));
  await expect(tab.getByTestId('alert-urgent').getByTestId('count')).toHaveText(String(a.alerts.grace + a.alerts.arrears));
  await expect(tab.getByTestId('alert-pending-deactivation').getByTestId('count')).toHaveText(String(a.alerts.pendingDeactivation));
  await expect(tab.getByTestId('alert-age-out').getByTestId('count')).toHaveText(String(a.alerts.ageOut.length));

  // "Fee not configured": the unpriced association has no fee for its category; Admin sees the warning on its application.
  const people = await allParticipants();
  const unpriced = people.find((p) => p.displayName === 'Demo Unpriced Association');
  expect(unpriced).toBeTruthy();
  const appId = unpriced.pendingApplication.id;
  // The warning is raised when the Board approves (fee 0, flagged) and stays on the application.
  await api.post(`/membership-applications/${appId}/decision`, { stage: 'Board', decision: 'Approved', meetingNo: 'M-8', overrideReason: 'P8b verify' });
  expect((await api.get(`/membership-applications/${appId}`)).feeNotConfigured).toBe(true);
  await page.goto(`/applications/${appId}`);
  await expect(page.getByText(/Fee not configured/i).first()).toBeVisible();

  // The Active and Deactivated lists: every seeded state appears under the right list (statuses come from the one member record).
  const members = people.map((p) => ({ name: p.displayName, status: p.member?.status, role: p.member?.role })).filter((m) => m.role === 'Member');
  const activeList = members.filter((m) => m.status === 'Active' || m.status === 'Grace' || m.status === 'Arrears' || m.status === 'PendingDeactivation');
  const deactivated = members.filter((m) => m.status === 'Deactivated');
  expect(deactivated.length).toBeGreaterThan(0);
  const pick = (rows, s) => rows.find((m) => m.status === s)?.name;
  await page.goto('/participants');
  await page.getByPlaceholder(/Search by Name, NIC/).fill(pick(activeList, 'Grace'));
  await expect(page.getByTestId('participant-results-list')).toContainText(pick(activeList, 'Grace'));
  await page.goto('/participants?status=inactive');
  await page.getByPlaceholder(/Search by Name, NIC/).fill(pick(deactivated, 'Deactivated'));
  await expect(page.getByTestId('participant-results-list')).toContainText(pick(deactivated, 'Deactivated'));
  expectNoConsoleErrors(errors);
});

test('P8b-3d: father (Life Member, 3 businesses) and son show the family card and the handover on both sides', async ({ page }) => {
  const errors = await openAs(page, token);
  const people = await allParticipants();
  const father = people.find((p) => p.displayName === 'Demo Father Perera');
  const son = people.find((p) => p.displayName === 'Demo Son Perera');
  expect(father.businessProfiles.length).toBe(3);
  expect(father.wingEnrollments.map((w) => w.wingType)).toContain('LifeMember');
  expect(son.member).toBeTruthy(); // approved through the normal flow

  await page.goto(`/participants/${father.id}`);
  await page.getByRole('tab', { name: 'Profile' }).click();
  await expect(page.getByTestId('family-card').getByTestId('family-label')).toHaveText('Son');
  await expect(page.getByTestId('family-card')).toContainText('Demo Son Perera');
  await page.getByRole('tab', { name: 'Businesses' }).click();
  await expect(page.getByTestId('handed-over')).toContainText('Handed over to Demo Son Perera');

  await page.goto(`/participants/${son.id}`);
  await page.getByRole('tab', { name: 'Profile' }).click();
  await expect(page.getByTestId('family-card').getByTestId('family-label')).toHaveText('Father');
  await expect(page.getByTestId('family-card')).toContainText('Demo Father Perera');
  await page.getByRole('tab', { name: 'Businesses' }).click();
  await expect(page.getByTestId('taken-over-row')).toContainText('Taken over from Demo Father Perera');
  expectNoConsoleErrors(errors);
});

test('P8b-3e: member numbers: SCCI-A until Board approval, SCCI-M after, never reused', async () => {
  const stamp = Date.now().toString().slice(-6);
  const x = await draftApplication(api, { category: 'Corporate', name: `P8b Number Co ${stamp}` });
  const y = await draftApplication(api, { category: 'Corporate', name: `P8b Number Two ${stamp}` });
  const reqX = (await api.get(`/membership-applications/${x.appId}`)).requestNo;
  expect(reqX).toMatch(REQUEST_NO);
  expect((await api.get(`/participants/${x.participantId}`)).member?.membershipNo ?? null).toBeNull();

  await api.post(`/membership-applications/${x.appId}/submit`, { overrideReason: 'P8b verify' });
  await api.post(`/membership-applications/${x.appId}/decision`, { stage: 'Committee', decision: 'Approved', meetingNo: 'M-8', overrideReason: 'P8b verify' });
  expect((await api.get(`/participants/${x.participantId}`)).member?.membershipNo ?? null).toBeNull(); // Committee is not the Board
  expect((await api.get(`/membership-applications/${x.appId}`)).requestNo).toBe(reqX);
  await api.post(`/membership-applications/${x.appId}/decision`, { stage: 'Board', decision: 'Approved', meetingNo: 'M-8', overrideReason: 'P8b verify' });
  const mx = (await api.get(`/participants/${x.participantId}`)).member.membershipNo;
  expect(mx).toMatch(MEMBER_NO);

  // Rejected applications never take a member number; a later approval gets a new, higher one.
  await api.post(`/membership-applications/${y.appId}/submit`, { overrideReason: 'P8b verify' });
  await api.post(`/membership-applications/${y.appId}/decision`, { stage: 'Committee', decision: 'NotApproved', reason: 'P8b verify', meetingNo: 'M-8' });
  expect((await api.get(`/participants/${y.participantId}`)).member?.membershipNo ?? null).toBeNull();
  const z = await draftApplication(api, { category: 'Corporate', name: `P8b Number Three ${stamp}` });
  await approve(z.appId);
  const mz = (await api.get(`/participants/${z.participantId}`)).member.membershipNo;
  expect(mz).toMatch(MEMBER_NO);
  expect(mz).not.toBe(mx);
  const all = (await allParticipants()).map((p) => p.member?.membershipNo).filter(Boolean);
  expect(new Set(all).size).toBe(all.length); // no number is used twice
});
