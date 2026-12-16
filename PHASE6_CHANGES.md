# Phase 6 changes (release/r1-phase6)

> **Superseded (12/12/2026):** the business scale now has one set of limits for every business, and sectors are a plain
> list. Anything below about per-group limits describes the earlier design. See `SCALE_SETTINGS.md` (backend).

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

All items are done. **Restart the dev API on port 5000** (migration `20261205161751_DemoDataTag` was applied to its database).

| Item | Commit | State |
|------|--------|-------|
| 0 Fee year range 2020-2100 (form = API) | P6-5 | Done (backend test) |
| 1 Metrics service, one definition per number | P6-6 | Done (backend tests) |
| 2 Overview tab, Awaiting decision, Purged accounts | P6-7 | Done (browser tests) |
| 3 Sectors & enterprise scale tab | P6-8 | Done (browser test; backend fix) |
| 4 Wings & gender tab | P6-9 | Done (browser test) |
| 5 Alerts & renewals tab | P6-10 | Done (browser test) |
| 6 Blank templates tab | P6-11 | Done (backend + browser tests) |
| 7 Loading/empty/error states, 403, no GET side effects | P6-12 | Done (backend + browser tests) |
| 8 seed-demo command | P6-13 | Done (backend test) |
| 9 Quality hardening (e2e, DEPLOYMENT.md, lint, regression, release notes) | P6-14 | Done (regression test; lint remainder listed) |
| 10 Tests and documentation | P6-15 | Done (202 backend, 46 browser) |
| 11 Migrations on the real dev database | P6-16 | Done (backup, restore test, 1 migration applied) |

## P6-5 Fee schedule years (item 0)

- `FeeYears.Min = 2020`, `FeeYears.Max = 2100` (Services/FeeService.cs). `PUT /api/admin/settings/fees` rejects other
  years with "Each fee needs a category and a year between 2020 and 2100."
- The Admin Settings fee form (`src/pages/AdminSettingsPage.jsx`) uses the same range on the input and checks it
  before saving.
- Test: `FeeServiceTests.P6_0_fee_years_are_2020_to_2100_the_same_as_the_form` (2019 and 2101 refused, 2020 and 2100
  saved).

## Metric definitions (item 1)

Every Dashboard number comes from `IDashboardMetrics` (`SCCI-Backend/Services/DashboardMetrics.cs`). The Dashboard
endpoints, the Date-Range Audit Report and the Applications list cell filter read it; nothing else counts for the
Dashboard, and neither the frontend nor the backend holds a sample or default number. "Member record" means a row in
`Members` that is not a club affiliate billing record (Role/Status `Affiliate`); a participant with several member
records counts once, with the best standing. Members are counted by lifecycle status, however they became members
(Board approval, administrator activation, legacy import).

