import { test, expect } from '@playwright/test';
import { API, apiClient, draftApplication, expectNoConsoleErrors, feeLine, login, openAs, randomNic, setFee, addFees, approvalRecord, YEAR } from './helpers';

// A setting is proved by what the system DOES after it changes, twice, not by the screen saving. Screen saving and the
// history entry of every card are in settings-all-work.spec.js; this spec restores every value it touches.

const SECTIONS = ['Chamber', 'Signatories', 'Membership', 'Lifecycle', 'YouthClub', 'Alerts'];
const CODES = ['IndividualNormal', 'Corporate', 'YouthBusinessClub', 'LifeMember'];
const original = {};
const fees = {};
let token;
let api;
let request;

test.beforeAll(async ({ playwright }) => {
  request = await playwright.request.newContext();
  token = await login(request);
  api = apiClient(request, token);
  for (const s of SECTIONS) original[s] = (await api.get(`/settings/${s}`)).value;
  for (const c of CODES) fees[c] = await feeLine(api, c);
});

test.afterAll(async () => {
  for (const s of SECTIONS) await api.put(`/settings/${s}`, { value: original[s], reason: 'Drive-system e2e: restore' });
  for (const c of CODES) if (fees[c]?.configured !== false) await setFee(api, c, fees[c].entranceFee ?? 0, fees[c].yearlyFee ?? 0);
});

const save = (section, patch, reason = `Drive-system ${section}`) =>
  api.put(`/settings/${section}`, { value: { ...original[section], ...patch }, reason });

const stamp = () => `${Date.now()}`.slice(-7);

/** A Board-approved Corporate member. */
async function member(label) {
  const { appId, participantId, name } = await draftApplication(api, { name: `${label} ${stamp()}` });
  await api.post(`/membership-applications/${appId}/submit`, {});
  for (const stage of ['Eligibility', 'Committee', 'Board']) {
    await api.post(`/membership-applications/${appId}/decision`, { stage, decision: 'Approved', meetingNo: 'DS-1' });
  }
  const p = await api.get(`/participants/${participantId}`);
  return { participantId, name, id: p.member.id, data: p.member };
}

const billed = async (m) => { await addFees(api, m.id); m.data = await reload(m); return m; };
const bill = (m, type) => m.data.payments.find((b) => (b.type ?? b.paymentType) === type);
const reload = async (m) => (await api.get(`/participants/${m.participantId}`)).member;

test('A chamber details drive the login page', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const n of [1, 2]) {
    const name = `Drive Chamber ${n} ${stamp()}`;
    const loginText = `Welcome text ${n} ${stamp()}`;
    await save('Chamber', { name, loginText });
    await page.goto('/login');
    await expect(page.locator('body')).toContainText(name, { ignoreCase: true });
    await expect(page.locator('body')).toContainText(loginText, { ignoreCase: true });
  }
  expectNoConsoleErrors(errors);
});

test('B signatories drive the audit report', async () => {
  for (const name of ['First Signer', 'Second Signer']) {
    const signatories = structuredClone(original.Signatories.signatories);
    signatories[0] = { ...signatories[0], name, title: 'Secretary' };
    await save('Signatories', { signatories });
    expect((await api.get('/dashboard/historical-report')).signatories[0].name).toBe(name);
  }
});

