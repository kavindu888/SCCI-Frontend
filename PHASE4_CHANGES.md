# Phase 4: membership flow

> **Partly superseded (2026-12-10):** the BR-008 fee lock was removed and the BR-016 residence rule is now a warning only. See SETTINGS_ALL_WORK_R1.md in SCCI-Backend.

Release 1 scope: Dashboard, New Intake, Applications (Active and Deactivated), Admin Settings. Admin role only.

## Progress / Remaining

- [x] P4-0 Repo setup: DEV_SD and release/r1-phase4 in both repos; monorepo scripts and notes copied into the backend
- [x] P4-1 Edit semantics (cleared fields stored as empty), EF model aligned with DB
- [x] P4-2 Approval flow: Committee, then Board; status timeline; reasons; audit (backend 5181b07, frontend 36b32a0)
- [x] P4-3 Eligibility checks with logged admin override
- [x] P4-4 Final approval: member code and bill from fee matrix
- [x] P4-5 New Intake: 5 steps, wing chips, quick registration kept; fields save and reload (frontend 4747116)
- [x] P4-6 Applications: Active and Deactivated tabs, search, filters, chips, open (frontend 1965689)
- [x] P4-7 Header shows "Role: Admin" (frontend c89f04e; checked in the browser tests)
- [x] P4b-8 New Intake step 4 offers only the categories of the participant type (API enforces it too)
- [x] P4b-9 Eligibility "NIC or passport copy" reads the same record as step 4; step 5 no longer shows a stale result
- [x] P4b-10 After submit: "Submitted, awaiting Committee decision" with a link to the review screen; full flow checked in the browser
- [x] P4b-11 Participant page, Applications tab, "Logs (n)": the real ApprovalSteps in three groups
- [x] P4b-12 Dashboard "Awaiting decision" card with real counts, linked to the filtered Applications list

## Changes

### P4-0 Repo setup
- Branches `DEV_SD` (= `origin/main` at `fef7412` backend, `912cce3` frontend) and `release/r1-phase4` created and pushed in both repos.
- Copied from the old monorepo into SCCI-Backend: `scripts/backup-db.ps1`, `scripts/set-db-password.js` (paths adjusted for the new repo layout), `db/scripts/001_force_admin_password_change.sql`, `dotnet-tools.json`, `PHASE3_CHANGES.md`, `RELEASE_NOTES_R1.md`, and the README "First login" section.
- `.gitignore` still ignores `PHASE*_CHANGES.md`; only the reviewed `PHASE3_CHANGES.md` and `PHASE4_CHANGES.md` are tracked.

### P4-1 Edit semantics
- Before: the participant, business-profile and representative updates ignored `null` and the frontend sent `null` (or nothing) for a cleared field, so the old value silently stayed. Cleared numbers and dates (turnover, employees, date of birth, registration date) could never be removed.
- Now (backend, `Services/SentFields.cs`): a field **present** in the request body is saved, even when empty; a field **absent** from the body is left unchanged. Empty text is stored as NULL (as `''` for the two NOT NULL columns `mobile`, `email`, `businessRegistrationNo`). Required fields (name, NIC, registration number, legal status, business name, representative name/role) answer 400 with a clear message instead of being kept silently.
- Frontend: editing a representative now sends cleared fields as `null` (it used to drop them).
- EF model vs migrations: `dotnet ef migrations has-pending-model-changes` reports no changes.
- Tests: `EditSemanticsTests` (3 tests); `IntakeSaveTests.Edit_with_blank_fields...` updated to the new rule.
- How to test: open a participant, Edit Profile, clear e-mail and gender, save, reload: both are empty.

### P4-7 Header role
- Cause: the API puts the role in the token under `role` twice (ClaimTypes.Role is mapped to `role`), so it decoded as `["Admin","Admin"]` and React printed "AdminAdmin".
- Fix (frontend `src/lib/auth.js`): role values from all role claims are collected and de-duplicated; `user.role` is always one string.
- How to test: sign in as admin; the dashboard reads "Role: Admin".

