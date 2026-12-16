# Phase 8: 8a UI polish, family link, handover record; 8b clean-test-data, full demo seed, verification (release/r1-phase8)

Branch `release/r1-phase8` in both repos, created from `release/r1-phase7` (tag `p7d-done`). Commits are named `P8-<n>`.
Tags `p8a-done` (8a) and `p8-done` (8a + 8b). Release 1 only. The same file is kept in SCCI-Backend.
8b commits are named `P8b-<n>`.

**Restart the dev API:** one additive migration was added (`20261206074726_FamilyLinksAndHandovers`: tables
`ParticipantLinks` and `BusinessHandovers`). It is applied when the API starts.

## Progress / Remaining

All items P8-0 to P8-5 (8a) and P8b-1 to P8b-4 (8b) are done. Nothing remains in Phase 8.

| Item | Commit | State |
|------|--------|-------|
| P8-0 Fees on approval follows the chosen category | P8-0 | Done (build + browser test, 3 states) |
| P8-0b All hand-written chips use the shared Chip | P8-0b/P8-0c | Done (build + browser suite) |
| P8-0c No coloured left line on Applications rows | P8-0b/P8-0c | Done (Phase 7b test updated) |
| P8-0d One shared dialog replaces prompt / confirm / alert | P8-0d | Done (build + browser tests) |
| P8-1 Fee matrix: every category, "Not configured" rows | P8-1 | Done (build + browser test) |
| P8-2 Applications Filters: Category + registration date range | P8-2 (both repos) | Done (build + backend + browser test) |
| P8-3 Family link (record only) | P8-3/P8-4 (both repos) | Done (backend tests + browser test) |
| P8-4 Business handover record (record only) | P8-3/P8-4 (both repos) | Done (backend tests + browser test) |
| P8-5 Tests, full suites | this file | Done (see Tests) |
| P8b-1 `clean-test-data` command | P8b-1 (backend) | Done (5 backend tests incl. `--confirm` on a throwaway DB) |
| P8b-2 `seed-demo --full` | P8b-2 (backend) | Done (backend tests) |
| P8b-3 `phase8-verify.spec.js` | P8b-3 (frontend) | Done (5 browser tests on a `--full` seeded throwaway DB) |
| P8b-4 Exact commands | this file | Done (see Commands) |

## Done

- **P8-0** The "Fees on approval" card follows the membership category as soon as it is selected in the draft form
  (also preselected when the participant type has one category, such as Corporate). Admin: entrance + annual fee for
  the category and the current year; no category: "Select a membership category to see the fees."; no schedule: the
  "Fee not configured" warning. Other users see the short note. FeeService is unchanged (no fallbacks).
- **P8-0b** About 190 hand-written chips and badges (spans and state-based class strings) now use `Chip` /
  `chipTone` from `src/components/common/Chip.jsx`: forms, modals, Wing Directory, Billing tab, Dashboard renewal
  register, detail modals and lists. Same text and logic. Purple, indigo, sky and pink shades map to the logo palette
  (blue, cyan, red).
- **P8-0c** The 4 px coloured type line on the Applications rows is gone. `data-type` stays.
- **P8-0d** `src/components/common/AppDialog.jsx`: `askDialog({ title, message, reason: 'required' | 'optional',
  quickReasons, destructive, confirmLabel, notice })`, `askConfirm(message)`, `notify(message)`, mounted once in
  `App.jsx`. Glass style (the shared dialog surface), red Confirm for destructive actions, a validation message when a
  required reason is empty. Replaced every `window.prompt`, `window.confirm` and `window.alert` in `src`: activate /
  re-activate without a payment (reason required), reopen without a payment (reason required), deactivate, remove
  representative / document / photo / wing enrolment / business / payment, delete draft application, discard intake,
  change category, delete fee schedule, delete records of the chamber modules, error notices. Same API calls.
- **P8-1** Admin Settings, "Category & Club Fee Matrix": a matrix for one year (default the current year, a year box)
  with all 9 categories of the system (5 membership categories + 4 clubs and wings) as rows, Entrance and Annual
  columns, "Not configured" where no fee is set, "Edit" or "Set fee" per row (the existing form and save). The women
  and approved-association categories can now be chosen in the schedule form. The two schedule tables stay below.
