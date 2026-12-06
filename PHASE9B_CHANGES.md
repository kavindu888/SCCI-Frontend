# Phase 9b: Sri Lanka districts, DS divisions and GN divisions (dependent dropdowns)

Branch `release/r1-geo` (from `release/r1-scale`, the latest R1 branch) in SCCI-Backend and SCCI-Frontend. Tag `p9b-done`.
The same file is kept in both repos.

**A database migration was added (`GeoMasterLists`, 3 new tables). The dev API must be restarted** (it applies the migration and loads the
lists at start; nothing is changed in existing rows or member data). `dotnet run -- migrate` does the same by hand.

## P9b-0 Audit (what was there before)

| Area | Before |
|------|--------|
| Master data | None in the database. Districts, DS and GN lists were a hard-coded file in the browser (`src/lib/geographyData.js`): only Ratnapura (15 DS) and Kegalle (11 DS), with GN lists. |
| Storage | Plain text columns: `Participants.district`, `Participants.dsDivision`, `Participants.gnDivision`, `BusinessProfiles.dsDivision`, `BusinessProfiles.gnDivision`. A business has no district of its own. |
| Validation | Backend: an Individual's district had to be Ratnapura or Kegalle (`ClientFormFields.DistrictError`); DS / GN were not checked at all. Browser: free text allowed for GN in some forms. |
| Used by | New Intake (General: `IndividualParticipantForm`; Corporate / Association: `OrganisationParticipantForm`; step 1 review `StepParticipantReview`; step 2 business `BusinessProfileForm` / `BusinessProfileList` edit), Existing-member entry (the same forms in "Existing member" mode), Edit Profile (`EditParticipantDialog`), Upgrade club affiliate (`UpgradeAffiliateModal`), Applications filters (`UnifiedFilterDrawer`, query `district / dsDivision / gnDivision` in `ParticipantsController.List`), Dashboard / reports / PDF / search show the stored text only (unchanged), Excel import (`ParticipantsController` bulk import maps DS to a district by name, unchanged). |
| "Add a GN" feature | `CustomizableSelectField`: a dialog that saved extra GN names only in the browser's `localStorage` (not shared, not audited). Replaced by the saved, audited master list. |

## P9b-1 Data

- New tables `GeoDistricts` (25), `GeoDsDivisions` (330), `GeoGnDivisions` (the existing Ratnapura and Kegalle lists), created by migration `20261206163216_GeoMasterLists`.
- Loaded by `GeoService.SeedAsync` (`Services/GeoSeedData.cs`) at API start, under the existing seeding lock. It is **insert-only and idempotent**: a district that already exists is not touched at all, so an Admin's renames or additions are never undone or duplicated by a restart. It never touches member data.
- The Ratnapura and Kegalle DS and GN lists are exactly the old lists (a GN name that was listed twice in the old file is stored once). Source column: `existing`.
- **DS divisions of the other 23 districts were written from my own knowledge of the official divisional secretariat list. They are marked `needs-verification` in the `source` column (and in `GeoSeedData.cs`) and shown as "Needs verification" in Admin Settings. The chamber should verify them:**

| District | Province | DS divisions | Source |
|----------|----------|--------------|--------|
| Ratnapura | Sabaragamuwa | 15 | existing list (unchanged) |
| Kegalle | Sabaragamuwa | 11 | existing list (unchanged) |
| Colombo | Western | 13 | own knowledge: needs verification |
| Gampaha | Western | 13 | own knowledge: needs verification |
| Kalutara | Western | 14 | own knowledge: needs verification |
| Kandy | Central | 20 | own knowledge: needs verification |
| Matale | Central | 11 | own knowledge: needs verification |
| Nuwara Eliya | Central | 5 | own knowledge: needs verification |
| Galle | Southern | 19 | own knowledge: needs verification |
| Matara | Southern | 17 | own knowledge: needs verification |
| Hambantota | Southern | 12 | own knowledge: needs verification |
| Jaffna | Northern | 15 | own knowledge: needs verification |
| Kilinochchi | Northern | 4 | own knowledge: needs verification |
| Mannar | Northern | 5 | own knowledge: needs verification |
| Vavuniya | Northern | 4 | own knowledge: needs verification |
| Mullaitivu | Northern | 6 | own knowledge: needs verification |
| Batticaloa | Eastern | 14 | own knowledge: needs verification |
| Ampara | Eastern | 20 | own knowledge: needs verification |
| Trincomalee | Eastern | 11 | own knowledge: needs verification |
| Kurunegala | North Western | 30 | own knowledge: needs verification |
| Puttalam | North Western | 16 | own knowledge: needs verification |
| Anuradhapura | North Central | 22 | own knowledge: needs verification |
| Polonnaruwa | North Central | 7 | own knowledge: needs verification |
| Badulla | Uva | 15 | own knowledge: needs verification |
| Monaragala | Uva | 11 | own knowledge: needs verification |