| Metric | Exactly what is counted |
|--------|-------------------------|
| Chamber roll | Participants whose member record status is **Active** or **Grace**. |
| Active / Grace | The two parts of the roll. |
| Arrears | Member status Arrears (older values Inactive, Lapsed, Expired, Suspended, Overdue count as Arrears). **Not** on the roll; shown separately (Alerts tab "Urgent action", Overview "Active vs lapsed"). |
| Pending deactivation | Member status PendingDeactivation (waiting for an administrator to confirm). Not on the roll. |
| Deactivated | Member status Deactivated. Not on the roll. |
| Lapsed | Arrears + Pending deactivation + Deactivated. "Active vs lapsed" = Chamber roll vs Lapsed. |
| Intake pipeline | Applications with status **Draft, UnderReview, NeedsMoreInformation or CommitteeApproved** (older stored values normalised), of participants that are not deactivated. |
| Pending eligibility | Pipeline applications in Draft (eligibility is checked at Submit). |
| Awaiting Committee | Pipeline applications in UnderReview. |
| Awaiting Board | Pipeline applications in CommitteeApproved. |
| Pending further information | Pipeline applications in NeedsMoreInformation. The four stage counts add up to the Intake pipeline. |
| Eligibility (per row) | `EligibilityRules.Evaluate` now (proposer, three reasons, one year in Sabaragamuwa, BR documents): Eligible when every rule passes, else Not eligible. |
| Days waiting | Today minus the submitted date (Draft: the created date). |
| Next-gen youth % | Chamber-roll participants with a **current** Youth Business Club enrolment / Chamber roll x 100 (1 decimal). |
| Women's wing % | Chamber-roll participants with a current Women's Wing enrolment and gender Female / Chamber roll x 100. |
| Current enrolment | `IsActive`, not alumni, and no exit date or an exit date after today; the participant is not deactivated. |
| Club card (4 clubs) | Participants with a current enrolment in the club (members and club affiliates). Women's Wing: female only. Gender split: Male / Female / Not recorded. "On the chamber roll" is shown with it. |
| Roll businesses | One business per chamber-roll member: the primary business profile (else the oldest), proposed/future ventures excluded. |
| Sector composition | Roll businesses by group from the Scale settings sector map (`BusinessScaleEngine.GroupOf`): Manufacturing, Services, Trading, Unclassified (no group). |
| Scale distribution | Roll businesses by tier: the manual tier when the profile has a manual override, else `BusinessScaleEngine.Classify` with the current Scale settings. Columns: Micro, Small, Medium, Large, Extra Large, Unclassified (no turnover and no employee count). Corporate is a membership category, not a size, and is not shown. |
| Sector x scale cross-tab | The same roll businesses, by group and tier. Its total = sector total = scale total = Roll businesses. Chamber roll = Roll businesses + "members without a business profile". |
| Intake velocity | Last 12 calendar months (this month included): applications by `SubmittedDate` month, and applications Board-approved by the month of the approval step that set Approved (first one per application). |
| Renewal horizon | Chamber-roll members whose `ValidUntil` is on or before today + **Lifecycle.expiryAlertDays** (settings), soonest first; Grace members (already past) are included. Hidden when Alerts.showExpiryAlerts is off. |
| Youth age-out register | Current Youth Business Club members whose age-out date (date of birth + **YouthClub.maxAge** + 1 years) is within **YouthClub.nearAgeOutAlertDays** (settings), or already passed. Hidden when Alerts.showYouthAgeOutAlerts is off. |
| Purged accounts | Rows of the protected `PurgedParticipantRecords` table (administrators only). |
| Audit report (range) | Submitted = SubmittedDate in range; Board approved = approval step to Approved in range; Not approved = step to Rejected in range; New members = member records (not affiliates) with JoinDate in range; Deactivated = status history to Deactivated in range; Deleted = purged records in range; Net growth = new - deactivated - deleted. The "position" block is the snapshot today. |

## P6-6 Backend: metrics service and Dashboard endpoints (items 1, 2, 3)

- New `Services/DashboardMetrics.cs` (`IDashboardMetrics`, registered in `Program.cs`): `SnapshotAsync`,
  `AwaitingDecisionAsync`, `RollBusinessesAsync`, `PeriodAsync`.
- `Controllers/DashboardController.cs` rewritten on top of it. The old code counted `Status == "Active"` only, fell
  back to "all active participants" when there were no members, counted every business profile for the sector chart
  but only the stored tier for the scale chart (the "28 vs 35" mismatch), added a "Corporate" column (participants of
  type Organisation) to the scale chart, and counted all female participants as the Women's Wing when the wing was
  empty. All of that is gone.
  - `GET /api/dashboard/analytics`: `kpis`, `sectors`, `scales`, `crossTab` (`columns`, `rows`, `columnTotals`,
    `total`), `velocity` (12 months), `clubs`, `alerts` (settings windows, Grace/Arrears/Pending deactivation,
    `expiring`, `ageOut`). It no longer takes a date range (the report does).
  - `GET /api/dashboard/awaiting-decision`: `pendingEligibility`, `underReview`, `committeeApproved`,
    `needsMoreInformation`, `total`, and `rows` (applicant, request number, category, status, stage, submitted date,
    days waiting, eligibility, failed rules).
  - `GET /api/dashboard/historical-report?startDate&endDate`: `chamber` (name from settings), `period`, `activity`,
    `position`, `signatories`, `seal`. A reversed range or a bad date is 400.
  - `GET /api/dashboard/purged-records?search=`: the protected deletion audit trail, **administrators only** (403 for
    the other roles). `GET /api/participants/purged-records` is now administrators only too.