### P4-2 Approval flow (backend 1 commit with P4-3 and P4-4: they share one transaction path)
- Statuses: Draft, Under review (`UnderReview`), Pending further information (`NeedsMoreInformation`), Committee approved (`CommitteeApproved`), Board approved (`Approved`), Not approved (`Rejected`). Older values are mapped (`Submitted`/`CommitteePending` to Under review, `BoardPending` to Committee approved, `BoardApproved` to Approved) by `ApplicationStatus.Normalize`.
- `POST /api/membership-applications/{id}/submit` `{ overrideReason?, notes? }`: Draft or Pending further information to Under review.
- `POST /api/membership-applications/{id}/decision` `{ stage: Committee|Board, decision: Approved|NotApproved|NeedsMoreInformation, reason, overrideReason?, meetingNo?, meetingDate? }`, Admin only. The Committee decides on Under review; the Board only on Committee approved (BR-027). "Not approved" and "Pending further information" need a reason (400 without).
- Every change writes an `ApprovalStep` with `recordedBy` (display name and username), `fromStatus`, `toStatus`, time and the reason. The steps are the application's timeline. New migration `20261204134438_ApplicationWorkflow` (additive: 3 columns on `ApprovalSteps`, 2 on `MembershipApplications`). Adoption of pre-migration databases skips the new columns; the migration creates them right after.
- Removed endpoints that bypassed the flow: `/eligibility`, `/approval-steps`, `/approve` (the UI no longer calls them).
- Reasons: at most 3 (BR-026); reasons, category and category data can be edited while Draft or Pending further information.

### P4-3 Eligibility checks and override
- `GET /api/membership-applications/{id}/eligibility-check`, also returned as `eligibilityChecks` on the application. Rules: BR-025 proposer, BR-026 exactly 3 reasons, BR-016 district Ratnapura/Kegalle and operating at least 1 year (earliest business registration/establishment date, else declared years in business), BR-014 a compliance document (tax receipt, EPF/ETF, VAT or NBT), BR-015 a bank statement (new document type `BankStatement`), required documents (NIC or passport for individuals, BR certificate for organisations, plus any document marked mandatory).
- Checked on submit, Committee approval and Board approval. Failing rules give 422 with `failedChecks`. An administrator can continue with `overrideReason` (blank is refused); the override is logged as an `EligibilityOverride` step listing the reason and every rule not met.

### P4-4 Final approval
- Board approval (and the administrator activation of legacy records, which now needs a reason) makes the participant a member with a generated `SCCI-M-YYYY-NNNN` code (a free legacy number typed by the admin is kept), and bills entrance + annual fee from the fee matrix for the application's category and the current year.
- No active fee for the category and year: the bill is 0, `feeNotConfigured` is set on the application and a "Fee not configured" step is logged; approval is not blocked.
- BR-008: once any member of a category is billed for a year, that year's fee for the category cannot be changed or deleted (409). `GET /api/admin/settings/fees/billed` lists the locked category/year pairs.
- Tests: `WorkflowTests` (5): full Committee then Board path with code, bill and BR-008 lock; zero bill with warning; override with reason; reasons required and resubmit; fourth reason refused. Updated `IntakeSaveTests` and `RoleTests` to the new endpoints.

### P4-2..4 Frontend (application page and intake step 5)
- One status header on every step of the application: current status and timeline Draft, Under review, Committee approved, Board approved; "Pending further information" / "Not approved" shown with the reason, user and time.
- Eligibility & submit step: the checklist from the API; submit, or (admin) submit with a mandatory override reason. Review & approval step: Committee form, then Board form (Approve / Pending further information / Not approved, meeting reference and date, reason required except for Approve), and the activity log (user, time, status change, reason; overrides and "fee not configured" in amber).
- After Board approval: member code and first bill; "Fee not configured" warning with a link to Admin Settings.
- Intake step 5 uses the same components. "Activate legacy member" (admin) now needs a typed reason (the pre-filled default reason is gone).
- Removed: hard-coded sample applications shown when the API failed or nothing was pending; the dashboard link to `/applications` (no such page) now opens the Applications list.
- Browser tests: `e2e-phase4/workflow.spec.js` (header role, full flow, override, not approved, fee not configured), each asserting page content and no console errors. How to run: see `playwright.phase4.config.js`.

