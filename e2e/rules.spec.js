// Business-rule QA (frontend): each test asserts one specific rule from the audit checklist.
import { expect, test } from '@playwright/test';
import {
  ALL_PERMISSIONS, apiClient, applicationInStatus, approvedMember, authed, createIndividual, createOrganisation,
  mainNav, pick, reviewArrears, signToken, uid,
} from './helpers.js';

const dialog = (page) => page.getByRole('dialog');
const P = (name) => `Permission:Membership.${name}`;
const postBody = async (page, urlPart, action) => {
  const pending = page.waitForRequest((r) => r.method() === 'POST' && r.url().includes(urlPart));
  await action();
  return (await pending).postDataJSON();
};

// ---------------------------------------------------------------------------------------------------
test.describe('sidebar and route guards for different permission combinations', () => {
  const links = (page) => mainNav(page).getByRole('link');

  const cases = [
    {
      name: 'application creator + arrears viewer',
      permissions: [P('Application.Create'), P('Member.ViewArrears')],
      visible: ['Dashboard', 'New Application', 'Arrears Report'],
      hidden: ['Search Participant'],
    },
    {
      name: 'participant searcher only',
      permissions: [P('Participant.Search')],
      visible: ['Dashboard', 'Search Participant'],
      hidden: ['New Application', 'Arrears Report'],
    },
    {
      name: 'member viewer only (Member.View is not enough for the arrears report)',
      permissions: [P('Member.View')],
      visible: ['Dashboard'],
      hidden: ['Search Participant', 'New Application', 'Arrears Report'],
    },
  ];

  for (const c of cases) {
    test(`${c.name}: exactly the right links are shown`, async ({ page }) => {
      await authed(page, signToken({ permissions: c.permissions }));
      await page.goto('/');
      for (const name of c.visible) await expect(links(page).filter({ hasText: name })).toHaveCount(1);
      for (const name of c.hidden) await expect(links(page).filter({ hasText: name })).toHaveCount(0);
    });
  }

  test('typing a guarded URL directly redirects when the specific permission is missing', async ({ page }) => {
    await authed(page, signToken({ permissions: [P('Participant.Search')] }));
    for (const guarded of ['/applications/new', '/arrears', '/participants/00000000-0000-4000-8000-000000000000',
      '/applications/00000000-0000-4000-8000-000000000000', '/members/00000000-0000-4000-8000-000000000000']) {
      await page.goto(guarded);
      await expect(page).toHaveURL('/');
    }
    await page.goto('/participants'); // the one it DOES hold
    await expect(page).toHaveURL(/\/participants$/);
  });

  test('typing any guarded URL while unauthenticated goes to /login', async ({ page }) => {
    for (const guarded of ['/arrears', '/members/x', '/applications/new']) {
      await page.goto(guarded);
      await expect(page).toHaveURL(/\/login$/);
    }
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('parseApiError uses the backend\'s real {error:{name,message,details}} shape', () => {
  async function submitIndividual(page) {
    await authed(page);
    await page.goto('/participants');
    await page.getByRole('button', { name: 'Register Individual' }).click();
    await page.fill('#displayName', 'Err Case');
    await page.fill('#nic', `NIC${uid()}`);
    await page.fill('#dateOfBirth', '1990-01-01');
    await page.fill('#mobile', '0771234567');
    await page.fill('#email', 'e@example.lk');
    await dialog(page).getByRole('button', { name: 'Register individual' }).click();
  }

  test('a 400 with zod issues is shown as "message (path: issue)", not garbled', async ({ page }) => {
    await page.route('**/api/participants/individuals', (route) =>
      route.fulfill({
        status: 400, contentType: 'application/json',
        body: JSON.stringify({ error: { name: 'ValidationError', message: 'Request validation failed', details: [{ path: ['body', 'mobile'], message: 'Too short' }] } }),
      }));
    await submitIndividual(page);
    await expect(page.locator('[role=status]').filter({ hasText: 'Request validation failed (body.mobile: Too short)' })).toBeVisible();
  });

  test('a 422 domain error shows its message verbatim', async ({ page }) => {
    await page.route('**/api/participants/individuals', (route) =>
      route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ error: { name: 'DomainRuleError', message: 'Some business rule was violated' } }) }));
    await submitIndividual(page);
    await expect(page.locator('[role=status]').filter({ hasText: 'Some business rule was violated' })).toBeVisible();
    await expect(page.locator('[role=status]').filter({ hasText: 'undefined' })).toHaveCount(0);
  });

  test('an unreachable server shows a network message, not "undefined"', async ({ page }) => {
    await page.route('**/api/participants/individuals', (route) => route.abort('connectionrefused'));
    await submitIndividual(page);
    await expect(page.locator('[role=status]').filter({ hasText: 'Cannot reach the server' })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('organisation registration form (BR-019, end to end)', () => {
  const fillRequired = async (page, legalStatusLabel) => {
    await page.fill('#displayName', 'Org Under Test');
    await page.fill('#identifier', `PV${uid()}`);
    await page.fill('#registeredName', 'Org Under Test (Pvt) Ltd');
    await pick(page, 'legalStatus', legalStatusLabel);
    await page.fill('#mobile', '0112345678');
    await page.fill('#email', 'org@example.lk');
  };

  test('client-side validation blocks an empty form', async ({ page }) => {
    await authed(page);
    await page.goto('/participants');
    await page.getByRole('button', { name: 'Register Organisation' }).click();
    await dialog(page).getByRole('button', { name: 'Register organisation' }).click();
    for (const message of ['Name is required', 'Business registration no. is required', 'Registered name is required', 'Select a legal status', 'Mobile is required', 'Email is required']) {
      await expect(dialog(page).getByText(message, { exact: true })).toBeVisible();
    }
  });

  test('associationType is genuinely conditional: absent, then present only for Trade Association / Society', async ({ page }) => {
    await authed(page);
    await page.goto('/participants');
    await page.getByRole('button', { name: 'Register Organisation' }).click();
    await expect(page.locator('#associationType')).toHaveCount(0); // nothing selected yet

    for (const status of ['Sole Proprietor', 'Partnership', 'Private Limited', 'Public Limited', 'Guarantee Limited', 'Other']) {
      await pick(page, 'legalStatus', status);
      await expect(page.locator('#associationType')).toHaveCount(0);
    }
    for (const status of ['Trade Association', 'Society']) {
      await pick(page, 'legalStatus', status);
      await expect(page.locator('#associationType')).toBeVisible();
    }
  });

  test('a value typed into associationType is cleared and NOT submitted after switching to another legal status', async ({ page }) => {
    await authed(page);
    await page.goto('/participants');
    await page.getByRole('button', { name: 'Register Organisation' }).click();
    await fillRequired(page, 'Trade Association');
    await page.fill('#associationType', 'Stale Value');
    await pick(page, 'legalStatus', 'Private Limited');
    await pick(page, 'legalStatus', 'Trade Association'); // come back
    await expect(page.locator('#associationType')).toHaveValue(''); // cleared, not remembered

    await pick(page, 'legalStatus', 'Private Limited');
    const body = await postBody(page, '/participants/organisations', () =>
      dialog(page).getByRole('button', { name: 'Register organisation' }).click());
    expect(body).not.toHaveProperty('associationType');
    expect(body.legalStatus).toBe('PrivateLimited');
  });

  test('registers a Society with an association type and shows it on the participant page', async ({ page }) => {
    await authed(page);
    await page.goto('/participants');
    await page.getByRole('button', { name: 'Register Organisation' }).click();
    await fillRequired(page, 'Society');
    await page.fill('#associationType', 'Sector Body');
    await dialog(page).getByRole('button', { name: 'Register organisation' }).click();
    await expect(page).toHaveURL(/\/participants\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { name: 'Org Under Test' })).toBeVisible();
    await expect(page.getByText('Sector Body')).toBeVisible();
    await expect(page.getByText('Society', { exact: true })).toBeVisible();
  });

  test('a duplicate registration number surfaces the backend refusal as a toast', async ({ page, request }) => {
    const a = apiClient(request);
    const existing = await createOrganisation(a);
    await authed(page);
    await page.goto('/participants');
    await page.getByRole('button', { name: 'Register Organisation' }).click();
    await fillRequired(page, 'Private Limited');
    await page.fill('#identifier', existing.identifier.toLowerCase()); // a case-variant of an existing one
    await dialog(page).getByRole('button', { name: 'Register organisation' }).click();
    await expect(page.locator('[role=status]').filter({ hasText: 'already registered' })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('representatives: BR-017 and BR-025 in the UI', () => {
  test('Partner is offered ONLY when the real participant data says Partnership', async ({ page, request }) => {
    const a = apiClient(request);
    const partnership = await createOrganisation(a, { legalStatus: 'Partnership' });
    const company = await createOrganisation(a, { legalStatus: 'PrivateLimited' });
    const individual = await createIndividual(a);
    await authed(page);

    const offersPartner = async (id) => {
      await page.goto(`/participants/${id}`);
      await page.getByRole('tab', { name: 'Representatives' }).click();
      await page.getByRole('button', { name: 'Add Representative' }).click();
      await page.locator('#role').click();
      const count = await page.getByRole('option', { name: 'Partner', exact: true }).count();
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      return count > 0;
    };
    expect(await offersPartner(partnership.id)).toBe(true);
    expect(await offersPartner(company.id)).toBe(false);
    expect(await offersPartner(individual.id)).toBe(false);
  });

  test('a stale membership no. typed for Proposer is neither kept nor submitted after the role changes away', async ({ page, request }) => {
    const p = await createIndividual(apiClient(request));
    await authed(page);
    await page.goto(`/participants/${p.id}`);
    await page.getByRole('tab', { name: 'Representatives' }).click();
    await page.getByRole('button', { name: 'Add Representative' }).click();

    await page.fill('#name', 'Role Switcher');
    await pick(page, 'role', 'Proposer');
    await page.fill('#membershipNo', 'M-STALE');
    await pick(page, 'role', 'Owner');
    await expect(page.locator('#membershipNo')).toHaveCount(0);

    await pick(page, 'role', 'Proposer'); // back again: the field must be empty and required again
    await expect(page.locator('#membershipNo')).toHaveValue('');
    await dialog(page).getByRole('button', { name: 'Add representative' }).click();
    await expect(dialog(page).getByText('A proposer must have a membership no.')).toBeVisible();

    await pick(page, 'role', 'Owner'); // and submit as an Owner: nothing stale may go over the wire
    const body = await postBody(page, '/representatives', () => dialog(page).getByRole('button', { name: 'Add representative' }).click());
    expect(body).toMatchObject({ name: 'Role Switcher', role: 'Owner' });
    expect(body).not.toHaveProperty('membershipNo');
  });

  test('a whitespace-only membership no. is rejected for a Proposer', async ({ page, request }) => {
    const p = await createIndividual(apiClient(request));
    await authed(page);
    await page.goto(`/participants/${p.id}`);
    await page.getByRole('tab', { name: 'Representatives' }).click();
    await page.getByRole('button', { name: 'Add Representative' }).click();
    await page.fill('#name', 'Blank No');
    await pick(page, 'role', 'Proposer');
    await page.fill('#membershipNo', '    ');
    await dialog(page).getByRole('button', { name: 'Add representative' }).click();
    await expect(dialog(page).getByText('A proposer must have a membership no.')).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('wings: BR-022 and BR-023 in the UI', () => {
  test('a stale disability description is not submitted after switching to another wing', async ({ page, request }) => {
    const p = await createIndividual(apiClient(request));
    await authed(page);
    await page.goto(`/participants/${p.id}`);
    await page.getByRole('tab', { name: 'Wings' }).click();
    await page.getByRole('button', { name: 'Enrol in Wing' }).click();
    await pick(page, 'wingType', 'Differently Abled Network');
    await page.fill('#disabilityType', 'Stale text');
    await pick(page, 'wingType', 'Womens Wing');
    await expect(page.locator('#disabilityType')).toHaveCount(0);
    const body = await postBody(page, '/wing-enrollments', () => dialog(page).getByRole('button', { name: 'Enrol' }).click());
    expect(body.wingType).toBe('WomensWing');
    expect(body).not.toHaveProperty('disabilityType');
  });

  test('POLICY (BR-023): the UI does not block enrolling in the same wing twice', async ({ page, request }) => {
    const p = await createIndividual(apiClient(request));
    await authed(page);
    await page.goto(`/participants/${p.id}`);
    await page.getByRole('tab', { name: 'Wings' }).click();
    for (let i = 0; i < 2; i++) {
      await page.getByRole('button', { name: 'Enrol in Wing' }).click();
      await pick(page, 'wingType', 'Womens Wing');
      await dialog(page).getByRole('button', { name: 'Enrol' }).click();
      await expect(page.locator('tbody tr')).toHaveCount(i + 1);
    }
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('bank-account and statutory-compliance forms reject bad input (client AND server)', () => {
  async function openBusiness(page, request) {
    const a = apiClient(request);
    const p = await createIndividual(a);
    await a.post(`/participants/${p.id}/business-profiles`, { businessRegistrationNo: 'BP-1', sector: 'Tea' });
    await authed(page);
    await page.goto(`/participants/${p.id}`);
    await page.getByRole('tab', { name: 'Businesses' }).click();
    await page.getByRole('button', { name: 'Expand' }).click();
    return p;
  }

  test('client side: blank bank name, and out-of-range / missing compliance fields, show errors and send NOTHING', async ({ page, request }) => {
    await openBusiness(page, request);
    const posts = [];
    page.on('request', (r) => { if (r.method() === 'POST' && /bank-accounts|statutory-compliance/.test(r.url())) posts.push(r.url()); });

    await page.getByRole('button', { name: 'Add', exact: true }).first().click();
    await dialog(page).getByRole('button', { name: 'Add bank account' }).click();
    await expect(dialog(page).getByText('Bank name is required')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Add', exact: true }).nth(1).click();
    await dialog(page).getByRole('button', { name: 'Save' }).click();
    await expect(dialog(page).getByText('Select a type')).toBeVisible();

    await pick(page, 'responsibilityType', 'VAT');
    await page.fill('#paidUpToMonth', '13');
    await page.fill('#paidUpToYear', '1800');
    await dialog(page).getByRole('button', { name: 'Save' }).click();
    await expect(dialog(page).getByText('1-12')).toBeVisible();
    await expect(dialog(page).locator('[role=alert]')).toHaveCount(2); // month and year both flagged
    await page.fill('#paidUpToMonth', '0');
    await dialog(page).getByRole('button', { name: 'Save' }).click();
    await expect(dialog(page).getByText('1-12')).toBeVisible();

    expect(posts).toEqual([]);
  });

  test('server side: the API refuses the same bad input even when the client check is bypassed', async ({ page, request }) => {
    const p = await openBusiness(page, request);
    const businessId = (await apiClient(request).get(`/participants/${p.id}`)).businessProfiles[0].id;
    const result = await page.evaluate(async ({ pid, bid }) => {
      const { default: client, apiErrorMessage } = await import('/src/api/client.js');
      const attempt = async (path, data) => client.post(`/participants/${pid}/business-profiles/${bid}/${path}`, data)
        .then((r) => ({ status: r.status }))
        .catch((e) => ({ status: e.response.status, message: apiErrorMessage(e) }));
      return {
        blankBank: await attempt('bank-accounts', { bankName: '' }),
        month13: await attempt('statutory-compliance', { responsibilityType: 'VAT', paidUpToMonth: 13 }),
        year1800: await attempt('statutory-compliance', { responsibilityType: 'VAT', paidUpToYear: 1800 }),
        noType: await attempt('statutory-compliance', {}),
      };
    }, { pid: p.id, bid: businessId });
    for (const outcome of Object.values(result)) expect(outcome.status).toBe(400);
    expect(result.month13.message).toContain('paidUpToMonth'); // and parseApiError surfaces the field
  });

  test('valid input works and a repeated compliance type REPLACES the earlier figure (BR-014)', async ({ page, request }) => {
    await openBusiness(page, request);
    for (const month of ['3', '8']) {
      await page.getByRole('button', { name: 'Add', exact: true }).nth(1).click();
      await pick(page, 'responsibilityType', 'VAT');
      await page.fill('#paidUpToMonth', month);
      await page.fill('#paidUpToYear', '2026');
      await dialog(page).getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText(`paid up to ${month}/2026`)).toBeVisible();
    }
    await expect(page.getByText('paid up to 3/2026')).toHaveCount(0); // replaced, not accumulated
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('application wizard behaviour', () => {
  test('the eligibility form is NOT shown during UnderReview (UI is deliberately narrower than the backend)', async ({ page, request }) => {
    const a = apiClient(request);
    const { app } = await applicationInStatus(a, 'UnderReview');
    await authed(page);
    await page.goto(`/applications/${app.id}`);
    await expect(page.getByText('Decide whether the applicant is eligible to be considered.')).toBeVisible(); // section is rendered...
    await expect(page.locator('#eligibility')).toHaveCount(0); // ...but with no form
    await expect(page.getByRole('button', { name: 'Record eligibility' })).toHaveCount(0);
    await expect(page.getByText('Eligible', { exact: true }).first()).toBeVisible(); // read-only result
  });

  test('the eligibility form is shown only while Submitted, and only to holders of RecordEligibility', async ({ page, request }) => {
    const a = apiClient(request);
    const { app } = await applicationInStatus(a, 'Submitted');

    await authed(page, signToken({ permissions: [P('Application.View')] }));
    await page.goto(`/applications/${app.id}`);
    await expect(page.getByText('Up to three reasons.')).toBeVisible();
    await expect(page.getByText('Decide whether the applicant is eligible to be considered.')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Submit application' })).toHaveCount(0); // and no Draft actions either

    const fresh = await page.context().newPage();
    await fresh.addInitScript((t) => localStorage.setItem('scci_membership_token', t), signToken());
    await fresh.goto(`/applications/${app.id}`);
    await expect(fresh.locator('#eligibility')).toBeVisible();
  });

  test('the Approvals section is hidden without RecordApproval, and the final-approval box without Approve', async ({ page, request }) => {
    const a = apiClient(request);
    const { app } = await applicationInStatus(a, 'UnderReview');
    await a.post(`/membership-applications/${app.id}/approval-steps`, { stepType: 'MembershipDevelopmentCommittee', decision: 'Approved' });
    await a.post(`/membership-applications/${app.id}/approval-steps`, { stepType: 'BoardOfDirectors', decision: 'Approved' });

    await authed(page, signToken({ permissions: ALL_PERMISSIONS.filter((p) => p !== P('Application.Approve')) }));
    await page.goto(`/applications/${app.id}`);
    await expect(page.getByText('Board approval recorded.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Final approval' })).toHaveCount(0);

    const viewer = await page.context().newPage();
    await viewer.addInitScript((t) => localStorage.setItem('scci_membership_token', t), signToken({ permissions: [P('Application.View')] }));
    await viewer.goto(`/applications/${app.id}`);
    await expect(viewer.getByText('The Membership Development Committee approves first, then the Board of Directors.')).toBeVisible();
    await expect(viewer.getByText('Board approval recorded.')).toHaveCount(0); // no forms / actions for a read-only user
  });

  test('the stepper follows the SERVER status: a second tab catches up on its next refetch, not by itself', async ({ browser, request }) => {
    const a = apiClient(request);
    const { app } = await applicationInStatus(a, 'Submitted');
    const context = await browser.newContext();
    await context.addInitScript((t) => localStorage.setItem('scci_membership_token', t), signToken());
    const tabA = await context.newPage();
    const tabB = await context.newPage();
    const current = (page) => page.locator('[data-state=current]').first();

    await tabA.goto(`/applications/${app.id}`);
    await expect(current(tabA)).toContainText('Eligibility');

    await tabB.goto(`/applications/${app.id}`);
    await pick(tabB, 'eligibility', 'Eligible');
    await tabB.getByRole('button', { name: 'Record eligibility' }).click();
    await expect(current(tabB)).toContainText('Approvals');

    // Tab A did not refetch (window-focus refetch is off), so it is still showing the old step...
    await tabA.bringToFront();
    await tabA.waitForTimeout(500);
    await expect(current(tabA)).toContainText('Eligibility');
    // ...and it catches up as soon as its query is refetched (remount) or the page is reloaded
    await tabA.getByRole('link', { name: 'View participant' }).click();
    await tabA.goBack();
    await expect(current(tabA)).toContainText('Approvals');
    await context.close();
  });

  test('Submit is enabled/disabled from live query data: attaching a file re-enables it with no reload', async ({ page, request }) => {
    const a = apiClient(request);
    const { app } = await applicationInStatus(a, 'Draft');
    await a.post(`/membership-applications/${app.id}/documents`, { type: 'NationalIdentityCard', isMandatory: true });
    await authed(page);
    await page.goto(`/applications/${app.id}`);
    const submit = page.getByRole('button', { name: 'Submit application' });
    await expect(submit).toBeDisabled();
    await expect(page.getByText('Missing a file for: National Identity Card')).toBeVisible();

    await pick(page, 'type', 'National Identity Card');
    await page.fill('#fileReference', 'scan.pdf');
    await page.getByRole('button', { name: 'Save document' }).click();
    await expect(submit).toBeEnabled();
    await expect(page.getByText('Missing a file for')).toHaveCount(0);
  });

  test('a second mandatory document keeps Submit disabled and is named in the hint', async ({ page, request }) => {
    const a = apiClient(request);
    const { app } = await applicationInStatus(a, 'Draft');
    await a.post(`/membership-applications/${app.id}/documents`, { type: 'NationalIdentityCard', isMandatory: true, fileReference: 'a.pdf' });
    await a.post(`/membership-applications/${app.id}/documents`, { type: 'BusinessRegistration', isMandatory: true });
    await authed(page);
    await page.goto(`/applications/${app.id}`);
    await expect(page.getByRole('button', { name: 'Submit application' })).toBeDisabled();
    await expect(page.getByText('Missing a file for: Business Registration')).toBeVisible();
  });

  test('Board form is disabled until the committee has approved, reading live data', async ({ page, request }) => {
    const a = apiClient(request);
    const { app } = await applicationInStatus(a, 'UnderReview');
    await authed(page);
    await page.goto(`/applications/${app.id}`);
    const board = page.locator('div.rounded-lg.border', { hasText: 'Board of Directors' }).first();
    await expect(board.getByRole('button', { name: 'Record decision' })).toBeDisabled();

    // a committee decision that is NOT approval keeps the board locked
    const committee = page.locator('div.rounded-lg.border', { hasText: 'Membership Development Committee' }).first();
    await committee.locator('#meetingNo').fill('MDC-9');
    await committee.locator('button[role=combobox]').click();
    await page.getByRole('option', { name: 'Needs More Information', exact: true }).click();
    await committee.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Approval step recorded')).toBeVisible();
    await expect(board.getByRole('button', { name: 'Record decision' })).toBeDisabled();
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('/applications/new without a preselected participant', () => {
  test('shows a working participant picker, then the category form, then creates the draft', async ({ page, request }) => {
    const p = await createIndividual(apiClient(request), { displayName: 'Picker Person' });
    await authed(page);
    await page.goto('/');
    await mainNav(page).getByRole('link', { name: 'New Application' }).click();
    await expect(page).toHaveURL(/\/applications\/new$/);
    await expect(page.getByText('Find the applicant first.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create draft application' })).toHaveCount(0);

    await page.getByLabel('Search by NIC or registration number').fill(p.identifier);
    await page.getByRole('button', { name: 'Select' }).click();
    await expect(page.getByText('Picker Person')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Change participant' })).toBeVisible();

    await pick(page, 'categoryApplied', 'Individual Normal');
    await page.getByRole('button', { name: 'Create draft application' }).click();
    await expect(page).toHaveURL(/\/applications\/[0-9a-f-]{36}$/);
  });

  test('"Change participant" returns to the picker', async ({ page, request }) => {
    const p = await createIndividual(apiClient(request));
    await authed(page);
    await page.goto(`/applications/new?participantId=${p.id}`);
    await expect(page.getByRole('button', { name: 'Create draft application' })).toBeVisible();
    await page.getByRole('button', { name: 'Change participant' }).click();
    await expect(page.getByText('Find the applicant first.')).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------------------
test.describe('arrears report column sorting', () => {
  test('default is highest balance first; every header sorts and toggles direction', async ({ page, request }) => {
    const a = apiClient(request);
    const tag = uid();
    const specs = [
      { displayName: `Zulu ${tag}`, category: 'Association' }, // 1000
      { displayName: `Alpha ${tag}`, category: 'Corporate' }, // 4000
      { displayName: `Mike ${tag}`, category: 'IndividualNormal' }, // 2000
    ];
    for (const s of specs) {
      const { member } = await approvedMember(a, s);
      const entrance = await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'EntranceFee' });
      await a.post(`/members/${member.id}/payments/${entrance.id}/record`, { receiptNo: 'E-1' });
      await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'AnnualFee', dueDate: '2026-01-31' });
    }
    expect(reviewArrears('2026-09-30').membersMovedToArrears).toBeGreaterThanOrEqual(3);

    await authed(page);
    await page.goto('/arrears');
    const order = async () => {
      const rows = await page.getByRole('row').filter({ hasText: tag }).allInnerTexts();
      return rows.map((r) => r.split(/\s+/)[0]);
    };
    await expect(page.getByRole('row').filter({ hasText: tag })).toHaveCount(3);

    expect(await order()).toEqual(['Alpha', 'Mike', 'Zulu']); // default: balance 4000, 2000, 1000

    await page.getByRole('button', { name: 'Sort by Arrears balance' }).click(); // toggle -> ascending
    expect(await order()).toEqual(['Zulu', 'Mike', 'Alpha']);
    await page.getByRole('button', { name: 'Sort by Arrears balance' }).click();
    expect(await order()).toEqual(['Alpha', 'Mike', 'Zulu']);

    // NOTE: a first click on a text column sorts DESCENDING (Z-A); a second click flips to A-Z.
    await page.getByRole('button', { name: 'Sort by Member', exact: true }).click();
    expect(await order()).toEqual(['Zulu', 'Mike', 'Alpha']);
    await page.getByRole('button', { name: 'Sort by Member', exact: true }).click();
    expect(await order()).toEqual(['Alpha', 'Mike', 'Zulu']);

    await page.getByRole('button', { name: 'Sort by Category' }).click(); // Corporate > Association > IndividualNormal (Z-A on the raw enum)
    expect(await order()).toEqual(['Mike', 'Alpha', 'Zulu']);
    await page.getByRole('button', { name: 'Sort by Membership no.' }).click();
    expect((await order()).sort()).toEqual(['Alpha', 'Mike', 'Zulu']); // still the same three rows

    await page.getByRole('row').filter({ hasText: `Alpha ${tag}` }).getByRole('link').click();
    await expect(page).toHaveURL(/\/members\/[0-9a-f-]{36}$/);
  });

  test('an empty report shows the specific empty state', async ({ page }) => {
    await authed(page);
    await page.route('**/api/members/arrears', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto('/arrears');
    await expect(page.getByText('No members in arrears')).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------------------
for (const timezoneId of ['Asia/Colombo', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
  test.describe(`date-only fields never shift a day (browser timezone ${timezoneId})`, () => {
    test.use({ timezoneId });

    test('2026-03-15 round-trips as 15 Mar 2026 in the profile, payment table and forms', async ({ page, request }) => {
      const a = apiClient(request);
      const person = await createIndividual(a, { dateOfBirth: '2026-03-15' });
      const { member } = await approvedMember(a);
      const payment = await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'AnnualFee', dueDate: '2026-03-15' });
      await a.post(`/members/${member.id}/payments/${payment.id}/record`, { receiptNo: 'TZ-1', paidDate: '2026-03-15' });
      expect((await a.get(`/members/${member.id}`)).payments[0]).toMatchObject({ dueDate: '2026-03-15', paidDate: '2026-03-15' }); // API side

      await authed(page);
      await page.goto(`/participants/${person.id}`);
      await expect(page.getByText('15 Mar 2026')).toBeVisible();

      await page.goto(`/members/${member.id}`);
      const row = page.getByRole('row').filter({ hasText: 'TZ-1' });
      expect((await row.innerText()).match(/15 Mar 2026/g)).toHaveLength(2); // due date AND paid date

      // a date typed into a form is sent exactly as typed
      await page.getByRole('button', { name: 'Schedule Fee' }).click();
      await pick(page, 'paymentType', 'Annual Fee');
      await page.fill('#dueDate', '2026-03-15');
      const body = await postBody(page, `/members/${member.id}/payments`, () => dialog(page).getByRole('button', { name: 'Schedule fee' }).click());
      expect(body.dueDate).toBe('2026-03-15');
      await expect(page.getByRole('cell', { name: '15 Mar 2026' }).first()).toBeVisible();
    });
  });
}

// ---------------------------------------------------------------------------------------------------
test.describe('double-submit protection', () => {
  test('rapid double-clicking Register on a slow network sends exactly ONE request', async ({ page }) => {
    await authed(page);
    let posts = 0;
    await page.route('**/api/participants/individuals', async (route) => {
      posts++;
      await new Promise((r) => setTimeout(r, 1500)); // slow network
      await route.continue();
    });
    await page.goto('/participants');
    await page.getByRole('button', { name: 'Register Individual' }).click();
    await page.fill('#displayName', 'Double Click');
    await page.fill('#nic', `NIC${uid()}`);
    await page.fill('#dateOfBirth', '1990-01-01');
    await page.fill('#mobile', '0771234567');
    await page.fill('#email', 'd@example.lk');
    await dialog(page).getByRole('button', { name: 'Register individual' }).dblclick();
    await expect(page).toHaveURL(/\/participants\/[0-9a-f-]{36}$/, { timeout: 15000 });
    expect(posts).toBe(1);
  });

  test('rapid triple-clicking Record payment on a slow network sends exactly ONE request', async ({ page, request }) => {
    const a = apiClient(request);
    const { member } = await approvedMember(a);
    await a.post(`/members/${member.id}/payments`, { feeScheduleYear: 2026, paymentType: 'EntranceFee' });
    await authed(page);
    let posts = 0;
    await page.route('**/payments/*/record', async (route) => {
      posts++;
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    });
    await page.goto(`/members/${member.id}`);
    await page.getByRole('button', { name: 'Record Payment' }).click();
    await page.fill('#receiptNo', 'DBL-1');
    await dialog(page).getByRole('button', { name: 'Record payment' }).click({ clickCount: 3 });
    await expect(page.getByRole('cell', { name: 'Paid', exact: true })).toBeVisible({ timeout: 15000 });
    expect(posts).toBe(1);
    expect((await a.get(`/members/${member.id}`)).payments.filter((p) => p.status === 'Paid')).toHaveLength(1);
  });

  test('the submit button shows a disabled spinner state while the request is in flight', async ({ page }) => {
    await authed(page);
    await page.route('**/api/participants/individuals', async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    });
    await page.goto('/participants');
    await page.getByRole('button', { name: 'Register Individual' }).click();
    await page.fill('#displayName', 'Spinner');
    await page.fill('#nic', `NIC${uid()}`);
    await page.fill('#dateOfBirth', '1990-01-01');
    await page.fill('#mobile', '0771234567');
    await page.fill('#email', 's@example.lk');
    const button = dialog(page).getByRole('button', { name: 'Register individual' });
    await button.click();
    await expect(button).toBeDisabled();
    await expect(button.locator('svg.animate-spin')).toBeVisible();
  });
});