- `GET /api/participants` takes `rollSector` and `rollScale` (the cell filter): exactly the cell's chamber-roll
  businesses, from the same metrics service. `applicationStatus=Draft` is accepted (the "Pending eligibility" link).
- Tests: `DashboardMetricsTests` (10: every metric on a known fixture, totals agree, API = service, cell filter,
  report range), `AwaitingDecisionTests` (+3: Draft -> Submit -> Committee -> Board moves the row and adds one to the
  roll; Not approved leaves; Pending further information moves; the Draft link list has the same size),
  `DashboardReadOnlyTests` (2: the Dashboard GETs leave every table byte-for-byte the same; purged records are
  read-only, filterable, administrators only).

## P6-7 Frontend: Overview tab (item 2)

- `src/pages/DashboardPage.jsx`: one `GET /api/dashboard/analytics` query; each tab is wrapped in a loading / error
  (with Retry) / empty boundary. Header date, chamber name, the Audit Report button. The fake "print" was removed.
- `src/components/dashboard/DashboardStates.jsx` (new): `DashboardLoading`, `DashboardError` (Retry),
  `DashboardEmpty`, `QueryBoundary`, `DashCard`. Used by every tab.
- `MiniCharts.jsx` (new: donut, bars, two-line chart), `ModernExecutiveChartsSection.jsx` (velocity, retention,
  active vs lapsed, sectors, scales), `DashboardKpiCards.jsx` (the four KPIs), `AwaitingDecisionCard.jsx` (four stage
  counts linking to the filtered list), `RecentApplicationsWidget.jsx` (awaiting rows: applicant, request number,
  category, submitted, days waiting, stage, eligibility, Review dossier, Record decision),
  `ExecutiveReportDialog.jsx` (Date-Range Audit Report: presets, range check, preview, PDF and Word with the
  chamber name and signatories), `PurgedAccountsAuditWidget.jsx` (administrators only, server-side filter, refresh,
  no delete).
- `src/api/dashboard.api.js`, `src/hooks/useDashboard.js`: analytics, awaiting decision, report, purged records.
- Removed: `SectorDonutChart.jsx`, `hooks/useRecentApplications.js` (replaced by the awaiting-decision source).

## P6-8 Sectors tab (item 3)

- `SectorScaleAnalytics.jsx`: sector cards, trade composition donut, scale bars, scale bands table (from the Scale
  settings), cross-tab with row, column and grand totals. A non-zero cell opens
  `/participants?rollSector=..&rollScale=..`.
- `ParticipantSearchBar.jsx`, `api/participants.api.js`, `hooks/useParticipants.js`: the list reads
  `rollSector`/`rollScale` from the URL, shows a removable chip, and passes them to the list and the export;
  "Pending eligibility" (Draft) is an application-stage filter.
- Backend (`DashboardController.cs`): cross-tab `cells` and `columnTotals` are arrays in column order. As
  dictionaries, the JSON camelCase policy rewrote the keys ("Extra Large" -> "extra Large") and the tab read zeros;
  the browser test found it.

## P6-9 Wings tab (item 4)

- `WingsGenderAnalytics.jsx`: the four club cards, gender donuts (Youth, Life Members) and roster cards come from
  `analytics.clubs`; the invented fallback numbers are gone. "Register Club Affiliate (Non-Member)" is unchanged and
  tested (the club count goes up by one).

## P6-10 Alerts tab (item 5)

- `DashboardAlertsWidget.jsx`: renewal horizon (`expiryAlertDays`), urgent action (Grace + Arrears, link to the
  arrears list), pending deactivation (link to the list), age-out card; the validity register with "Renew dues" and
  the Youth age-out register (`nearAgeOutAlertDays`), each with an empty state.
- `ParticipantDetailPage.jsx`: `?tab=billing` opens the Billing tab ("Renew dues" lands there).