### P4-5 New Intake (frontend)
- Kept: the 5 steps (Participant, Business, Representatives & Wings, Application, Submit), the three quick-registration choices (General Member, Corporate, Association) and the wing chips in step 3 (the selected chip now reports its state to screen readers).
- Fixed: editing the participant in step 1 filled a blank district with "Ratnapura" and saved it; a blank district now stays blank ("Not recorded"). The save showed its success message twice. A failed participant delete while discarding an intake no longer writes to the console (the error toast stays).
- Browser test `e2e-phase4/intake.spec.js`: registers a corporate applicant, reloads the page mid-intake, checks the wing chips, edits step 1, clears WhatsApp, saves, reloads, and checks the form and the API (WhatsApp empty, district and e-mail kept), with no console errors.
- How to test: New Intake, register a corporate applicant with WhatsApp and district, press F5 (the intake stays on step 2), go back to step 1, Edit, clear WhatsApp, save, F5, Edit: WhatsApp is empty and district is unchanged.

### P4-6 Applications list (frontend)
- Active / Deactivated tabs above the list (URL `?status=inactive`, so the sidebar entries and the back button agree). Choosing a status in the filter drawer switches the tab.
- Activating a deactivated account keeps the user on the Deactivated tab; the account leaves that list.
- Empty states per tab: "No active accounts yet" (with Register New Participant), "No deactivated accounts" (with View active accounts), and "No … accounts match your search" (with Reset All Filters). Loading skeleton and error with Retry unchanged.
- Filter chip remove buttons, the standing select and the district select have accessible names.
- Browser test `e2e-phase4/applications.spec.js`: tabs, search, district filter chip add/remove, no-match empty state and reset, deactivated row with Activate, Open to the participant record, no console errors.

## Phase 4b addendum (items 8 to 12)

The approval flow is locked by the client and was not changed: Intake, Submit (eligibility), Committee, Board, Approved (member code and bill). "Not approved" and "Pending further information" both need a reason. Every step is logged with the user, the time, the status change, the reason and the meeting number.

### P4b-8 Categories by participant type
- Step 4 lists only the categories valid for the participant: Individual: General Membership, Women Entrepreneur; Organisation: Corporate Enterprise; Association: Association, Approved Association. An organisation's only category is preselected. The standalone New Application page uses the same rule.
- The API refuses a mismatch on draft and on edit (400, for example "Corporate is not available for individual applicants. Choose Individual, Individual (Women)."). Older special categories (Life Member, Youth Business Club, Differently Abled) are not checked.
- Tests: `CategoryRuleTests` (13). Browser: an Individual is offered exactly General Membership and Women Entrepreneur.

### P4b-9 Eligibility NIC bug
- Cause, reproduced in the browser: the NIC was saved, but step 5 showed the eligibility result that came with the application when it was first loaded. Uploading or replacing the NIC refreshed only the participant, never the application, so step 5 kept saying "Missing: NIC or passport copy". Step 4 made it look right: its "Step 1 NIC" tick was hard-coded green, with or without a file.
- Fix (API): one lookup, `CoreDocuments.For`, finds the NIC/passport copy (individuals) or the BR certificate (organisations) on the participant record or among the application's documents. The eligibility rule uses it, and the application response returns its result as `coreDocument` (`attached`, `source`).
- Fix (frontend): step 4 shows `coreDocument` ("NIC attached" or "NIC missing", and where the copy is on file). Uploads in step 4, participant edits and business-profile changes refresh the application. Step 5 reloads the checks when it opens.
- Tests: `IdentityDocumentTests` (7: NIC at registration, none, uploaded after the draft, passport, NIC or passport attached to the application, submit uses the same rule). Browser: a NIC from step 1 passes in step 5; a NIC attached in step 4 counts in step 5 at once.

