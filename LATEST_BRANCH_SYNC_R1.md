# Latest branch and DEV_SD sync (R1)

> **Superseded on 2026-12-10 for migrations:** a production deploy now applies them automatically at start-up; no manual step. See `AUTO_MIGRATE_R1.md` (backend repository).

**Latest branch: `feature/bulk-member-sheet` in both repos** (backend and frontend). It already contains `release/r1-final`, the tags `r1-final-verified`, `r1-reports-redesigned`, `r1-security-reviewed`, every other branch's commits, and `origin/DEV_SD`. No new branch was created and no merge was needed.

## Branch table (both repos, checked after `git fetch --all --prune`)
| Branch | Relation to the latest branch |
|---|---|
| `feature/bulk-member-sheet` (local = origin) | the latest; ahead of DEV_SD / main by 70 (backend), 120 (frontend) commits, 0 behind |
| `release/r1-final` | fully contained (the bulk sheet is 2 commits on top of it) |
| `release/r1-phase4,5,6,6b,7,8,geo,scale`, local and origin | fully contained, 0 unique commits |
| `DEV_SD`, `main` | identical to each other (backend `fef7412`, frontend `912cce3`); fully contained |
| backend `origin/feature/devops-pipeline` | fully contained (an older DEV_SD ancestor), 0 unique commits |
| backend `origin/dependabot/*` (12 branches) | not part of this work, on `main` history only; **not included**, the owner decides on dependency bumps separately |

No branch has unique commits that matter. The only exclusions are the Dependabot branches above.

## What was merged
Nothing. DEV_SD has no commits that the branch lacks, so no files, migrations, endpoints, packages, settings or compose/docs came in from DEV_SD. No conflicts, so no resolutions. Locked rules (approval flow, SCCI-A / SCCI-M numbering, size engine, Admin only), the security fixes, the reports redesign and the bulk sheet are untouched.

Frontend working-folder files not committed (owner's own, untracked): `public/brand/scci-*.jpg.jpg`, `report-lab.html`, `src/reports/dev/`.

## Security re-review of the new surface (bulk member sheet)
Full table in `SECURITY_REVIEW_R1.md`, section "DEV_SD and bulk member sheet".
* **Fixed (SYNC-1):** zip-bomb protection for `.xlsx` (200 entries, 100 MB uncompressed), 20,000 rows / 100 columns cap for `.xlsx` and `.csv`. 3 new tests.
* **OPEN (Low):** S1 role is Records (Admin + MembershipOfficer change), not Admin only; S2 downloaded CSV/Excel is the user's file unchanged (formula in Excel); S3 no malware scan; S4 no app-level encryption of the uploads folder.
* `dotnet list package --vulnerable`: none. `npm audit --omit=dev`: 9 (0 critical, 3 high, 6 moderate), same as `r1-security-reviewed`; no package was added. Dev-only: vite (high), same as before.

## Migrations
`main` has 2, the branch has **17** (last: `20261209082836_RegistrationDocuments`), so production gets **15 new**. All documents now say the same (checklist, data hygiene, security review, PR description, DEPLOYMENT.md, docs/SERVER-SETUP.md). Chain is linear; verified by `ProductionDataHygieneTests` on a throwaway DB: empty DB, DB at migration 16, DB in the state of `main`, and the `Database__MigrateOnStartup=true` path. Nothing seeds data in Production.

## Tests
| Run | Result |
|---|---|
| `dotnet build Scci.slnx` | succeeded |
| `dotnet test` (full) | **407 passed, 0 failed** |
| `npm ci` + `npm run build` (fresh clone) | succeeded |
| Playwright: `member-sheet.spec.js` + `reports-r1.spec.js` | **17 passed** |
| Final full Playwright (fresh throwaway DB `scci_sync_e2e_full`, `E2E_SEED=full`, `PW_CHANNEL=msedge`) | **not finished at hand-off (4:38 p.m. stop)**: the full run was still going; the 17 targeted specs and the 407 backend tests passed. Re-run `npm run test:e2e` with `E2E_SEED=full` before go-live and note the result here |

## Proofs
* `git merge-base --is-ancestor origin/DEV_SD feature/bulk-member-sheet`: **yes** in both repos, so DEV_SD can be fast-forwarded.
* Dry-run merge of the branch into `origin/main` on a scratch worktree (aborted): **0 conflicts** in both repos, so the later PR `DEV_SD` -> `main` is clean.

## GO / NO-GO
**GO** for fast-forwarding DEV_SD, then one PR `DEV_SD` -> `main`. Go-live conditions are unchanged: the B1-B3 items in `RELEASE_R1_DEPLOY_CHECKLIST.md` (migration route, test-data route, CeybaseIT answers), the uploads volume (section 13) and `Jwt__ExpireMinutes=480`.