## P6-11 Templates (item 6)

- Backend `Services/IntakeTemplates.cs` (new): the columns of both templates, each mapped to an intake field.
  `ParticipantsController.cs`: both templates are blank (header row only; the sample rows are gone) and use those
  columns; the roster export uses the same headers. Corporate template: TIN removed (not an intake field),
  Telephone and Website added. Test `TemplateTests.cs`.
- Frontend `QuickFormTemplatesWidget.jsx`: inline error instead of `alert()`, column counts 9 and 19.

## P6-12 Every tab: states, 403, no side effects, speed (item 7)

- Loading, empty and error (Retry) states on every tab (`DashboardStates.jsx`); tested by forcing a 500.
- Admin-only: `GET /api/dashboard/purged-records` and `GET /api/participants/purged-records` answer 403 to
  Membership Officer, Committee Member, Board Member and Viewer (backend test). The other Dashboard GETs are open to
  every signed-in role, as before.
- No side effects: `DashboardReadOnlyTests` fingerprints every table before and after all Dashboard GETs.
- Speed on the seeded throwaway database (about 40 demo participants plus the test data): the Overview tab shows its numbers 1.3 s after navigation on a fresh run (2.2 to 4.1 s in other runs while other tests shared the machine), measured from `page.goto` to the KPI value on the Vite dev server; printed by the test as `[P6] Overview ready in ... ms`. Every tab reads the same one analytics response, so switching tabs makes no new request.
- Browser tests: `e2e-phase4/phase6-dashboard.spec.js` (8 tests: Overview, audit report, awaiting transitions,
  Sectors, Wings, Alerts, Templates, error state).

## P6-13 seed-demo (item 8)

- `Services/DemoSeeder.cs` (new) and `Program.cs`: `dotnet run -- seed-demo` / `seed-demo --remove`. Development
  only (exit code 2 elsewhere), refuses with pending migrations (exit code 3), idempotent, never automatic.
  `StartupSeeder.cs` no longer adds demo data; `Data/ComprehensiveChamberSeeder.cs` is deleted.
- 40 participants (Ratnapura and Kegalle): 20 Active (2 Life Members), 2 Grace, 3 Arrears, 1 Pending deactivation,
  2 Deactivated, applications in Draft (2), Under review (2), Pending further information (1), Committee approved
  (2), Not approved (1), Board approvals spread over 12 months, 2 club affiliates, wing enrolments in all four
  clubs, one Youth member 60 days from the age limit, payments, and 3 deleted-account records.
- Migration `20261205161751_DemoDataTag`: `Participants.isDemo boolean NOT NULL DEFAULT false` (additive; listed in
  `DatabaseMigrator.ColumnsAddedAfterBaseline`).
- Test `DemoSeedTests.cs`: refuses in Production, seeds, second run adds nothing, totals agree, `--remove` removes,
  seeds again. Documented in README.md and TESTING.md.

## P6-14 Quality hardening (item 9)

- Browser tests: the old `e2e/` suite (written for the former Node backend) is deleted. `playwright.config.js` now
  runs `e2e-phase4/` and, unless `E2E_BASE_URL` is set, starts the API on a throwaway database
  (`e2e-phase4/test-api.mjs`: refuses unless the database name contains "e2e" or "test"; builds into `obj/e2e`;
  `migrate --create-database`; `seed-demo`) and Vite. `npm run test:e2e` is the script.
  `playwright.phase4.config.js` re-exports it for the older notes.
- Backend `Program.cs`: `migrate --create-database` creates an empty database first if it does not exist (only
  with the flag).
- `e2e-phase4/phase6-regression.spec.js`: Dashboard tabs with real data; Intake -> Submit -> Committee -> Board ->
  Approved (roll + 1); participant detail from the Active and the Deactivated list; Admin Settings save and reload on
  the profile, chamber details, signatories, fee matrix, enterprise scale and lifecycle policy tabs (password and
  user tabs: checked, not changed); zero console errors.
