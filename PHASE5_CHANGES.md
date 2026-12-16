# Phase 5 changes (release/r1-phase5)

> **Superseded (12/12/2026):** the business scale now has one set of limits for every business, and sectors are a plain
> list. Anything below about per-group limits describes the earlier design. See `SCALE_SETTINGS.md` (backend).

> **Partly superseded (2026-12-10):** the BR-008 fee lock was removed and the BR-016 residence rule is now a warning only. See SETTINGS_ALL_WORK_R1.md in SCCI-Backend.

Branch `release/r1-phase5`, created from `release/r1-phase4`. One commit per item (`P5-<n>`). The same file is kept in
SCCI-Backend and SCCI-Frontend.

## Progress / Remaining

| Item | State |
|------|-------|
| P5-0 Housekeeping and document rules | Done (backend + browser tests pass) |
| P5-1 Settings engine | Done (backend + browser tests pass) |
| P5-2 FeeService | Done (backend + browser tests pass) |
| P5-3 Lifecycle engine | Done (backend + browser tests pass) |
| P5-4 Youth Club settings | Done (backend + browser tests pass) |
| P5-5 Scale engine | Done (backend + browser tests pass) |
| P5-6 Chamber info and signatories | Done |
| P5-7 Admin Settings UI | Done |
| P5-8 Tests + this document | Done |

## P5-0 Housekeeping and document rules

Document rules:
- Only the BR certificate is required, one per business. A proposed / future venture is "Pending" and does not block.
  An individual with no business needs no document. An organisation / association with no business profile shows one
  Missing BR slot.
- The NIC / passport requirement (BR-014), the bank-statement requirement (BR-015) and the document-type picker are gone.
- One optional member photo (PNG/JPG, 10 MB) on the participant (`Participants.photoUrl/photoName`). With no photo a
  placeholder avatar (person icon + initials) is shown in the header, the Applications list and the Documents tab.
  Uploading replaces; Remove returns to the placeholder.
- Up to 3 optional other documents (PDF/PNG/JPG, 10 MB) per participant, each with a required typed name. The 4th is
  refused: "Up to 3 other documents can be attached. Remove or replace one to add another."
- Documents tab and New Intake step 4 use one panel: BR slot per business, photo slot, other-documents table (name,
  file, size, preview, download, replace, remove). The tab count equals the vault total (`documentSummary.total`).

Housekeeping:
- The participant Edit dialog edits the Phase 4c fields (telephone, website, social media, name with initials, date of
  birth, profile & interests).
- GET endpoints change no data: the fee-schedule seeding inside `GET /api/admin/settings` and `GET .../fees` is removed
  (fees are never seeded; item 2 makes the fee schedule the only fee source). `/internal/review-arrears` no longer
  answers GET (POST only, the secret in the Authorization header).

Backend files: `Models/Participant.cs` (ParticipantDocument, PhotoUrl/PhotoName), `Data/ScciDbContext.cs`,
`Services/ApplicationWorkflow.cs` (CoreDocuments, EligibilityRules), `Controllers/ParticipantsController.cs`
(`/participants/{id}/documents`, `/participants/{id}/photo`), `Controllers/MembershipApplicationsController.cs` (old
application document endpoints removed), `Controllers/AdminSettingsController.cs`, `Controllers/InternalController.cs`,
`Services/DatabaseMigrator.cs`.

Frontend files: `src/components/participants/ParticipantDocumentsTab.jsx` (rewritten), `ParticipantAvatar.jsx` (new),
`EditParticipantDialog.jsx`, `IndividualParticipantForm.jsx` (NIC/passport uploads removed, photo kept),
`ParticipantSearchBar.jsx` (row avatar), `OfficialDataSheetModal.jsx`, `src/pages/ParticipantDetailPage.jsx`,
`src/components/intake/StepApplication.jsx`, `src/components/applications/ApplicationWizard.jsx`,
`src/lib/documentFiles.js`, `src/api/participants.api.js`; `DocumentChecklist.jsx` deleted.

Migration `20261204161116_ParticipantDocumentsAndPhoto` (adds only): `Participants.photoUrl/photoName`, table
`ParticipantDocuments`. It copies old files without deleting any: `SupportingDocuments` with file data become labelled
documents (BankStatement -> "Bank statement", TaxReceipt -> "Tax receipt", NationalIdentityCard -> "NIC copy", ...;
`migratedFrom = 'SupportingDocuments:<id>'`), the individual NIC / passport copies become "NIC copy" / "Passport copy",
and `memberPictureUrl` is copied to `Participants.photoUrl`. It can run twice safely.