- **P8-2** Applications Filters panel: "Membership category" and "Registered from / to". Backend (additive query
  params on `GET /participants`): `category` (the category applied for, or the member's category), `registeredFrom`,
  `registeredTo` (participant registration date, `yyyy-MM-dd`). Filter chips with remove buttons.
- **P8-3** Family link. New table `ParticipantLinks` (stored once: the related participant is the `Relation`
  of the participant: Father, Mother, Son, Daughter, Spouse, Sibling, Other; `isNextSuccessor`). Endpoints:
  `GET /participants/{id}/links` (read), `POST` and `DELETE /participants/{id}/links/{linkId}?reason=` (Admin only).
  Both profiles show it, the other side with the inverse label (a father shows "Son: name", the son shows "Father: name";
  Mother / Daughter by the gender of the participant; "Parent" / "Child" when unknown), with the SCCI-A or SCCI-M number
  and an Open link. Several links allowed; duplicates (either direction) and self links refused. Audit: rows in
  `ParticipantChangeLogs` for both participants (`FamilyLink`, `FamilyLinkRemoved`). UI: "Family & succession" card on
  the Profile tab (Individual and Organisation); Add link and Remove (with the shared dialog) for Admin only.
- **P8-4** Business handover record. New table `BusinessHandovers`. Endpoints: `GET /participants/{id}/handovers`,
  `POST /participants/{id}/business-profiles/{businessId}/handovers` (to-participant, effective date, optional note),
  `DELETE /participants/{id}/handovers/{handoverId}?reason=` (Admin only for add / remove). Shown under the business on
  A's Businesses tab ("Handed over to B on <date>") and on B's Businesses tab ("Taken over from A on <date>:
  <business>"). Several allowed, audited (`BusinessHandover`, `BusinessHandoverRemoved`) on both profiles.
  No change to fees, approvals, numbers or ownership: the business stays on A's profile.

## Phase 8b

- **P8b-1 `clean-test-data`** (Development only; any other environment exits with code 2). Default is a DRY RUN: it
  prints the database name first, then row counts per table that would be deleted, then what is kept. It deletes only
  with `--confirm`, and only if a file in `db-backups` is newer than 30 minutes (else exit code 4, nothing changed).
  Removed: participants and everything attached (profiles, businesses, applications, approval steps, payments,
  documents, wing enrolments, family links, handover records, change / audit logs, status history, purged records,
  chamber-module links to participants) and the number counters (`CodeSequences`), so the first SCCI-A and SCCI-M
  numbers are 0001 again. Kept: the admin user(s), `SystemSettings` (fees, scale thresholds, chamber info, signatories,
  master lists), `MembershipFeeSchedules`, `SettingsChangeLogs`, `__EFMigrationsHistory`. Tables that point at a removed
  table are found from the model and the live foreign keys. The two append-only tables (purged records, status history)
  have their USER triggers switched off inside the one transaction and switched on again before it commits.
- **P8b-2 `seed-demo --full`**: the standard demo data plus: General / Corporate / Association participants; one
  business per size (Micro, Small, Medium, Large, Extra Large); Youth, Women's, Differently-Abled and Life Member wings;
  applications in Draft, Under Review, Needs More Information, Committee Approved, Approved and Rejected; three
  paper (existing) members with old dates and historical payments; members in Active, Grace, Arrears, Pending
  Deactivation, Deactivated and a deleted (protected) record; "Demo Father Perera" (Life Member, 3 businesses) with
  "Demo Son Perera" (approved through the normal flow), a family link and one handover; a youth member near the age-out
  limit; a member whose renewal is due within 30 days; "Demo Unpriced Association" (no fee for its category). Numbers
  come only from the real services. Everything is `isDemo` and is removed by `seed-demo --remove`.
- **P8b-3 browser checks** (`e2e-phase4/phase8-verify.spec.js`, run with `E2E_SEED=full`): KPIs equal independent
  counts from the participants list; every lifecycle state, size tier, stage and wing is present; sector, scale and
  cross-tab totals equal the number of roll businesses; after approve, reject, deactivate, reactivate, link and renew a
  Dashboard reload shows the new KPIs, awaiting-decision rows and alerts; renewal horizon, urgent action, pending
  deactivation and youth age-out alerts; "Fee not configured" after Board approval of the unpriced association; Active
  and Deactivated lists show the seeded states; family card and handover on both profiles of the father / son; SCCI-A
  until the Board approves, SCCI-M after, never reused or given to a rejected application.
  Result: **5 passed**. No product bug was found by these checks (the first failures were test mistakes: wrong decision
  value, the Fee-not-configured warning only appears after Board approval, deactivate goes through the status endpoint,
  and `--full` is a complete seed that must not follow a plain `seed-demo`). `test-api.mjs` now runs `seed-demo --full`
  when `E2E_SEED=full`.
- **Real dev DB, DRY RUN only** (database `membership`, nothing changed): would remove Payments 12, ApprovalSteps 21,
  SupportingDocuments 3, MembershipApplications 10, MemberStatusHistory 4, Members 22, BusinessProfiles 28,
  WingEnrollments 17, Representatives 18, ParticipantDocuments 8, IndividualProfiles 16, OrganisationProfiles 5,
  Participants 32, PurgedParticipantRecords 11, TourParticipants 3, CodeSequences 5 (BankAccounts, StatutoryCompliances,
  ParticipantChangeLogs, ServiceParticipants 0; BusinessHandovers and ParticipantLinks do not exist yet there because
  the dev API has not been restarted since the 8a migration). TOTAL 215 rows. Kept: Users 1, SystemSettings 33,
  SettingsChangeLogs 8, MembershipFeeSchedules 7, __EFMigrationsHistory 12.

## Commands (run from the SCCI-Backend folder; Development only)

Stop the dev API first if it locks `bin/`, or add `--artifacts-path obj/p8-artifacts` to the build.

1. Backup (a fresh file in `db-backups` newer than 30 minutes is required before `--confirm`):
   `powershell scripts/backup-db.ps1` (writes `membership_<date>_<time>.backup` to `../db-backups`, outside the repository).
2. Clean, dry run (read only, prints counts): `dotnet run -- clean-test-data`
3. Clean, delete: `dotnet run -- clean-test-data --confirm`
4. Seed everything: `dotnet run -- seed-demo --full`
5. Remove the demo data: `dotnet run -- seed-demo --remove`

Use these only on a database you can lose. The `--confirm` step was tested only on throwaway databases, never on the
dev database.

## Tests

- New: `e2e-phase4/phase8-ui.spec.js` (3 tests: P8-0 three fee states, P8-1 fee matrix, P8-3/P8-4 father with 3
  businesses + son with a normal application + link + handover on both profiles + removing the link with the dialog +
  the new Filters). Content and console errors only.
- Changed: `phase5-lifecycle.spec.js` (shared dialog; also: empty reason blocked, Cancel does nothing, valid reason
  accepted), `applications.spec.js`, `phase5-documents.spec.js` (no more `page.on('dialog')`), `phase7b-ui.spec.js`
  (no left type line), `phase7-ui.spec.js` (new fee text).
- Backend: `FamilyAndHandoverTests` (11 tests): link both ways with inverse labels, entered from the child side,
  refusals, remove + audit, no side effect on numbers / applications / payments / ownership, handover visible on both
  sides and audited, validation, Admin only for add / remove (4 roles), read allowed. Full backend suite: **229 passed**.


## Known limits (8b)

- `clean-test-data` removes ALL participants, not only demo rows. It is for resetting a test database before real data entry.
- `seed-demo --remove` leaves the protected status-history rows of removed demo members (the database refuses deletes there); they are harmless and are removed by `clean-test-data`.
- `seed-demo --full` refuses to run when demo data already exists; run `seed-demo --remove` first.
- The guard only checks that the newest file in `db-backups` is recent; it does not open or verify the backup.

## Known limits

- The dialogs that already existed as their own inline panels (the "Delete participant" panel with its reason, the
  approval decision reasons, the eligibility override reason field) were not native popups and were kept as they are;
  only native browser popups were replaced.
- P8-0b: state colours that carry meaning in selection toggles (filter buttons, selected cards), icon tiles and
  full-width alert banners keep their Tailwind classes; only chips, badges and pills were converted. Because the
  palette has six tones, purple / indigo / sky / pink chips now show in blue, cyan or red.
- P8-1: the system has 9 categories (5 membership categories and 4 club / wing fees), not 11; the matrix lists those 9.
- P8-3: an older single-parent field (`ParentParticipantId`, used by the Youth Business Club "parent linkage" in New
  Intake) stays as it is. It cannot hold several links, a spouse or an inverse label, so the new links are a separate
  record-only table.
- P8-3: the relation is entered as "the linked participant is this participant's <relation>". The inverse label for
  Mother / Father / Son / Daughter depends on the stored gender; with no gender it reads Parent / Child.
- P8-4: a handover record is not undone by adding a new one; remove it (Admin, optional reason) if it was a mistake.
- P8-2: the date range filters the participant's registration date (the date the record was created).
- Full browser suite on a fresh throwaway database (`scci_p8_full_e2e`): **68 passed** (10.4 min; 65 earlier tests + 3 Phase 8 tests). No regressions.
- Final full browser suite on a fresh throwaway database seeded with `seed-demo --full` (`scci_p8b_full_e2e3`): **72 passed, 1 skipped** (7.4 min; includes the 5 `phase8-verify` tests). Full backend suite: **234 passed**.