### P4b-10 After submit
- Step 5 shows "Submitted, awaiting Committee decision" ("Committee approved, awaiting Board decision" / "Not approved. The application is closed.") with **Open application review**, which opens the application on its review step.
- Meeting references (and the legacy membership number and approval reference) are kept exactly as typed. The shared text input title-cased them, so "MDC 04/2026" was saved as "Mdc 04/2026".
- Browser, fresh Individual: Step 1 with the NIC copy, Submit with an admin override reason, Committee approves (meeting MDC 04/2026, date), Board approves, member code `SCCI-M-YYYY-NNNN` and the first bill are shown. Also "Pending further information" (reason required, then resubmitted) and "Not approved" (reason required; no decision forms or submit afterwards; the API refuses a new submit).

### P4b-11 Audit log on the participant page
- Applications tab, **Logs (n)**: n is the number of ApprovalSteps. Three groups: **Eligibility screening** (submitted or resubmitted, admin overrides with their reason, where they happened and the rules not met), **Committee deliberations**, **Board governance** (decision, member created and the billing result, administrator activation). Each entry shows the user, time, status change, meeting number and date, and the reason.
- Before, the groups looked for step types that are no longer written, so submissions, overrides and billing never appeared and no user was shown. The row's status and eligibility columns now read the same steps (Awaiting Committee decision, Awaiting Board decision, the reason for Pending further information or Not approved, Admin override).
- Browser test: the full flow above, then the participant page shows `Logs (7)` with all three groups and every entry naming the user and time.

### P4b-12 Dashboard "Awaiting decision"
- `GET /api/dashboard/awaiting-decision` returns `{ underReview, committeeApproved, needsMoreInformation }`: active applicants per stage, with older stored statuses counted as their Release 1 stage.
- `GET /api/participants?applicationStatus=UnderReview|CommitteeApproved|NeedsMoreInformation` filters the Applications list to the same applicants (400 for other values), so each count and its list agree.
- Dashboard card (overview tab, under the KPI cards): Under review (Awaiting Committee), Awaiting Board, Pending further information. Each opens the Applications list with an "Application: ..." chip that can be removed. The counts refresh with every submit or decision. The full Dashboard stays in Phase 6.
- Tests: `AwaitingDecisionTests` (3). Browser: card counts equal the API, and "Awaiting Board" opens the filtered list containing the applicant.

### Phase 4b test results
- Backend `dotnet test Scci.slnx`: 107 passed.
- Browser `playwright.phase4.config.js`: 13 passed, 1 skipped (P4-4 "fee not configured" skips by design once that fee is billed in the throwaway database).
- If another copy of the API is running from `bin/` (it locks `Scci.MembershipApi.exe`), build and test with `--artifacts-path obj/p4b-artifacts`.

## How to run the browser tests

Throwaway database only. See the header of `playwright.phase4.config.js` (SCCI-Frontend): start the API on `scci_p4_e2e` at port 5100, Vite at 5174, then `PW_CHANNEL=msedge npx playwright test -c playwright.phase4.config.js`.

## Blockers

- **Client forms not available (item 5).** The task says New Intake fields must follow "the 3 client forms". Those forms are not in SCCI-Backend, SCCI-Frontend or the old monorepo, so fields were neither added nor removed; the current fields were made to save and reload correctly. Needed: the three forms (General Member, Corporate, Association) to compare field by field.
- **Backend has no dev branch by design.** SCCI-Backend commit `7a42ac5` removed the dev branch on purpose; `DEV_SD` was created anyway because the task requires it. Pushes to `DEV_SD` and `release/r1-phase4` were accepted in both repos (no permission blocker).

- **Phase 4b items 1 to 7 not found.** The addendum continues a Phase 4b list whose items 1 to 7 are in neither repo nor this file; only items 8 to 12 were done.

## Known limits

- The participant Documents tab still shows two success messages when a document is updated (outside the four R1 screens).
- `DecisionSections.jsx` keeps an unused `handleSaveManual` (lint warning only).
