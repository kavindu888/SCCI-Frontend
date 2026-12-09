# Bulk member sheet (feature/bulk-member-sheet, from release/r1-final)

"Member / Organisation Details Sheet": the filled official template (Associate roster or Corporate intake sheet) kept with an
Association or Corporate registration. Admin side only. Not shown for individuals.

## Where it is
Step 4 of New Intake (the step where the other document uploads already are), for both modes:
- New application, Association / Corporate: Step 4 "Application", card under Documents.
- Existing member, Association / Corporate: Step 4 (stepper name "Application"; page title "Membership from the paper file"), card above the buttons.
- Step 5 "Submit" (and the existing-member Step 5 save screen) shows the file name with a Preview link.
The five step names and the progress bar are unchanged.

## What it does
- "Download blank template (Associate|Corporate)": the same files as the Dashboard (Official Blank Templates).
- Accepts .xlsx .xls .csv .pdf .png .jpg .jpeg, max 10 MB; extension + MIME type checked in the browser (`src/lib/memberSheet.js`) and on the API.
- Excel/CSV: first sheet, header row compared with the template of that type; mismatch saves the file and shows "Please use the official SCCI template". Row count shown. (.xls is stored but cannot be read: no row count, no header check.)
- Saved view: Preview (table for Excel/CSV, inline for PDF/image), Download (original name), Replace (old file deleted), Delete (confirm).

## Files
`src/components/intake/MemberSheetCard.jsx` (card, preview, Step 5 review row), `src/api/registrationDocuments.api.js`,
`src/hooks/useMemberSheet.js`, `src/lib/memberSheet.js`; wired in `StepApplication.jsx`, `StepExistingMember.jsx`, `StepSubmit.jsx`.
Browser test: `e2e-phase4/member-sheet.spec.js`.
