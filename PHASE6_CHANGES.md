# Phase 6 changes (release/r1-phase6)

Branch `release/r1-phase6`, created from `release/r1-phase5`. Commits are named `P6-<n>`. The same file is kept in
SCCI-Backend and SCCI-Frontend. The approval flow (Intake -> Submit -> Committee -> Board -> Approved) is unchanged.

## The member number rule

| Application stage | Number shown |
|-------------------|--------------|
| Draft | Request number `SCCI-A-YYYY-NNNN` |
| Under review | Request number |
| Pending further information | Request number |
| Committee approved | Request number |
| Not approved (Committee or Board) | Request number. No member number is ever created. |
| Board approved | Member number `SCCI-M-YYYY-NNNN`, generated automatically at that approval |

- **Request number:** the applicant's SCCI-A code. It is given at intake when the participant is created, so a Draft
  already has it. The internal application reference (`applicationNo`, SCCI-APP-…) is still stored but is not shown
  as the request number.
- **Member number:** generated once, at Board approval, by the single code generator (`CodeSequences` counter). It is
  never changed afterwards. It is never reused: the counter only goes up, a deleted member's number stays in
  `PurgedParticipantRecords`, and an administrator cannot type that number in again.
- **Administrator activation:** activation of a paper record approved outside the system (`admin-override-activate`)
  is still recorded as the Board-approval equivalent, with a mandatory reason. It is unchanged except that it cannot
  take a deleted member's number.

## P6-1 Backend: one rule for every response about an application

- `ApplicationNumbers` (Services/ApplicationWorkflow.cs) holds the rule: `RequestNo(participant)`,
  `HasMemberNumber(app)` (Approved and a resulting member) and `MemberNo(app, member)`.
- `GET /api/membership-applications`, `GET /api/membership-applications/{id}` and the `membershipApplications` of
  `GET /api/participants/{id}` now return `requestNo`. They return `resultingMembershipNo` and `resultingMemberId`
  only after Board approval. Before, they used any member record of the participant, so a club affiliate's billing
  reference, or an earlier record, could appear on an open or Not approved application.
- The applications that `GET /api/participants/{id}` returns now report their normalized status.

## P6-2 Backend: no member number outside Board approval

- `POST /api/participants/{id}/upgrade-to-member` no longer creates an active member with a number and bill. It saves
  the details and starts (or reuses) a Draft membership application. It returns `applicationId`, `requestNo` and
  `membershipNo: null`. A participant who is already a member gets 409.
- `POST /api/participants/{id}/initialize-billing` refuses (409) to create a chamber member for a non-member. Club
  affiliates and existing members are billed as before.
- Board approval with a typed legacy number ignores a number held by a deleted member.

## P6-3 Frontend: Dashboard and Applications

- One `ApplicationNumberBadge` component (`data-testid="application-number"`, `data-number-type="request|member"`)
  is used on the Dashboard ("Applications Awaiting Administrative Decision"), the application page header and the
  participant's Applications tab. It shows `REQUEST NO: SCCI-A-…` until Board approval and `MEMBER NO: SCCI-M-…`
  after it.
- `getApplicationTrackingId` uses only `requestNo` and the Board-approved `resultingMembershipNo`. It no longer
  falls back to the participant's other numbers.
- "View Membership Record" on the application page appears only for a Board-approved application.
- The club affiliate button is now "Apply for Chamber Membership". The dialog starts the application and opens it.
  Join date and validity were removed from the dialog because they are set at Board approval from the settings.
  The category choices are Individual and Individual (Women).
- Fixed a bug that was already in the dialog: the DS Division list showed blank options and raised a React key
  warning.

## Tests

Backend (`tests/Scci.MembershipApi.Tests/MemberNumberTests.cs`, 7 tests):
- Every stage before the Board: request number only, in the detail, the list and the participant page, and no
  `SCCI-M` member row in the database. Board approval: one member number, the same in all three views, and the
  request number is kept. A second Board decision or an administrator activation is refused, and the number does
  not change.
- Not approved by the Committee and by the Board: no member number.
- Two Board approvals get two different, increasing numbers.
- A deleted member's number is not given to the next approval, and an administrator cannot type it in.
- A club affiliate applying: request number only (the SCCI-AFF billing reference is not a member number).
- Upgrade starts or reuses a Draft and creates no member. Billing a non-member is refused.

Browser (`SCCI-Frontend/e2e-phase4/phase6-member-number.spec.js`, 4 tests, throwaway DB `scci_p4_e2e`):
- One application through Draft, Under review, Pending further information and Committee approved. At each stage the
  application page, the participant's Applications tab and the Dashboard row show the SCCI-A request number. After
  Board approval the application page and the participant tab show the SCCI-M number and the Membership Record
  link, and the application leaves the Dashboard's awaiting list.
- Not approved by the Committee, and by the Board: request number only, with no Membership Record link.
- Club affiliate: "Apply for Chamber Membership" opens a Draft application that shows its request number, not the
  SCCI-AFF reference.

Run:
- Backend: `dotnet test tests/Scci.MembershipApi.Tests --artifacts-path obj/p6-tests`
- Browser: start the test API on 5100 and Vite on 5175 (`DEMO_API_TARGET=http://localhost:5100`), then
  `E2E_BASE_URL=http://localhost:5175 PW_CHANNEL=msedge npx playwright test -c playwright.phase4.config.js phase6-member-number`

---

# Phase 6 part 2: Dashboard with real numbers + quality hardening

## Progress / Remaining

| Item | Commit | State |
|------|--------|-------|
| 0 Fee year range 2020-2100 (form = API) | P6-5 | Done (backend test) |
| 1 Metrics service, one definition per number | | Remaining |
| 2 Overview tab, Awaiting decision, Purged accounts | | Remaining |
| 3 Sectors & enterprise scale tab | | Remaining |
| 4 Wings & gender tab | | Remaining |
| 5 Alerts & renewals tab | | Remaining |
| 6 Blank templates tab | | Remaining |
| 7 Loading/empty/error states, 403, no GET side effects | | Remaining |
| 8 seed-demo command | | Remaining |
| 9 Quality hardening (e2e, DEPLOYMENT.md, lint, regression, release notes) | | Remaining |
| 10 Tests and documentation | | Remaining |
| 11 Migrations on the real dev database | | Remaining |

## P6-5 Fee schedule years (item 0)

- `FeeYears.Min = 2020`, `FeeYears.Max = 2100` (Services/FeeService.cs). `PUT /api/admin/settings/fees` rejects other
  years with "Each fee needs a category and a year between 2020 and 2100."
- The Admin Settings fee form (`src/pages/AdminSettingsPage.jsx`) uses the same range on the input and checks it
  before saving.
- Test: `FeeServiceTests.P6_0_fee_years_are_2020_to_2100_the_same_as_the_form` (2019 and 2101 refused, 2020 and 2100
  saved).