- Docs: `TESTING.md` (new, both repos), `DEPLOYMENT.md` (rewritten: repositories, branch model, setting names,
  migrations, the `CRON_SECRET` lifecycle job, backups and restore test, rollback), `RELEASE_R1_NOTES.md` (new),
  `scripts/restore-test.ps1` (new), README demo-data section.
- Lint: 337 warnings -> 82, 0 errors. Removed unused imports (about 230) and unused catch bindings, and unused
  code in the in-scope screens (`handleSaveManual` and its state in `DecisionSections.jsx`, `handlePrint` in
  `DocumentPreviewModal.jsx`, an unused division list in `BusinessProfileForm.jsx`, and others). The rest is listed
  under Known limits.

## P6-15 Tests and documentation (item 10)

Backend (`tests/Scci.MembershipApi.Tests`): 202 tests, 0 failures (`dotnet test Scci.slnx`), 0 build warnings. New in Phase 6 part 2: `DashboardMetricsTests` (10), `AwaitingDecisionTests` (+3), `DashboardReadOnlyTests` (2), `TemplateTests` (2), `DemoSeedTests` (2), `FeeServiceTests` (+1). The member-number tests (`MemberNumberTests`, 7) still pass.

Browser (`SCCI-Frontend/e2e-phase4`, `npm run test:e2e` on a fresh throwaway database): 46 passed, 0 failed, in 6.8 minutes. Includes `phase6-dashboard.spec.js` (8), `phase6-regression.spec.js` (1), `phase6-member-number.spec.js` (4) and every Phase 4 and 5 spec. The full run found two problems, both fixed: the demo data billed this year's fees with no fee schedule (a billed fee is final, so the tests could not set one; `seed-demo` now adds the missing schedule, 5,000 + 2,500, and never changes an existing one), and `workflow.spec.js` expected a fixed 14,000 bill (it now reads the configured fee).

How to run: `TESTING.md`.

## P6-16 Migrations on the real dev database (item 11)

- Backup first: `scripts/backup-db.ps1` wrote
  `C:\Users\Shaluka Dulanjana\Documents\Chamber Of Commerce Master\db-backups\membership_20261205_223549.backup`
  (3.7 MB). `scripts/restore-test.ps1` restored it into `scci_restore_test` (32 participants, 22 members, 10
  applications, 12 payments, 10 migrations), then dropped it.
- `migrate` on the dev database (connection from user-secrets, not printed) applied **one** migration:
  `20261205161751_DemoDataTag` (additive: `Participants.isDemo`, default `false`). The other 10 were already applied.
  No data was changed; no demo data was added.
- **Restart the dev API on port 5000** so it runs the Phase 6 code (it was not running at the time; nothing was
  stopped).

## Known limits

- Lint: 82 warnings remain, 0 errors (`npm run lint` exits 0): `react(purity)` 36 (`Date`/`Math.random` during
  render), `react(set-state-in-effect)` 16, `react(only-export-components)` 16, `react-hooks(exhaustive-deps)` 5,
  `react(immutability)` 1, `no-unused-vars` 8 (7 in the optional modules Consultations, Tours and Chamber Services, outside the R1 scope; 1
  is the intended `_` of a rest destructuring in `SettingsSectionPanel.jsx`). Fixing them changes behaviour and is
  left for Phase 7.
- `seed-demo --remove` leaves the 3 demo deleted-account records (the table refuses UPDATE and DELETE by design);
  their reason starts with "[DEMO]".
- The regression test creates its applicant through the API and drives Submit, Committee and Board in the browser.
  The five intake steps are covered by `intake.spec.js` and `phase4c-forms.spec.js`.
- Admin Settings, Password tab: the regression checks the form but does not change the password (the change itself
  is used by `global-setup.js`). User Accounts tab: the list is checked; account creation is covered by the backend
  role tests.
- The audit report's Word file is HTML saved as `.doc` (Word opens it); not `.docx`.
- The Dashboard GETs other than purged records are open to every signed-in role (Viewer included), as before Phase 6.
- The Overview load time is measured on the Vite dev server (unbundled); the production build is faster.
- Not restyled: the final UI is Phase 7.