Tests: `DocumentRuleTests.cs` (rewritten), `MigrationTests.P5_document_migration_keeps_old_files_as_labelled_documents_and_the_photo`,
`ReadOnlyGetTests.P5_admin_settings_and_fee_GETs_write_nothing`, `WorkflowTests.cs`; browser
`e2e-phase4/phase5-documents.spec.js` (replaces `phase4c-documents.spec.js`; the P4b-9 NIC tests were removed).

## P5-1 Settings engine

- `SystemSettings` holds one row per section: `Chamber`, `Signatories`, `Membership`, `Lifecycle`, `YouthClub`, `Scale`,
  `Alerts` (key = section, value = typed JSON) with `version`, `updatedBy`, `updatedAt`. The older single-value keys
  (`Policy:*`, `Signatory:*`, `Chamber:*`) are kept in the table but no longer read.
- `Services/Settings/SettingsDefaults.cs` is the only place with default values, used only to create a missing section
  (startup, or first read). A missing section takes the earlier single-value keys when the database has them; the
  signatory names the old startup code wrote by itself are not carried over. Chamber details and signatories start
  empty (the page warns until they are entered).
- `ISettingsService.GetAsync<T>()` / `Get<T>()` with an in-memory cache (`SettingsCache`) cleared on save.
- API (`Controllers/SettingsController.cs`): `GET /api/settings`, `GET /api/settings/{section}` (any signed-in user);
  `PUT /api/settings/{section}` `{ value, reason, version }` (Admin only, 403 otherwise; 400 with `error.fields` per
  field; 409 when `version` is stale); `POST /api/settings/{section}/preview` (dry run: changes, counts, samples, notes);
  `GET /api/settings/{section}/history`.
- `SettingsChangeLogs` (section, version, oldJson, newJson, changedBy, changedAt, reason) is written on every save. No
  endpoint deletes it and a database trigger refuses UPDATE, DELETE and TRUNCATE.
- Readers moved to the service: dashboard alerts (expiry days, youth max age, near-age-out days, alert switches), the
  executive report signatories, approval billing validity years, Life Member years, reactivation validity, the
  lifecycle job youth age. The old endpoints `GET/PUT /api/admin/settings/signatories`, `PUT .../policy`,
  `PUT .../metadata` and their DTOs are removed; `GET /api/admin/settings` no longer returns chamber/policy/signatories.
- Frontend: `src/hooks/useSettings.js` (`useSettings(section)`, save, preview, history), `src/api/settings.api.js`,
  `src/components/settings/SettingsSectionPanel.jsx` (fields, Save with reason, Preview impact, Change history, last
  changed by/at, inline errors; Save validates through the dry run first), `settingsFields.js`. Admin Settings tabs
  "Chamber Institutional Info", "Signatures & Chamber Seal" and the policy part of "Policies & DB Maintenance" use the
  panels. Certificates, data sheets, the executive report, wing pages, the wing enrolment form and dashboard alerts read
  `useSettings` instead of hard-coded names and numbers.

Migration `20261204164400_SettingsSectionsAndChangeLog` (adds only): `SystemSettings.version/updatedBy`, table
`SettingsChangeLogs` with its index and the append-only trigger.

Tests: `SettingsTests.cs` (seeding and defaults, role checks, field validation, version + log + history, 409, append-only
log, preview dry run, seeding from earlier keys), `StartupTests.Default_settings_are_seeded_once`, `RoleTests`;
browser `e2e-phase4/phase5-settings.spec.js`.

## P5-2 FeeService

- `Services/FeeService.cs` (`IFeeService`) is the only fee source: `MembershipFeeSchedules` (category + year), honouring
  `isActive` and the new `effectiveFrom`. There are no default amounts anywhere (backend `AdminSettings` fee defaults,
  the hard-coded amounts in `ParticipantsController`, the frontend fallbacks 5000 / 12000 / 10000 ... are removed).
- No active fee: amount 0 and "No fee set for <category> <year>" (with "(the fee is inactive)" or "(the fee applies
  from <date>)" when that is the reason).
