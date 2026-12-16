# Phase 4c changes (release/r1-phase4)

Same file in SCCI-Backend and SCCI-Frontend. Scope: Dashboard, New Intake, Applications (Active / Deactivated and the
participant detail page), Admin Settings. The approval flow (Intake → Submit / eligibility → Committee → Board →
Approved) is unchanged.

## Progress / Remaining

| Item | State | Commits |
| --- | --- | --- |
| P4c-1 Documents (types, 10 MB, BR per business, bank statements 1–3, Documents tab) | Done, tested | BE 3c841ec, FE 90ea433 |
| P4c-2 Form by participant type | Done, tested | BE e0b8a6d, FE 62d1752 (shared with P4c-3: same files and migration) |
| P4c-3 Client form fields | Done, tested | BE e0b8a6d, FE 62d1752 |
| P4c-4 Applications list GET has no side effects | Done, tested | BE 58b46cb, FE a90e004 |
| P4c-5 Documents tab toast shown once | Done, tested | FE f2f7ae5 |
| P4c-6 Detail page consistency | Done, tested | BE 84f1d0a, FE 002514d |
| P4c-7 Tests + this file | Done | BE 16d6d6d, FE d3f40e2 |

## Changes

### P4c-1 Documents
- Accepted files: PDF, PNG, JPG/JPEG up to 10 MB (photo: PNG/JPG). The API checks the real file content
  (`Services/DocumentFiles.cs`), the browser checks before upload (`src/lib/documentFiles.js`). Other types get a clear
  message, e.g. "The BR certificate must be a PDF, PNG or JPG file (up to 10 MB)…".
- File name, type and size are stored and shown for NIC, passport, photo and BR (new columns, migration
  `20261204151323_DocumentFileNames`).
- BR certificate is required for every business profile unless it is marked "Proposed / future business venture"
  (shown as "BR pending (future venture)", not blocking). Individual without a business: NIC / passport only.
  Corporate / Association: always a BR (one slot per business; an organisation with no business gets one slot).
- Bank statements: 1 to 3 per application, the 4th is refused ("Up to 3 bank statements can be attached…"); shown as
  "Bank statements n of 3" in Intake step 4 and the Documents tab. Replace: `PUT /membership-applications/{id}/documents/{documentId}`.
- Documents tab: summary counts (total / core / supplementary), slot cards (BR per business, identity, photo, bank
  statements) with preview / download / replace / remove, and a supplementary documents table.

### P4c-4 GET without side effects
- `GET /membership-applications` no longer finalizes old "BoardApproved" applications, and `GET /participants/{id}` no
  longer writes DS / GN division back.
- Old "BoardApproved" rows are finalized only by an administrator: Admin Settings → Policy → "Legacy board-approved
  applications" (`GET /membership-applications/legacy-board-approved`, `POST …/legacy-board-approved/finalize`).

### P4c-5 One toast
- Documents tab and wing fee actions show a single success toast (the mutation hook's own toast is used, the
  duplicate one is gone).

### P4c-6 Detail page consistency
- Header and Membership tab show the same account state from one function (`resolveAccountState`): Deactivated,
  Active member, "Active member · renewal overdue" (one state, not two badges), club affiliate, application in review,
  not a member.
- Women's Wing is for female members only: refused by the API (`Services/WingRules.cs`, also for club affiliates) and
  blocked in the Wings form with the message "The Women's Wing is for female members only…". Organisations are not
  checked (they have no gender).
- Youth Club alumni: exit date cannot be before the enrolled date (API 400 and form message; the date picker's minimum
  is the enrolled date).
- Documents tab label count equals the vault total.

### P4c-2 Form by participant type
- New Intake step 1, Individual: only the person's own details (no organisation parts).
- Corporate and Association: organisation details, a directors / owners table (name, NIC, position, ownership %; total
  shown, more than 100 % refused) and ONE main contact (name, designation, NIC, mobile, email, preferred
  communication). The main contact is required in the form; the API keeps it to one per organisation (a second
  "MainContact" representative is refused). Contacts and directors are stored as representatives.
- Corporate only: corporate membership form (Corporate / Institutional / Associate Corporate), major markets
  (Local / Regional / Export) and export countries (shown once Export is ticked).

### P4c-3 Client form fields
- Migration `20261204153651_ClientFormFields` (additive): Participants telephone, website, socialMedia,
  profileDetails (jsonb); IndividualProfiles nameWithInitials; OrganisationProfiles organisationType, corporateForm;
  BusinessProfiles registrationType, mainProducts, employees permanent / temporary × male / female, annualTurnover
  (exact); Representatives preferredCommunication.
- Individual: name with initials, age from the date of birth (shown, not stored), telephone, website, social media,
  districts Ratnapura / Kegalle only (API check on register and edit), entrepreneur categories, business challenges,
  services required, committee interests (multi-select), communication language and method.
- Organisation: organisation type (incl. Government Institution, SOE, Cooperative, Trade Association, NGO), district
  "Other", telephone, website, social media, expected benefits.
- Business: registration type (Sole / Partnership / Pvt / PLC / Cooperative / Other), main products, 15 sectors (incl.
  Mining & Gemmology), employees permanent / temporary × male / female with the computed total, exact turnover (the
  millions value and the size scale follow from it).
- Entrepreneur categories: Micro / Small / Medium / Large / Extra Large Enterprise, Corporate, Life, Young
  Entrepreneur, Women Entrepreneur.
- Wings: Youth Club age category (< 25 / 25-30 / 31-40, filled from the date of birth), business type
  (Startup / Existing / Family / Innovation), status (incl. "Seeking Business Opportunity"), education level;
  Differently-abled: disability type and support level, both with "Prefer not to say". Stored in the wing data.
- The 5 intake steps and the wing chips are unchanged. The detail page Profile tab shows the new answers.

## Tests
- Backend (`dotnet test`, 133 passing): ClientFormTests (the three types, district, categories, employees and
  turnover, ONE main contact, ownership over 100 %), DocumentRuleTests (BR 4 cases, PDF/PNG upload, other types refused, 3 bank statements + 4th
  blocked, replace), ReadOnlyGetTests (list GET without side effects), WingRuleTests (Women's Wing, exit date).
- Browser (`playwright.phase4.config.js`, 21 passing, 1 skipped by design): phase4c-documents.spec.js,
  phase4c-detail.spec.js, phase4c-forms.spec.js (Individual, Corporate and Association end to end, wing fields).

## Known limits
- `GET /admin-settings` and `GET /admin-settings/fees` still create default rows when the table is empty (a GET with a
  side effect, outside item 4).
- An application-level BusinessRegistration document counts only for an organisation that has no business profile.
- Bank statements belong to the latest application.
- "Active member · renewal overdue" is checked in code but not in a browser test (no API to back-date a membership).
- Changing a person's gender after a Women's Wing enrolment does not remove the enrolment.
- The new categories are entrepreneur categories (a profile multi-select). The membership categories and their fees
  are unchanged, because they drive the locked approval and billing flow.
- The API does not require a main contact (older records and the bulk import have none); the form does.
- The district rule for individuals is not applied to the Excel bulk import.
- The Edit dialog on the detail page does not yet edit the new fields (the API accepts them on edit).
- Bank name / branch / account name use the existing bank account of a business profile (unchanged).
- The API title-cases some free text (existing behaviour), e.g. "Blue sapphires" is stored as "Blue Sapphires".
