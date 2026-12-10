# Release 1: DEV_SD -> main (frontend (SCCI-Frontend))

Use for the single PR `DEV_SD` -> `main`. `DEV_SD` is fast-forwarded to `feature/bulk-member-sheet` (tag `r1-synced-final`) first; nobody else pushed to `DEV_SD`, so it contains everything.

## Scope
* All Release 1 work (phases 4 to 9): approval flow (Intake, Submit, Committee, Board, Approved) with SCCI-A / SCCI-M numbering, size engine, Admin-only actions, settings, geo master lists, scale, existing paper-file members.
* **Reports redesign:** one Print / Export dialog for all reports, PDF with live preview (pdf.js), Excel export. New packages: exceljs 4.4.0 (MIT), pdfjs-dist 6.5.438 (Apache-2.0), fonts OFL; lazy-loaded.
* **Security review:** `SECURITY_REVIEW_R1.md` (backend) and `SECURITY_REVIEW_R1_FRONTEND.md`: 0 Critical, 0 High; 9 Medium and 11 Low fixed; open items listed, none blocks. New section "DEV_SD and bulk member sheet" (zip-bomb and row caps fixed).
* **Bulk member sheet** (Associate / Corporate registrations): upload, replace, delete, download and preview of the details sheet (.xlsx .csv .pdf .png .jpg .jpeg, 10 MB, magic-byte check, template header check with warning, GUID file names, audit events). Backend + frontend card in the intake steps.

## What came in from DEV_SD
Nothing: `DEV_SD` equals `main` (backend fef7412, frontend 912cce3) and is already contained in the branch. No files, migrations, endpoints, packages or settings arrived. Details: `LATEST_BRANCH_SYNC_R1.md`.

## Deploy notes (backend first, then frontend)
1. **Backend:** **15 new migrations** (`main` has 2, the release 17; the last is `RegistrationDocuments`). They **apply automatically at start-up**, after the deploy script's backup; no manual step. Emergency off switch: `Database__MigrateOnStartup=false` in the server `.env`. After the deploy, check the `[Database] Applied` log line, 17 rows in `__EFMigrationsHistory` and `/health` (backend `RELEASE_R1_DEPLOY_CHECKLIST.md`, section 2).
2. **Persistent uploads volume:** `Storage__UploadsPath=/data/uploads` (set in the image); compose binds `/opt/scci/uploads/prod`; create it owned by UID 1654, mode 700; add it to the 3-2-1 backup; do a restore test (section 13 of `RELEASE_R1_DEPLOY_CHECKLIST.md`).
3. Set `Jwt__ExpireMinutes=480`. First admin only from `SCCI_ADMIN_USER` / `SCCI_ADMIN_PASSWORD`.
4. **Everybody is signed out once at release** (tokens carry a password stamp).
5. **Frontend** after the backend: build with `VITE_API_BASE_URL` set to the API URL.
6. Nothing seeds data in Production (`PRODUCTION_DATA_HYGIENE_R1.md`).