- Board approval (flow unchanged) bills through the FeeService. Without a fee it bills 0, the bill notes say
  "Fee not configured: No fee set for ...; billed 0", and approval is not blocked. `POST /members/{id}/payments/schedule`
  returns `{ payment, warning }`.
- BR-008: once a fee is billed for a category and year, changing its amounts or its effective date returns 409.
- `PUT /api/admin/settings/fees` takes `{ schedules }` only; a negative amount, a year outside 2000-2100, or an
  effective date outside the fee's year returns 400.
- Frontend: `src/lib/fees.js` (`findFee`, same rule and wording). The billing ledger and Schedule fee form show
  "No fee set for ..." and leave the amount empty; Admin Settings -> Add Fee Schedule starts with empty amounts and has
  "Effective from".

Backend files: `Services/FeeService.cs` (new), `Models/Member.cs`, `Services/ApplicationWorkflow.cs`,
`Controllers/MembershipApplicationsController.cs`, `Controllers/ParticipantsController.cs`,
`Controllers/MembersController.cs`, `Controllers/AdminSettingsController.cs`, `Services/DatabaseMigrator.cs`,
`Program.cs`. Frontend files: `src/lib/fees.js` (new), `src/components/participants/ParticipantBillingLedgerTab.jsx`,
`src/components/members/ScheduleFeeForm.jsx`, `src/pages/AdminSettingsPage.jsx`.

Migration `20261204170406_FeeEffectiveFrom` (adds only): `MembershipFeeSchedules.effectiveFrom` (nullable).

Tests: `FeeServiceTests.cs` (no default, IsActive / EffectiveFrom, validation, Board approval bills 0 with the warning,
BR-008 409), `WorkflowTests.cs`; browser `e2e-phase4/phase5-fees.spec.js`.

## P5-3 Lifecycle engine

- `Services/LifecycleEngine.cs` (`ILifecycleEngine`) is the one place that decides a member's status. Ladder: Active ->
  Grace (after ValidUntil, for `gracePeriodDays`; 0 = none) -> Arrears (grace over, or an overdue membership bill) ->
  Pending deactivation (`RequireAdminConfirmation`) or Deactivated (`Automatic`) once unpaid for
  `deactivateAfterYearsUnpaid` years -> Deleted. Life Members (category LifeMember, role Lifetime or an active Life
  Member wing) are skipped by billing and expiry. Closed (manual close) is left alone by the job.
- Payment drives status: recording, issuing, editing or deleting a payment re-evaluates that member at once
  (`OnPaymentChangedAsync`), up or down. A paid annual fee for a year at or after ValidUntil extends the membership per
  `renewalAnchor` (FromPreviousExpiry: ValidUntil + validity years; FromPaymentDate: payment date + validity years when
  lapsed); `Payments.validUntilBefore` remembers the old date so deleting / un-paying it gives the extension back.
  `reactivationRule`: PayAllArrears (every overdue membership bill must be paid), PayCurrentYearOnly (only bills of the
  current year count), AdminWaiver (a payment never re-activates a Deactivated / Pending member; an admin waiver does).
- The job (hourly background service, `POST /internal/review-arrears` with the CRON_SECRET bearer, `POST
  /api/members/review-arrears`, `POST /api/members/evaluate-lifecycle`, Admin Settings "Run lifecycle") only moves
  members down by date: marks overdue bills, issues annual bills when `annualBillingEnabled` (fee from the FeeService,
  0 + "Fee not configured" when none), then applies the ladder. `GET /api/members/lifecycle-preview` is the dry run.
- `MemberStatusHistory` (memberId, participantId, from, to, reason, triggeredBy System/User, changedBy, paymentId, at) is
  written on every change; a trigger refuses UPDATE / DELETE / TRUNCATE. `GET /api/members/{id}/status-history`;
  `GET /api/participants/{id}` returns `statusHistory`, shown as the timeline on the Membership tab.
- Pending deactivation: `GET /api/members/pending-deactivation`, `POST /api/members/{id}/confirm-deactivation` (Admin,
  audited). Active Accounts shows a "Pending deactivation (n)" panel with one-click Confirm (admins).
- Waivers: re-activating a member (`PATCH /participants/{id}/status`), `POST /members/{id}/reopen` and
  `POST /members/{id}/renew` without a payment are admin waivers: Admin only (403 otherwise), reason required (400),
  written to the history as "Admin waiver: <reason>". The UI asks for the reason.
