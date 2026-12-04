# Phase 5 changes (release/r1-phase5)

Branch `release/r1-phase5`, created from `release/r1-phase4`. One commit per item (`P5-<n>`). The same file is kept in
SCCI-Backend and SCCI-Frontend.

## Progress / Remaining

| Item | State |
|------|-------|
| P5-0 Housekeeping and document rules | Done (backend + browser tests pass) |
| P5-1 Settings engine | Done (backend + browser tests pass) |
| P5-2 FeeService | Done (backend + browser tests pass) |
| P5-3 Lifecycle engine | Remaining |
| P5-4 Youth Club settings | Remaining |
| P5-5 Scale engine | Remaining |
| P5-6 Chamber info and signatories | Remaining |
| P5-7 Admin Settings UI | Remaining |
| P5-8 Tests + this document | Remaining |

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

## How to run the tests

- Backend: `dotnet build Scci.slnx` and `dotnet test Scci.slnx` (each test class uses its own throwaway database).
  While a dev API holds `bin/`, add `--artifacts-path obj/p4b-artifacts`.
- Frontend: `npm ci` and `npm run build`.
- Browser: start the API on a throwaway database (see `playwright.phase4.config.js`), then
  `E2E_BASE_URL=http://localhost:5175 PW_CHANNEL=msedge npx playwright test -c playwright.phase4.config.js`.

## Known limits

- Old application-level documents migrated as other documents may exceed 3 for a participant; they are all kept, and
  adding another is blocked until the count is below 3.
- A BR certificate that was stored only as an application document is migrated as an other document labelled
  "BR certificate (from application)"; it does not fill the business's BR slot until it is uploaded there.
- `/internal/review-arrears` accepts POST only: a scheduler that called it with GET must switch to POST.
