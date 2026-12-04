// UX restructuring: intake wizard, row-level quick actions, dashboard widget, command palette, breadcrumbs.
// Business rules and permission gates are unchanged; these tests prove the NEW ways of reaching actions honour them.
import { expect, test } from '@playwright/test';
import {
  ALL_PERMISSIONS, apiClient, applicationInStatus, approvedMember, authed, createIndividual, mainNav, pick,
  reviewArrears, signToken, uid,
} from './helpers.js';

const P = (name) => `Permission:Membership.${name}`;
const without = (...names) => ALL_PERMISSIONS.filter((p) => !names.map(P).includes(p));
const paletteInput = (page) => page.getByTestId('command-palette').locator('input');
const menuFor = (page, name) => page.getByRole('button', { name: `Actions for ${name}` });

async function registerInWizard(page, { nic, name = 'Wizard Person' }) {
  await page.fill('#displayName', name);
  await page.fill('#nic', nic);
  await page.fill('#dateOfBirth', '1990-01-01');
  await page.fill('#mobile', '0771234567');
  await page.fill('#email', 'w@example.lk');
  await page.getByRole('button', { name: 'Register individual' }).click();
  await expect(page.getByText('Step 2: Business')).toBeVisible();
}

// ---------------------------------------------------------------------------------------------------
test.describe('intake wizard (one route, Journey A)', () => {
  test('a new applicant goes from registration to a member without ever leaving /intake/new', async ({ page }) => {
    await authed(page);
    const paths = [];
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) paths.push(new URL(f.url()).pathname); });
    await page.goto('/');
    await mainNav(page).getByRole('link', { name: 'New Intake' }).click();
    await expect(page).toHaveURL(/\/intake\/new$/);

    const nic = `NIC${uid()}`;
    // Step 1
    await registerInWizard(page, { nic });
    await expect(page).toHaveURL(/\/intake\/new$/);
    await expect(page.getByTestId('intake-applicant')).toContainText('Wizard Person');

    // Step 2: TWO businesses in a row ("Add another"), no reload between them
    await page.fill('#businessRegistrationNo', 'BIZ-1');
    await page.getByRole('button', { name: 'Add business' }).click();
    await expect(page.getByRole('cell', { name: 'BIZ-1' })).toBeVisible();
    await expect(page.locator('#businessRegistrationNo')).toHaveValue(''); // form is blank again
    await expect(page.getByText('Add another business')).toBeVisible();
    await page.fill('#businessRegistrationNo', 'BIZ-2');
    await page.getByRole('button', { name: 'Add business' }).click();
    await expect(page.getByRole('cell', { name: 'BIZ-2' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    // Step 3: TWO representatives in one step, plus a wing
    await expect(page.getByText('Step 3: Representatives & Wings')).toBeVisible();
    for (const name of ['First Rep', 'Second Rep']) {
      await page.fill('#name', name);
      await pick(page, 'role', 'Owner');
      await page.getByRole('button', { name: 'Add representative' }).click();
      await expect(page.getByTestId('intake-representatives')).toContainText(name);
    }
    await expect(page.getByTestId('intake-representatives').locator('li')).toHaveCount(2);
    await pick(page, 'wingType', 'Womens Wing');
    await page.getByRole('button', { name: 'Enrol', exact: true }).click();
    await expect(page.getByTestId('intake-wings')).toContainText('Womens Wing');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    // Step 4
    await expect(page.getByText('Step 4: Application')).toBeVisible();
    await pick(page, 'categoryApplied', 'Individual Normal');
    await page.getByRole('button', { name: 'Create draft application' }).click();
    await page.getByLabel('Reason to join').fill('Networking');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByTestId('reason-chips').getByText('Networking')).toBeVisible();
    await pick(page, 'type', 'National Identity Card');
    await page.fill('#fileReference', 'nic.pdf');
    await page.getByRole('button', { name: 'Save document' }).click();
    await expect(page.getByText('Attached')).toBeVisible();
    await page.getByRole('button', { name: 'Continue to submit' }).click();

    // Step 5: submit, then (this user may decide) continue inline
    await expect(page.getByText('Step 5: Submit')).toBeVisible();
    await page.getByRole('button', { name: 'Submit application' }).click();
    await expect(page.getByText('Submitted on')).toBeVisible();
    await pick(page, 'eligibility', 'Eligible');
    await page.getByRole('button', { name: 'Record eligibility' }).click();
    const committee = page.locator('div.rounded-lg.border', { hasText: 'Membership Development Committee' }).first();
    await committee.locator('#meetingNo').fill('MDC-1');
    await committee.locator('button[role=combobox]').click();
    await page.getByRole('option', { name: 'Approved', exact: true }).click();
    await committee.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Committee approval recorded.')).toBeVisible();
    const board = page.locator('div.rounded-lg.border', { hasText: 'Board of Directors' }).first();
    await board.locator('#meetingNo').fill('BOD-1');
    await board.locator('button[role=combobox]').click();
    await page.getByRole('option', { name: 'Approved', exact: true }).click();
    await board.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Board approval recorded.')).toBeVisible();
    await page.getByLabel('Membership no.').last().fill(`MEM-${uid()}`);
    await page.getByRole('button', { name: 'Approve & create member' }).click();

    // everything so far happened on ONE route
    expect([...new Set(paths)]).toEqual(['/', '/intake/new']);
    await page.getByRole('link', { name: 'Open the new member record' }).click();
    await expect(page).toHaveURL(/\/members\/[0-9a-f-]{36}$/);
    await expect(page.getByText('Pending Activation')).toBeVisible();
  });

  test('going back to earlier steps shows what was already entered, and forward is blocked until reached', async ({ page }) => {
    await authed(page);
    await page.goto('/intake/new');
    const stepper = page.getByTestId('intake-stepper');
    const step = (name) => stepper.getByRole('button', { name });

    // before anything is registered only step 1 is reachable
    await expect(step('Participant')).toBeEnabled();
    for (const later of ['Business', 'Representatives & Wings', 'Application', 'Submit']) await expect(step(later)).toBeDisabled();

    await registerInWizard(page, { nic: `NIC${uid()}`, name: 'Back Nav' });
    await page.fill('#businessRegistrationNo', 'KEEP-ME');
    await page.getByRole('button', { name: 'Add business' }).click();
    await expect(page.getByRole('cell', { name: 'KEEP-ME' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.fill('#name', 'Kept Rep');
    await pick(page, 'role', 'Owner');
    await page.getByRole('button', { name: 'Add representative' }).click();
    await expect(page.getByTestId('intake-representatives')).toContainText('Kept Rep');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await pick(page, 'categoryApplied', 'Corporate');
    await page.getByRole('button', { name: 'Create draft application' }).click();
    await page.getByLabel('Reason to join').fill('Kept reason');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByTestId('reason-chips').getByText('Kept reason')).toBeVisible();

    // steps 1-4 reached; step 5 is not
    await expect(step('Submit')).toBeDisabled();

    // back to Business: the business is still there, applicant header intact, URL unchanged
    await step('Business').click();
    await expect(page.getByRole('cell', { name: 'KEEP-ME' })).toBeVisible();
    await expect(page.getByTestId('intake-applicant')).toContainText('Back Nav');
    // back to Representatives: still listed
    await step('Representatives & Wings').click();
    await expect(page.getByTestId('intake-representatives')).toContainText('Kept Rep');
    // back to Participant: reviewed, not re-registered
    await step('Participant').click();
    await expect(page.getByTestId('intake-participant-review')).toContainText('Back Nav');
    // forward again to the application: reasons kept, no second draft offered
    await step('Application').click();
    await expect(page.getByTestId('reason-chips').getByText('Kept reason')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create draft application' })).toHaveCount(0);
    await expect(page).toHaveURL(/\/intake\/new$/);
  });

  test('optional steps are skipped with an explicit, visible action', async ({ page }) => {
    await authed(page);
    await page.goto('/intake/new');
    await registerInWizard(page, { nic: `NIC${uid()}` });
    await page.getByRole('button', { name: 'Skip this step' }).click(); // business
    await expect(page.getByText('Step 3: Representatives & Wings')).toBeVisible();
    await page.getByRole('button', { name: 'Skip this step' }).click(); // reps / wings
    await expect(page.getByText('Step 4: Application')).toBeVisible();
  });

  test('a refresh in the middle keeps the applicant and the step', async ({ page }) => {
    await authed(page);
    await page.goto('/intake/new');
    await registerInWizard(page, { nic: `NIC${uid()}`, name: 'Refresh Me' });
    await page.reload();
    await expect(page.getByTestId('intake-applicant')).toContainText('Refresh Me');
    await expect(page.getByText('Step 2: Business')).toBeVisible();
    await page.getByRole('button', { name: 'Start over' }).click();
    await expect(page.getByText('Step 1: Participant')).toBeVisible();
    await expect(page.getByTestId('intake-applicant')).toHaveCount(0);
  });

  test('an already-registered participant can be picked instead of registering again', async ({ page, request }) => {
    const existing = await createIndividual(apiClient(request), { displayName: 'Already Here' });
    await authed(page);
    await page.goto('/intake/new');
    await page.getByRole('tab', { name: 'Already registered' }).click();
    await page.getByLabel('Search by NIC or registration number').fill(existing.identifier);
    await page.getByRole('button', { name: 'Select' }).click();
    await expect(page.getByText('Step 2: Business')).toBeVisible();
    await expect(page.getByTestId('intake-applicant')).toContainText('Already Here');
  });

  test('a user who cannot approve ends the wizard with "what happens next" and a link back to the application', async ({ page }) => {
    const intakeOfficer = signToken({ name: 'Intake Officer', permissions: without('Application.RecordEligibility', 'Application.RecordApproval', 'Application.Approve') });
    await authed(page, intakeOfficer);
    await page.goto('/intake/new');
    await registerInWizard(page, { nic: `NIC${uid()}` });
    await page.getByRole('button', { name: 'Skip this step' }).click();
    await page.getByRole('button', { name: 'Skip this step' }).click();
    await pick(page, 'categoryApplied', 'Individual Normal');
    await page.getByRole('button', { name: 'Create draft application' }).click();
    await page.getByRole('button', { name: 'Continue to submit' }).click();
    await page.getByRole('button', { name: 'Submit application' }).click();

    await expect(page.getByTestId('what-happens-next')).toBeVisible();
    await expect(page.locator('#eligibility')).toHaveCount(0); // no decision forms for this user
    await expect(page.getByText('Approvals', { exact: true })).toHaveCount(0);
    const link = page.getByRole('link', { name: 'Open the application' });
    await expect(link).toHaveAttribute('href', /\/applications\/[0-9a-f-]{36}$/);
  });

  test('Submit is blocked in the wizard while a mandatory document has no file (BR-024 unchanged)', async ({ page }) => {
    await authed(page);
    await page.goto('/intake/new');
    await registerInWizard(page, { nic: `NIC${uid()}` });
    await page.getByRole('button', { name: 'Skip this step' }).click();
    await page.getByRole('button', { name: 'Skip this step' }).click();
    await pick(page, 'categoryApplied', 'Individual Normal');
    await page.getByRole('button', { name: 'Create draft application' }).click();
    await pick(page, 'type', 'National Identity Card');
    await page.getByRole('button', { name: 'Save document' }).click(); // mandatory, no file
    await page.getByRole('button', { name: 'Continue to submit' }).click();
    await expect(page.getByRole('button', { name: 'Submit application' })).toBeDisabled();
    await expect(page.getByText('Missing a file for: National Identity Card')).toBeVisible();
  });

  test('the wizard route is guarded by Participant.Register, and hidden from users without it', async ({ page }) => {
    await authed(page, signToken({ permissions: [P('Participant.Search')] }));
    await page.goto('/');
    await expect(mainNav(page).getByRole('link', { name: 'New Intake' })).toHaveCount(0);
    await page.goto('/intake/new');
    await expect(page).toHaveURL('/');
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('row-level quick actions (Journeys B and C)', () => {
  async function memberInArrears(a, { name, overdueOnly = true }) {
    const { member } = await approvedMember(a, { displayName: name });
    const entrance = await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'EntranceFee' });
    await a.post(`/members/${member.id}/payments/${entrance.id}/record`, { receiptNo: 'E-1' });
    const overdue = await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'AnnualFee', dueDate: '2026-01-31' });
    if (!overdueOnly) await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'AnnualFee', dueDate: '2026-12-31' });
    return { member, overdue };
  }

  test('record a payment straight from the arrears table, without opening the member page', async ({ page, request }) => {
    const a = apiClient(request);
    const name = `Quick Payer ${uid()}`;
    const { member } = await memberInArrears(a, { name });
    expect(reviewArrears('2026-09-30').membersMovedToArrears).toBeGreaterThanOrEqual(1);

    await authed(page);
    await page.goto('/arrears');
    const row = page.getByRole('row').filter({ hasText: name });
    await expect(row).toContainText('2,000.00');

    await menuFor(page, name).click();
    await page.getByRole('menuitem', { name: 'Record payment' }).click();
    await expect(page.getByRole('dialog')).toContainText(name);
    await page.fill('#receiptNo', 'QUICK-1');
    await page.getByRole('dialog').getByRole('button', { name: 'Record payment' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/\/arrears$/); // never left the report
    await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(0); // paid up -> off the report
    expect((await a.get(`/members/${member.id}`)).arrearsBalance).toBe(0);
  });

  test('the oldest OVERDUE payment is pre-selected, and another outstanding payment can be chosen', async ({ page, request }) => {
    const a = apiClient(request);
    const name = `Two Payments ${uid()}`;
    const { member, overdue } = await memberInArrears(a, { name, overdueOnly: false });
    reviewArrears('2026-09-30');

    await authed(page);
    await page.goto('/arrears');
    await menuFor(page, name).click();
    await page.getByRole('menuitem', { name: 'Record payment' }).click();
    const picker = page.getByRole('dialog').getByRole('combobox', { name: 'Payment' });
    await expect(picker).toContainText('Overdue'); // the overdue one, not the Due one
    await expect(picker).toContainText('31 Jan 2026');

    await page.fill('#receiptNo', 'OLDEST-1');
    await page.getByRole('dialog').getByRole('button', { name: 'Record payment' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const after = await a.get(`/members/${member.id}`);
    expect(after.payments.find((p) => p.id === overdue.id)).toMatchObject({ status: 'Paid', receiptNo: 'OLDEST-1' });
    expect(after.payments.filter((p) => p.status === 'Due')).toHaveLength(1); // the other one untouched
  });

  test('the action honours the SAME permission: without RecordPayment only "Open member" is offered', async ({ page, request }) => {
    const a = apiClient(request);
    const name = `No Pay ${uid()}`;
    await memberInArrears(a, { name });
    reviewArrears('2026-09-30');
    await authed(page, signToken({ permissions: [P('Member.ViewArrears'), P('Member.View')] }));
    await page.goto('/arrears');
    await menuFor(page, name).click();
    await expect(page.getByRole('menuitem', { name: 'Record payment' })).toHaveCount(0);
    await page.getByRole('menuitem', { name: 'Open member' }).click();
    await expect(page).toHaveURL(/\/members\/[0-9a-f-]{36}$/);
  });

  test('record an approval from the participant\'s Applications tab, only where a decision is waiting', async ({ page, request }) => {
    const a = apiClient(request);
    const { participant, app } = await applicationInStatus(a, 'UnderReview');
    await authed(page);
    await page.goto(`/participants/${participant.id}`);
    await page.getByRole('tab', { name: 'Applications' }).click();

    const menu = page.getByRole('button', { name: /Actions for .* application/ });
    await menu.click();
    await page.getByRole('menuitem', { name: 'Record approval' }).click();
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Membership Development Committee' })).toBeVisible();
    await page.fill('#meetingNo', 'ROW-1');
    await pick(page, 'decision', 'Approved');
    await page.getByRole('dialog').getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(new RegExp(`/participants/${participant.id}$`)); // never navigated away

    // now the BOARD is next
    await menu.click();
    await page.getByRole('menuitem', { name: 'Record approval' }).click();
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Board of Directors' })).toBeVisible();
    await page.fill('#meetingNo', 'ROW-2');
    await pick(page, 'decision', 'Approved');
    await page.getByRole('dialog').getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // both decisions in: nothing left to record, so the action is no longer offered
    await expect(page.getByRole('button', { name: /Actions for .* application/ })).toHaveCount(0);
    expect((await a.get(`/membership-applications/${app.id}`)).status).toBe('BoardApproved');
  });

  test('no dead action: Draft, Submitted and Rejected applications, and users without RecordApproval, get no menu', async ({ page, request }) => {
    const a = apiClient(request);
    const person = await createIndividual(a);
    await applicationInStatus(a, 'Draft', { participant: person });
    await applicationInStatus(a, 'Submitted', { participant: person });
    const rejected = await a.post('/membership-applications', { participantId: person.id, categoryApplied: 'IndividualNormal' });
    await a.post(`/membership-applications/${rejected.id}/submit`);
    await a.post(`/membership-applications/${rejected.id}/eligibility`, { eligibility: 'NotEligible', notes: 'no' });

    await authed(page);
    await page.goto(`/participants/${person.id}`);
    await page.getByRole('tab', { name: 'Applications' }).click();
    await expect(page.locator('tbody tr')).toHaveCount(3);
    await expect(page.getByRole('button', { name: /Actions for/ })).toHaveCount(0);

    const { participant: actionable } = await applicationInStatus(a, 'UnderReview');
    const viewer = await page.context().newPage();
    await viewer.addInitScript((t) => localStorage.setItem('scci_membership_token', t), signToken({ permissions: without('Application.RecordApproval') }));
    await viewer.goto(`/participants/${actionable.id}`);
    await viewer.getByRole('tab', { name: 'Applications' }).click();
    await expect(viewer.locator('tbody tr')).toHaveCount(1);
    await expect(viewer.getByRole('button', { name: /Actions for/ })).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('dashboard: recent applications needing approval', () => {
  test('shows an application you opened that awaits a decision, and records it inline', async ({ page, request }) => {
    const a = apiClient(request);
    const person = await createIndividual(a, { displayName: `Widget ${uid()}` });
    const { app } = await applicationInStatus(a, 'UnderReview', { participant: person });
    await authed(page);
    await page.goto(`/applications/${app.id}`); // opening it is what puts it on the widget
    await expect(page.getByText('The Membership Development Committee approves first')).toBeVisible();
    await mainNav(page).getByRole('link', { name: 'Dashboard' }).click();

    const widget = page.getByTestId('recent-applications');
    await expect(widget.getByRole('link', { name: person.displayName })).toBeVisible();
    await menuFor(page, person.displayName).click();
    await page.getByRole('menuitem', { name: 'Record approval' }).click();
    await page.fill('#meetingNo', 'DASH-1');
    await pick(page, 'decision', 'Approved');
    await page.getByRole('dialog').getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL('/'); // still on the dashboard
    expect((await a.get(`/membership-applications/${app.id}`)).status).toBe('CommitteeApproved');
  });

  test('applications that are not actionable are not listed, and the widget explains an empty list', async ({ page, request }) => {
    const a = apiClient(request);
    const { app: draft } = await applicationInStatus(a, 'Draft');
    await authed(page);
    await page.goto(`/applications/${draft.id}`);
    await mainNav(page).getByRole('link', { name: 'Dashboard' }).click();
    const widget = page.getByTestId('recent-applications');
    await expect(widget).toBeVisible();
    await expect(widget.locator('tbody tr')).toHaveCount(0); // the Draft is not offered
  });

  test('the widget is absent for users who cannot record approvals', async ({ page }) => {
    await authed(page, signToken({ permissions: without('Application.RecordApproval') }));
    await page.goto('/');
    await expect(page.getByTestId('current-user')).toBeVisible();
    await expect(page.getByTestId('recent-applications')).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('command palette (Ctrl/Cmd+K)', () => {
  test('from a non-search page, Ctrl+K -> type a NIC -> Enter opens that participant', async ({ page, request }) => {
    const person = await createIndividual(apiClient(request), { displayName: 'Palette Person' });
    await authed(page);
    await page.goto('/arrears'); // not the search page
    await page.keyboard.press('Control+k');
    await expect(page.getByTestId('command-palette')).toBeVisible();
    await paletteInput(page).fill(person.identifier);
    await expect(page.getByText('Palette Person')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/participants/${person.id}$`));
    await expect(page.getByRole('heading', { name: 'Palette Person' })).toBeVisible();
    await expect(page.getByTestId('command-palette')).toHaveCount(0); // closed after choosing
  });

  test('the header button opens it too, and it also jumps to pages', async ({ page }) => {
    await authed(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Quick find (Ctrl+K)' }).click();
    await expect(page.getByTestId('command-palette')).toBeVisible();
    await paletteInput(page).fill('arrears');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/arrears$/);
  });

  test('it is a modal, not a route: opening it mid-form does not lose what was typed', async ({ page }) => {
    await authed(page);
    await page.goto('/intake/new');
    await page.fill('#displayName', 'Half Typed');
    await page.fill('#nic', 'HALF123');
    await page.keyboard.press('Control+k'); // works even while focus is in an input
    await expect(page.getByTestId('command-palette')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('command-palette')).toHaveCount(0);
    await expect(page).toHaveURL(/\/intake\/new$/);
    await expect(page.locator('#displayName')).toHaveValue('Half Typed');
    await expect(page.locator('#nic')).toHaveValue('HALF123');
  });

  test('an unknown number says so; and users without Participant.Search only get page shortcuts', async ({ page }) => {
    await authed(page);
    await page.goto('/');
    await page.keyboard.press('Control+k');
    await paletteInput(page).fill('NO-SUCH-NIC-123');
    await expect(page.getByText('No participant with the number "NO-SUCH-NIC-123".')).toBeVisible();

    const limited = await page.context().newPage();
    await limited.addInitScript((t) => localStorage.setItem('scci_membership_token', t), signToken({ permissions: [P('Member.ViewArrears')] }));
    await limited.goto('/');
    await limited.keyboard.press('Control+k');
    const options = limited.getByTestId('command-palette').getByRole('option');
    await expect(options.filter({ hasText: 'Arrears Report' })).toHaveCount(1);
    await expect(options.filter({ hasText: 'Search Participant' })).toHaveCount(0); // no Participant.Search
    await expect(limited.getByText('Participant search matches')).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('breadcrumbs and "back to" links', () => {
  test('follow the path taken, and Back goes to the participant just visited', async ({ page, request }) => {
    const a = apiClient(request);
    const { participant, app } = await applicationInStatus(a, 'Submitted', { participant: await createIndividual(a, { displayName: 'Crumb Person' }) });
    await authed(page);
    await page.goto('/');
    await expect(page.getByTestId('breadcrumbs')).toHaveCount(0); // none on the dashboard

    await mainNav(page).getByRole('link', { name: 'Search Participant' }).click();
    await page.getByLabel('Search by NIC or registration number').fill(participant.identifier);
    await page.getByRole('link', { name: 'Open' }).click();
    await page.getByRole('tab', { name: 'Applications' }).click();
    await page.getByRole('link', { name: 'Open' }).click();
    await expect(page).toHaveURL(new RegExp(`/applications/${app.id}$`));

    const crumbs = page.getByTestId('breadcrumbs');
    await expect(crumbs.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Dashboard');
    await expect(crumbs).toContainText('Search Participants');
    await expect(crumbs).toContainText('Crumb Person');
    await expect(crumbs.getByRole('listitem').last()).toContainText('Individual Normal application');

    const back = page.getByTestId('breadcrumb-back');
    await expect(back).toContainText('Back to Crumb Person');
    await back.click();
    await expect(page).toHaveURL(new RegExp(`/participants/${participant.id}$`));
    await expect(page.getByRole('heading', { name: 'Crumb Person' })).toBeVisible();
  });

  test('landing on an application or member DIRECTLY still backs out to its participant, not a dead end', async ({ page, request }) => {
    const a = apiClient(request);
    const { participant, member } = await approvedMember(a, { displayName: 'Deep Link' });
    const { app } = await applicationInStatus(a, 'Draft', { participant });
    await authed(page);

    await page.goto(`/applications/${app.id}`); // typed URL / palette / bookmark
    await expect(page.getByTestId('breadcrumb-back')).toContainText('Back to Deep Link');
    await page.getByTestId('breadcrumb-back').click();
    await expect(page).toHaveURL(new RegExp(`/participants/${participant.id}$`));

    await page.goto(`/members/${member.id}`);
    await expect(page.getByTestId('breadcrumb-back')).toContainText('Back to Deep Link');
    await page.getByTestId('breadcrumb-back').click();
    await expect(page).toHaveURL(new RegExp(`/participants/${participant.id}$`));
  });

  test('a participant appears once even after participant -> application -> member', async ({ page, request }) => {
    const a = apiClient(request);
    const { participant, app, member } = await approvedMember(a, { displayName: 'Once Only' });
    await authed(page);
    await page.goto(`/participants/${participant.id}`);
    await page.getByRole('tab', { name: 'Applications' }).click();
    await page.getByRole('link', { name: 'Open' }).click();
    await page.getByRole('link', { name: 'Open the new member record' }).click();
    await expect(page).toHaveURL(new RegExp(`/members/${member.id}$`));
    const items = await page.getByTestId('breadcrumbs').getByRole('listitem').allInnerTexts();
    expect(items.filter((t) => t.includes('Once Only'))).toHaveLength(1);
    expect(app.id).toBeTruthy();
  });

  test('the palette / sidebar restart the trail from the new destination', async ({ page, request }) => {
    const person = await createIndividual(apiClient(request), { displayName: 'Restart Trail' });
    await authed(page);
    await page.goto(`/participants/${person.id}`);
    await mainNav(page).getByRole('link', { name: 'Arrears Report' }).click();
    const items = await page.getByTestId('breadcrumbs').getByRole('listitem').allInnerTexts();
    expect(items).toEqual(['Dashboard', 'Arrears Report']);
  });

  test('the standalone /applications/new page still offers an inline participant picker (no dead end)', async ({ page }) => {
    await authed(page);
    await page.goto('/applications/new');
    await expect(page.getByText('Find the applicant first.')).toBeVisible();
    await expect(page.getByLabel('Search by NIC or registration number')).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('browse all participants (pick without knowing the NIC)', () => {
  test('the search page lists everyone, members and non-members, and paginates (deterministic 25-person list)', async ({ page }) => {
    const everyone = Array.from({ length: 25 }, (_, i) => ({
      id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
      type: i % 2 ? 'Organisation' : 'Individual',
      identifier: `ID${String(i + 1).padStart(2, '0')}`,
      displayName: `Person ${String(i + 1).padStart(2, '0')}`,
      isMember: i % 3 === 0,
    }));
    await authed(page);
    await page.route('**/api/participants?*', (route) => {
      const url = new URL(route.request().url());
      const pageNo = Number(url.searchParams.get('page'));
      const size = Number(url.searchParams.get('pageSize'));
      return route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ items: everyone.slice((pageNo - 1) * size, pageNo * size), total: 25, page: pageNo, pageSize: size }),
      });
    });
    await page.goto('/participants');

    const list = page.getByTestId('participant-list');
    const summary = page.getByTestId('participant-list-summary');
    const next = page.getByRole('button', { name: 'Next page' });
    const previous = page.getByRole('button', { name: 'Previous page' });

    await expect(list.locator('li')).toHaveCount(10);
    await expect(summary).toHaveText('Page 1 of 3 - 25 participants');
    await expect(list.locator('li').first()).toContainText('Person 01');
    await expect(previous).toBeDisabled();
    // members and non-members appear together
    await expect(list.getByText('Member', { exact: true }).first()).toBeVisible();
    await expect(list.getByText('Non-member').first()).toBeVisible();

    await next.click();
    await expect(summary).toHaveText('Page 2 of 3 - 25 participants');
    await expect(list.locator('li').first()).toContainText('Person 11');
    await next.click();
    await expect(summary).toHaveText('Page 3 of 3 - 25 participants');
    await expect(list.locator('li')).toHaveCount(5); // the short last page
    await expect(next).toBeDisabled();
    await previous.click();
    await expect(list.locator('li').first()).toContainText('Person 11');
    await expect(next).toBeEnabled();
  });

  test('rows open the participant', async ({ page, request }) => {
    await createIndividual(apiClient(request), { displayName: `Aaa Open ${uid()}` });
    await authed(page);
    await page.goto('/participants');
    await page.getByTestId('participant-list').getByRole('link', { name: 'Open' }).first().click();
    await expect(page).toHaveURL(/\/participants\/[0-9a-f-]{36}$/);
  });

  test('typing replaces the list with search results, clearing brings the list back', async ({ page, request }) => {
    const person = await createIndividual(apiClient(request), { displayName: 'Only Match' });
    await authed(page);
    await page.goto('/participants');
    await expect(page.getByTestId('participant-list')).toBeVisible();
    const box = page.getByLabel('Search by NIC or registration number');
    await box.fill(person.identifier);
    await expect(page.getByTestId('search-results').locator('li')).toHaveCount(1);
    await expect(page.getByTestId('participant-list')).toHaveCount(0);
    await box.fill('');
    await expect(page.getByTestId('participant-list')).toBeVisible();
    await expect(page.getByTestId('search-results')).toHaveCount(0);
  });

  test('the intake wizard\'s "Already registered" tab lets you pick from the list', async ({ page, request }) => {
    const person = await createIndividual(apiClient(request), { displayName: `Aaa Pick ${uid()}` });
    await authed(page);
    await page.goto('/intake/new');
    await page.getByRole('tab', { name: 'Already registered' }).click();
    await expect(page.getByTestId('participant-list')).toBeVisible();
    // page through nothing: "Aaa" sorts first, so the person is on page 1
    await page.getByTestId('participant-list').locator('li').filter({ hasText: person.displayName }).getByRole('button', { name: 'Select' }).click();
    await expect(page.getByText('Step 2: Business')).toBeVisible();
    await expect(page.getByTestId('intake-applicant')).toContainText(person.displayName);
  });

  test('the New Application picker offers the list too', async ({ page, request }) => {
    const person = await createIndividual(apiClient(request), { displayName: `Aab Pick ${uid()}` });
    await authed(page);
    await page.goto('/applications/new');
    await page.getByTestId('participant-list').locator('li').filter({ hasText: person.displayName }).getByRole('button', { name: 'Select' }).click();
    await expect(page.getByText(person.displayName)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create draft application' })).toBeVisible();
  });

  test('an empty system says so; a failing list shows an error, not a blank page', async ({ page }) => {
    await authed(page);
    await page.route('**/api/participants?*', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [], total: 0, page: 1, pageSize: 10 }) }));
    await page.goto('/participants');
    await expect(page.getByText('No participants registered yet')).toBeVisible();

    await page.unroute('**/api/participants?*');
    await page.route('**/api/participants?*', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"name":"X","message":"boom"}}' }));
    await page.reload();
    await expect(page.getByText('Could not load the participant list.')).toBeVisible();
  });

  test('without Participant.Search the picker explains it instead of erroring', async ({ page }) => {
    await authed(page, signToken({ permissions: [P('Application.Create'), P('Participant.View')] }));
    await page.goto('/applications/new'); // picker is reachable with Application.Create, but listing needs Participant.Search
    await expect(page.getByText('Find the applicant first.')).toBeVisible();
    await expect(page.getByText('You do not have permission to browse the participant list.')).toBeVisible();
    await expect(page.getByText('Could not load the participant list.')).toHaveCount(0);
  });
});