- Delete: reason required (400); with `allowDeleteOnlyWhenDeactivated` only a deactivated account (409 otherwise; the
  Delete button is disabled on an active account). The protected `PurgedParticipantRecords` row now also stores the
  last status, total paid and arrears; `DELETE /participants/purged-records/{id}` is removed and a trigger refuses
  UPDATE / DELETE / TRUNCATE. The dashboard audit list is read-only and shows last status and dues.
- One state: the Active / Deactivated lists follow `Participant.isActive`, which the engine keeps in step with the
  member status (Deactivated / Closed = deactivated). The standing (badge, header, Membership tab, list rows) is derived
  from the member status only (Grace / Arrears / Pending deactivation = "Active member · in grace period / in arrears /
  pending deactivation"), no longer from dates.

Backend files: `Services/LifecycleEngine.cs` (new), `Models/MemberStatusHistory.cs` (new), `Models/Member.cs`,
`Models/PurgedParticipantRecord.cs`, `Data/ScciDbContext.cs`, `Services/MembershipLifecycleService.cs`,
`Controllers/MembersController.cs`, `Controllers/ParticipantsController.cs`, `Controllers/InternalController.cs`,
`Controllers/AdminSettingsController.cs`, `Services/DatabaseMigrator.cs`, `Program.cs`.
Frontend files: `src/lib/lifecycle.js` (new), `src/components/members/MemberStatusTimeline.jsx` (new),
`src/components/members/PendingDeactivationPanel.jsx` (new), `src/pages/ParticipantDetailPage.jsx`,
`src/pages/ParticipantSearchPage.jsx`, `src/components/participants/ParticipantSearchBar.jsx`,
`src/components/participants/MembershipStandingBadge.jsx`, `src/components/dashboard/PurgedAccountsAuditWidget.jsx`,
`src/components/dashboard/DashboardAlertsWidget.jsx`, `src/components/members/CloseReopenControls.jsx`,
`src/api/members.api.js`, `src/api/participants.api.js`, `src/hooks/useMembers.js`, `src/hooks/useParticipants.js`.

Migration `20261204171920_LifecycleStatusHistory` (adds only): table `MemberStatusHistory` with index and protection
triggers, `Payments.validUntilBefore`, `PurgedParticipantRecords.lastStatus/totalPaid/arrearsAmount` and its
protection triggers.

Tests: `LifecycleTests.cs` (grace 0/30/90, job moves down + history, 3 years unpaid in both modes + confirm, pay arrears
-> Active with ValidUntil per anchor and the history, payment delete gives the extension back, waiver needs Admin +
reason, delete only from Deactivated + protected record and history cannot be changed, standing follows the status);
browser `e2e-phase4/phase5-lifecycle.spec.js`.

## P5-4 Youth Club rules

- `WingRules.YouthAgeError` (YouthClub settings `minAge` / `maxAge`): the API refuses a Youth Business Club enrolment
  outside the limits on the enrolment date ("The Youth Business Club is for members aged 18 to 35. This person is 36
  (date of birth ...)."), at `POST /participants/{id}/wing-enrollments`, at registration with the second-generation
  youth link, and when the date of birth of an active (non-alumni) youth member is edited (`PUT /participants/{id}`,
  400 with `error.fields.dateOfBirth`). Alumni records are history and are not checked.
- The job follows `onAgeOut`: MoveToAlumni archives an over-age enrolment (as before); FlagOnly leaves it, and the
  dashboard alert lists it.
- Text from the settings instead of "40": wing form ("Active Youth Member (18 to 40)", "Aged Out (Over 40)"), the
  wing description on the participant Wings tab, dashboard KPI card ("Ages 18 to 40"), alerts and wing analytics.

Backend files: `Services/WingRules.cs`, `Controllers/ParticipantsController.cs`, `Services/MembershipLifecycleService.cs`.
Frontend files: `src/components/participants/WingEnrollmentForm.jsx`, `SpecialWingsManager.jsx`,
`src/components/dashboard/DashboardKpiCards.jsx`, `DashboardAlertsWidget.jsx`, `WingsGenderAnalytics.jsx`.

Tests: `YouthClubTests.cs` (36 refused / 35 accepted with max 35, under-age refused, alumni not checked, DOB edit
checked, FlagOnly vs MoveToAlumni); browser `e2e-phase4/phase5-youth.spec.js` (API refuses 36, form and dashboard say 35).

## P5-5 Enterprise scale engine

- `Services/BusinessScaleEngine.cs` is the ONE engine, driven by the Scale settings: tiers Micro, Small, Medium, Large,
  Extra Large; groups Manufacturing, Services, Trading; upper limits (turnover LKR Mn, employees) per group and tier
  (above Large = Extra Large); the group comes from the admin-editable sector -> group table (exact match, no keyword
  matching; a sector not listed uses `defaultGroup`); `criteriaRule` HigherOf / LowerOf / TurnoverPrevails, explained in
  plain words on screen and in every result (`explanation`). Defaults are the National SME framework values marked
  "to be confirmed by the chamber" (`toBeConfirmed`, shown as a warning). Validation: every limit must be above the
  previous tier's, no blanks or negatives (400 with `error.fields`).
- `POST /api/scale/classify` `{ turnoverMillions, employees, sector, sectorGroup }` -> `{ tier, group, criteriaRule,
  turnoverTier, employeeTier, rulesVersion, explanation }`. The business form preview and the Admin simulator call it;
  saving / editing a business profile and the club-affiliate upgrade use the same engine. The old frontend classifier
  (`calculateEnterpriseScale`), the Admin page copy, the backend `ClassifySize` copy, the dashboard keyword grouping and
  the old `/api/admin/settings/scale-thresholds` endpoints are removed.
- Save flow: Edit -> Preview impact ("Businesses that will change tier: N", samples "Name: Small -> Medium") -> Confirm
  and save (enabled only after a valid preview). The save is a new settings version (change history); a background job
  (`ScaleRecalculationService`) then re-classifies every business that is not a manual override and stamps
  `BusinessProfiles.scaleRulesVersion` and `classifiedAt`. `GET /api/scale/status` shows the job and the stored tier
  counts. Manual overrides are never changed.
- Dashboard: sector groups from the same map, tier counts are the stored tiers (no fallback numbers); the tier cards show
  the limits from the settings (default group); the matrix counts Micro with Small ("Micro & Small").

Backend files: `Services/BusinessScaleEngine.cs` (rewritten), `Controllers/ScaleController.cs` (new),
`Controllers/SettingsController.cs`, `Controllers/ParticipantsController.cs`, `Controllers/AdminSettingsController.cs`,
`Controllers/DashboardController.cs`, `Models/Participant.cs`, `Program.cs`, `Services/DatabaseMigrator.cs`.
Frontend files: `src/components/settings/ScaleSettingsPanel.jsx` (new), `src/api/scale.api.js` (new),
`src/components/settings/SettingsSectionPanel.jsx` (confirmAfterPreview), `src/pages/AdminSettingsPage.jsx`,
`src/components/participants/BusinessProfileForm.jsx`, `src/components/dashboard/SectorScaleAnalytics.jsx`,
`src/api/adminSettings.api.js`, `src/hooks/useAdminSettings.js`.

Migration `20261205142256_BusinessScaleVersion` (adds only): `BusinessProfiles.scaleRulesVersion`, `classifiedAt`.

Tests: `ScaleTests.cs` (criteria rules, sector map without keywords, increasing / negative validation, non-admin 403,
preview count = businesses changed after confirm, version stamped, override untouched, classify = stored tier);
`RoleTests.cs` now uses `evaluate-lifecycle` for the admin-only settings action; browser
`e2e-phase4/phase5-scale.spec.js`.

## P5-6 Chamber info and signatories

Chamber name, legal status, head office, contacts and signatories come only from the Chamber and Signatories settings.
No hard-coded chamber name or address is left in the certificate, data sheet, executive report, blank PDF forms,
document preview, dashboard / admin headers or the login page. An empty name prints "Chamber name not configured"
(address: "Chamber address not configured"), and admins see a "Not configured: …" warning with a link to Admin Settings
on the dashboard, data sheet, certificate and executive report.

Backend: `Controllers/ParticipantsController.cs` (`certificate-data` → `chamberInfo` from settings, with `configured`
flags; no fixed names), `Controllers/SettingsController.cs` (new anonymous `GET /api/public/chamber`: name, short name,
login text and `configured` only; the full section still needs sign-in).

Frontend: new `src/lib/chamber.js` (name / heading / contact / legal lines with the "not configured" text),
`src/hooks/useChamber.js`, `src/components/common/ChamberNotConfiguredNotice.jsx`; changed
`src/lib/exportTemplates.js` (blank PDFs take the chamber), `src/components/common/DocumentPreviewModal.jsx`,
`src/components/participants/MembershipCertificateModal.jsx`, `src/components/participants/OfficialDataSheetModal.jsx`
(also no "Ratnapura" fallback for a missing district), `src/components/dashboard/ExecutiveReportDialog.jsx`,
`src/pages/DashboardPage.jsx`, `src/pages/AdminSettingsPage.jsx`, `src/pages/LoginPage.jsx` (name + login text),
`src/components/layout/AppShell.jsx` (logo alt text), `src/api/settings.api.js` (`getPublicChamber`).

Tests: `ChamberInfoTests.cs` (name change on certificate data and the public login endpoint; empty → not configured,
no hard-coded name); browser `e2e-phase4/phase5-chamber.spec.js` (name on the data sheet PDF, dashboard and login
page; empty name → admin warning).

## P5-7 Admin Settings UI (functional only)

- Every settings section panel has Save (with an optional reason), Preview impact (dry run: changed fields, counts of
  what moves, samples), Change history (old → new per field, who, when, why), "Last changed by … on …" and inline
  per-field API errors (from P5-1; Scale saves only after a preview, P5-5).
- Fee matrix: every fee add / change / activate / deactivate / delete is written to the settings change log as section
  `Fees` (`"Category Year".field`, old → new), shown under Change history with "Last changed by …". The fee form takes
  an optional reason, shows the API message inline (one toast per action) and states its impact (the next bill uses
  the new amounts; issued bills do not change; a billed fee is locked, BR-008). `GET /api/settings/Fees/history`.
- "Run lifecycle now" (Policies tab, `LifecycleRunPanel`): Preview first (`GET /api/members/lifecycle-preview`: count,
  per target status, first 50 moves with reasons, youth members over the maximum age and how many move to Alumni); the
  Run button is enabled only after a preview with something to change. Replaces the old "Auto-Inactive" card.
- "Backfill unique IDs" and "Root Fail-Safe" are not present (checked; nothing to remove).

Backend: `Controllers/AdminSettingsController.cs` (fee snapshot + `LogFeeChangeAsync`, optional `reason` on
`PUT /api/admin/settings/fees`), `DTOs/AuthDtos.cs`, `Controllers/SettingsController.cs` (`Fees` history),
`Controllers/MembersController.cs` (youth age-out in the lifecycle preview). No migration (uses `SettingsChangeLogs`).

Frontend: new `src/components/settings/LifecycleRunPanel.jsx`; `src/components/settings/SettingsSectionPanel.jsx`
(exports `HistoryPanel`), `src/pages/AdminSettingsPage.jsx`, `src/hooks/useAdminSettings.js` (`ownMessages`).

Tests: `SettingsUiTests.cs` (fee history old/new for save, deactivate and delete; section history old/new; non-admin
PUT of every section and the fee table → 403, lifecycle run → 403; lifecycle preview count = status changes of the
run); browser `e2e-phase4/phase5-admin-settings.spec.js`.

## P5-8 Tests

Where each required test is (backend = `tests/Scci.MembershipApi.Tests`, browser = `SCCI-Frontend/e2e-phase4`):

| # | Required test | Backend | Browser |
|---|---|---|---|
| 1 | Fee change used by the next bill; deactivated fee → "No fee set", no fallback | `FeeServiceTests.A_fee_change_is_used_by_the_next_bill_and_a_deactivated_fee_gives_No_fee_set`, `IsActive_and_EffectiveFrom_are_honoured` | `phase5-fees.spec.js` |
| 2 | Grace 0 / 30 / 90 day transitions | `LifecycleTests.Grace_period_0_30_90_days`, `The_job_moves_members_down_by_date_and_writes_the_history` | — |
| 3 | Unpaid 3 years → Pending deactivation or Deactivated | `LifecycleTests.Unpaid_3_years_is_pending_deactivation_with_confirmation_or_deactivated_automatically` | — |
| 4 | Paying arrears → Active at once, ValidUntil per anchor, history of each step | `LifecycleTests.Paying_the_arrears_…`, `Renewal_anchor_FromPaymentDate_…` | `phase5-lifecycle.spec.js` (timeline) |
| 5 | Delete only from Deactivated; protected record cannot be deleted; blocked for Active | `LifecycleTests.Delete_only_from_Deactivated_…` | `phase5-lifecycle.spec.js` |
| 6 | Youth max age 35: 36 refused; form / dashboard say 35 | `YouthClubTests.Max_age_35_refuses_a_36_year_old_…` | `phase5-youth.spec.js` |
| 7 | Scale threshold change: preview count = actual changes; form preview, simulator, dashboard agree | `ScaleTests.Preview_count_equals_…` | `phase5-scale.spec.js` |
| 8 | Chamber name change on a certificate / PDF | `ChamberInfoTests` | `phase5-chamber.spec.js` (data sheet PDF, dashboard, login) |
| 9 | Every settings change in Change history with old / new values | `SettingsTests`, `SettingsUiTests` (sections and fees) | `phase5-settings.spec.js`, `phase5-admin-settings.spec.js` |
| 10 | Non-admin PUT of any setting → 403 | `SettingsUiTests.A_non_admin_cannot_change_any_setting`, `SettingsTests`, `RoleTests` | — |
| 11 | Document rules (item 0) | `DocumentRuleTests` | `phase5-documents.spec.js` |
| 12 | Locked approval flow (Phase 4 / 4c) still passes | `WorkflowTests`, `IntakeSaveTests`, `AwaitingDecisionTests` | `workflow.spec.js`, `applications.spec.js`, `intake.spec.js`, `phase4b.spec.js`, `phase4c-*.spec.js` |

## How to run the tests

- Backend: `dotnet build Scci.slnx` and `dotnet test Scci.slnx` (each test class creates and drops its own throwaway
  database; the connection comes from the environment / user secrets, never the real database). While a dev API holds
  `bin/`, add `--artifacts-path obj/<folder>`.
- Frontend: `npm ci` and `npm run build`.
- Browser: run the API on a throwaway database (e.g. `scci_p4_e2e`, port 5100), Vite with
  `DEMO_API_TARGET=http://localhost:5100 npx vite --port 5175`, then
  `E2E_BASE_URL=http://localhost:5175 PW_CHANNEL=msedge npx playwright test -c playwright.phase4.config.js`.
  The specs that change settings put the old values back at the end.

Results at `p5-done`: backend 175 passed, 0 failed; browser 32 passed, 1 skipped (`workflow.spec.js` "P4-4: no fee
configured bills 0" skips itself when the e2e database has already billed the ApprovedAssociation fee for this year, a
data condition; the same rule passes in `WorkflowTests.No_fee_configured_bills_zero_with_a_warning`); `npm ci` + build
on a fresh clone pass.

## Known limits

- Old application-level documents migrated as other documents may exceed 3 for a participant; they are all kept, and
  adding another is blocked until the count is below 3.
- A BR certificate that was stored only as an application document is migrated as an other document labelled
  "BR certificate (from application)"; it does not fill the business's BR slot until it is uploaded there.
- `/internal/review-arrears` accepts POST only: a scheduler that called it with GET must switch to POST.
- Members that the old job set to "Inactive" / "Arrears" keep that value until the engine moves them; they count as
  Arrears (shown "Active member · in arrears"). Deactivated / deleted counts on the dashboard are not yet split by the
  new statuses.
- Existing businesses keep their stored tier until the first Scale save (or an edit of the business) re-classifies them
  with the engine; bulk import does not create business profiles, so it has nothing to classify.
- Youth age is checked only when a date of birth is on file (a youth enrolment without one is accepted). The youth
  "age category" bands of the client form (Under 25, 25-30, 31-40) are form values and are unchanged.
- Province rules ("one year in Sabaragamuwa", district lists, form placeholders) are business rules / sample text,
  not chamber details, and stay as they are. The logo images are files, not settings.
- The fee change history starts at P5-7: fee changes made before it are not in the log. Fee years in the Add Fee
  Schedule form are limited to 2020-2035 by the form (the API accepts 2000-2100).
- The membership certificate component reads the settings but is not opened from any page in scope (the data sheet
  is), so the browser test checks the data sheet PDF; the certificate data API is tested in the backend.
- Re-activation and renewal prompts use the browser prompt dialog (functional only; the final UI is Phase 7).
