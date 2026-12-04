# Phase 5 changes (release/r1-phase5)

Branch `release/r1-phase5`, created from `release/r1-phase4`. One commit per item (`P5-<n>`). The same file is kept in
SCCI-Backend and SCCI-Frontend.

## Progress / Remaining

| Item | State |
|------|-------|
| P5-0 Housekeeping and document rules | Done (backend + browser tests pass) |
| P5-1 Settings engine | Remaining |
| P5-2 FeeService | Remaining |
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