test('C fees drive new bills only; issued bills keep their amount; the history says who, old, new and why', async () => {
  await setFee(api, 'Corporate', 7000, 3000);
  const first = await billed(await member('Fee One'));
  expect(Number(bill(first, 'EntranceFee').amount)).toBe(7000);
  expect(Number(bill(first, 'AnnualFee').amount)).toBe(3000);

  await api.put('/fees/Corporate', { entranceFee: 8000, yearlyFee: 3500, year: YEAR, reason: 'Drive-system fee change', approval: approvalRecord() });
  const second = await billed(await member('Fee Two'));
  expect(Number(bill(second, 'EntranceFee').amount)).toBe(8000);
  expect(Number(bill(second, 'AnnualFee').amount)).toBe(3500);
  first.data = await reload(first);
  expect(Number(bill(first, 'EntranceFee').amount)).toBe(7000);
  expect(Number(bill(first, 'AnnualFee').amount)).toBe(3000);

  const entry = (await api.get('/fees/history?line=Corporate'))[0];
  expect(entry.reason).toBe('Drive-system fee change');
  expect(entry.changedBy).toBeTruthy();
  expect(JSON.stringify(entry.changes)).toContain('8000');

  // Joining a club bills nothing; the club fee added afterwards has the saved amount.
  for (const [amount, m] of [[1200, first], [1500, second]]) {
    await setFee(api, 'YouthBusinessClub', amount, 600);
    await api.put('/settings/YouthClub', { value: { ...original.YouthClub, maxAge: 80 }, reason: 'Drive-system club' });
    await api.post(`/participants/${m.participantId}/wing-enrollments`, { wingType: 'YouthBusinessClub', enrolledDate: new Date().toISOString().slice(0, 10) });
    m.data = await reload(m);
    expect(bill(m, 'YouthBusinessClubEntranceFee')).toBeUndefined();
    await addFees(api, m.id, ['YouthBusinessClubEntranceFee']);
    m.data = await reload(m);
    expect(Number(bill(m, 'YouthBusinessClubEntranceFee').amount)).toBe(amount);
  }
});

test('D validity years drive the valid-until date of the next approval', async () => {
  for (const years of [1, 3]) {
    await save('Membership', { defaultValidityYears: years });
    const m = await member(`Valid ${years}`);
    const from = Number(m.data.joinDate.slice(0, 4));
    expect(Number(m.data.validUntil.slice(0, 4)) - from).toBe(years);
  }
});

test('E Life Membership: the years setting drives the reason rule, the fee drives one bill', async () => {
  await save('Membership', { lifeMemberMinYears: 3 });
  const m = await member('Life Drive');
  await setFee(api, 'LifeMember', 22000, null);
  const asked = await api.post(`/participants/${m.participantId}/life-membership/requests`, {});
  await expect(api.post(`/life-membership/requests/${asked.id}/grant`, {})).rejects.toThrow(/Only 0 of 3 years/);

  await save('Membership', { lifeMemberMinYears: 0 });
  await setFee(api, 'LifeMember', 24000, null);
  const granted = await api.post(`/life-membership/requests/${asked.id}/grant`, {});
  expect(granted.lifeMemberNo).toBeTruthy();
  expect((await reload(m)).payments).toHaveLength(0); // the grant bills nothing
  const [added] = await addFees(api, m.id, ['LifeMemberEntranceFee']);
  expect(Number(added.amount)).toBe(24000);
  m.data = await reload(m);
  expect(m.data.payments.filter((b) => (b.type ?? b.paymentType) === 'LifeMemberEntranceFee')).toHaveLength(1);
  await expect(api.post(`/participants/${m.participantId}/life-membership/requests`, {})).rejects.toThrow(/already a Life Member/);
});

test('F expiry alert days and the alert switches drive the Dashboard fee cards', async () => {
  await setFee(api, 'Corporate', 7000, 3000);
  await save('Membership', { defaultValidityYears: 1 });
  const m = await billed(await member('Alert Drive')); // valid for one year, with unpaid bills
  const cards = async () => (await api.get('/dashboard/analytics')).fees;
  const ending = async () => (await cards()).endingSoon.some((r) => r.memberId === m.id);
  const unpaid = async () => (await cards()).unpaid.some((r) => r.memberId === m.id);

  // The setting is the window: this member (about a year left) is outside 30 days and inside 365.
  const left = Math.round((Date.parse(m.data.validUntil.slice(0, 10)) - Date.parse(new Date().toLocaleDateString("sv-SE"))) / 86400000);
  for (const days of [30, 365, 30]) {
    await save('Lifecycle', { expiryAlertDays: days });
    expect(await ending()).toBe(left <= days);
  }
  expect(await unpaid()).toBe(true);
  await save('Alerts', { showArrearsAlerts: false });
  expect(await unpaid()).toBe(false);
  await save('Alerts', { showArrearsAlerts: true });
  expect(await unpaid()).toBe(true);

  // Paying takes the member off the unpaid card.
  for (const b of m.data.payments) await api.post(`/members/${m.id}/payments/${b.id}/record`, { receiptNo: `DS-${stamp()}`, paymentMethod: 'Cash' });
  expect(await unpaid()).toBe(false);

  await save('Alerts', { showExpiryAlerts: false });
  expect((await cards()).endingSoonCount).toBe(0);
});