Total 330 DS divisions. Note: the old Ratnapura list has 15 DS divisions; the official list has 17 (Elapatha and Kiriella are not in the old list). It was kept unchanged as asked; an Admin can add them in Admin Settings > Master lists.
- GN divisions are **not** invented for the other districts; they are added on the spot by an Admin.
- Validation (`GeoService.ValidateAsync`), on New Intake (General, Corporate / Association), Edit Profile, the step 1 review, Upgrade club affiliate and business profile add / edit: a district must be one of the 25; a DS must belong to the chosen district; a GN must belong to the chosen DS; each with a plain-words message. Empty values are not checked. A value the record already has is accepted unchanged, so an older record that holds a name which is not in the lists can still be edited. A legacy district "Other" is still accepted for organisations. A business has no district: its DS must exist in the lists and its GN must belong to that DS.
- Existing saved members keep their district / DS / GN exactly as they are.

## P9b-2 Dropdowns

- `GET /api/geo` (any signed-in user): the whole tree in one small call (cached in the browser for the session, refreshed after an add or rename).
- One shared component: `GeoSelect` (searchable list, arrow keys / Enter / Esc, shared glass input style, light and dark, no native window dialogs) and `GeoFields` / `GeoFormFields` / `BusinessGeoFields`.
  District: all 25, default Ratnapura on a new form. DS: only the selected district's, disabled with a hint until a district is chosen, resets when the district changes. GN: only the selected DS's, resets when the DS changes.
- Used in: General member form, Corporate / Association form, Existing-member mode (same forms), step 1 review, Edit Profile, Upgrade club affiliate, business profile form and business edit. In a business form a district box ("to find the DS division") narrows the DS list; it is not stored (a business has no district column). Applications filters use the same 25 districts and the master DS / GN lists (they stay native selects with "All").
- Removed: `geographyData.js`, `CustomizableSelectField` (browser-only GN lists), the Ratnapura / Kegalle-only restriction for individuals.

## P9b-3 Add a missing division on the spot

- At the bottom of the DS and GN lists: "Can't find it? Add new" (Admin only; other users see "Ask an administrator to add it"). The name is added under the selected parent, selected at once and saved for everyone.
- `POST /api/geo/ds-divisions`, `POST /api/geo/gn-divisions`: Admin only; name required and trimmed (inner spaces collapsed); a duplicate under the same parent (case-insensitive) answers 409 with a friendly message ("'X' already exists under Y"). The same name under another parent is allowed.
- Audit: every add, rename and delete writes a row to the (append-only) settings change log, section "Geography", in plain words with who and when, for example "Test Admin (admin) added the GN division 'Hidellana North' under Ratnapura DS division (Ratnapura district)." They are in the settings change log table (section "Geography"); the Admin Settings history view was not extended for this section.
- Admin Settings > Policies & DB Maintenance > **Master lists** (new pill): Districts (view only), DS divisions and GN divisions (add, rename, delete) with a district filter and a DS filter; each item shows its source (original list / needs verification / added by an admin).
  Rename: `PUT /api/geo/ds-divisions/{id}`, `PUT /api/geo/gn-divisions/{id}` also updates the name stored on member records that use it (participant and business text columns), in one save, and reports how many. Delete: `DELETE`, refused with 409 when a member record uses the item (or a DS still has GN divisions).

## Tests

- Backend (`GeoTests`, 7 new): 25 districts seeded, Ratnapura / Kegalle unchanged, other districts marked and without GN lists; seeding twice changes nothing and does not undo a rename; wrong DS for a district rejected; wrong GN for a DS rejected; Edit Profile checked and a legacy value kept; add-new rules (Admin only, empty, duplicate, same name under another parent) and audit rows; rename updates member records and an item in use cannot be deleted. One older test (`ClientFormTests`) changed on purpose: an individual from Colombo used to be refused, now it is accepted and an unknown district is refused.
- Browser (`phase9b-geo.spec.js`, 4 new): default Ratnapura, 25 searchable districts, another district's DS list, reset on district / DS change, add a GN on the spot (and the duplicate message), save, reopen and Edit Profile (add a DS in Galle); Existing-member entry (Kandy, add a DS); keyboard use in light and dark; Admin Settings Master lists (view 25, add, duplicate, rename, add a GN).

### Results

- `dotnet build Scci.slnx`: passes. `dotnet test`: **270 passed** (263 earlier + 7 new geo tests), 0 failed.
- `npm run build` (lint + vite): passes.
- Playwright on fresh throwaway databases (`scci_p9b_e2e`, `scci_p9b_e2e3`): **81 tests, 80 passed, 1 skipped** (the P4-4 "no fee" test skips when the fee year is already billed: a data condition, as before). 77 earlier + 4 new. Seven older tests needed their expectations updated for this change (they asserted the old UI): the District control is now a searchable combobox (`intake`), an individual's district list is all 25 and "Other" is no longer offered (`phase4c-forms`, 2 tests), and the Policies tab has 6 pills instead of 5 (`phase7b-ui`). Three `phase8-verify` tests need `E2E_SEED=full`, as before. Nothing was skipped or deleted.


## Limits and notes

- DS divisions outside Ratnapura and Kegalle need verification by the chamber (see the table). GN lists for those districts start empty by design.
- The membership eligibility rule BR-016 ("one year in Sabaragamuwa", an eligibility check an Admin can override) is a separate business rule and was not changed; an applicant from another district will show that check as not met.
- Filters for DS / GN in the Applications list match on the business profile's DS / GN text (as before).
- Custom GN names that were saved only in a browser's `localStorage` by the old feature are not migrated (they were never shared). Add them again with "Add new".
- Escape inside a dropdown closes the dropdown first, even in a dialog.