test('G Youth Club age limits drive who may join', async () => {
  const born = `${new Date().getFullYear() - 45}-01-01`;
  const person = await api.post('/participants/individuals', { displayName: `Age Drive ${stamp()}`, nic: randomNic(), mobile: '0771234567', district: 'Ratnapura', gender: 'Male', dateOfBirth: born });
  const join = () => api.post(`/participants/${person.id}/wing-enrollments`, { wingType: 'YouthBusinessClub', enrolledDate: new Date().toISOString().slice(0, 10) });
  await save('YouthClub', { maxAge: 40 });
  await expect(join()).rejects.toThrow(/40|age/i);
  await save('YouthClub', { maxAge: 50 });
  await join();
});

test('H a non-admin cannot change any setting or fee, and invalid values are refused with a message', async () => {
  const username = `ds.officer${stamp()}`;
  const temporary = `Temp-${stamp()}-Officer!`;
  const password = `Own-${stamp()}-Officer!`;
  await api.post('/admin/users', { username, displayName: 'Drive Officer', role: 'MembershipOfficer', temporaryPassword: temporary });
  const signIn = async (pw) => (await (await request.post(`${API}/auth/login`, { data: { username, password: pw } })).json()).token;
  const first = await signIn(temporary);
  await request.post(`${API}/auth/change-password`, { headers: { Authorization: `Bearer ${first}` }, data: { currentPassword: temporary, newPassword: password, confirmPassword: password } });
  const officer = await signIn(password);
  const put = (path, data, bearer) => request.put(`${API}${path}`, { headers: bearer ? { Authorization: `Bearer ${bearer}` } : {}, data });

  for (const section of [...SECTIONS, 'Scale']) {
    const value = (await api.get(`/settings/${section}`)).value;
    expect((await put(`/settings/${section}`, { value }, officer)).status(), `${section} officer`).toBe(403);
    expect((await put(`/settings/${section}`, { value })).status(), `${section} anonymous`).toBe(401);
  }
  expect((await put('/fees/Corporate', { entranceFee: 1, yearlyFee: 1 }, officer)).status()).toBe(403);
  expect((await put('/fees/Corporate', { entranceFee: 1, yearlyFee: 1 })).status()).toBe(401);

  const bad = [
    ['/settings/Chamber', { value: { ...original.Chamber, email: 'not-an-email' } }, /valid email/],
    ['/settings/Signatories', { value: { ...original.Signatories, seal: 'not an image' } }, /PNG or JPG/],
    ['/settings/Membership', { value: { ...original.Membership, defaultValidityYears: 0 } }, /between 1 and 10/],
    ['/settings/Membership', { value: { ...original.Membership, sabaragamuwaDistricts: [] } }, /at least one district/],
    ['/settings/Lifecycle', { value: { ...original.Lifecycle, gracePeriodDays: 999 } }, /between 0 and 365/],
    ['/settings/YouthClub', { value: { ...original.YouthClub, minAge: 40, maxAge: 30 } }, /above the minimum/],
    ['/settings/Alerts', { value: { ...original.Alerts, staleApplicationDays: -1 } }, /between/],
    ['/fees/Corporate', { entranceFee: -1, yearlyFee: 1, year: YEAR, reason: 'Negative', approval: approvalRecord() }, /./],
  ];
  for (const [path, data, message] of bad) {
    const r = await put(path, data, token);
    expect(r.status(), path).toBe(400);
    expect(await r.text(), path).toMatch(message);
  }
});
