# Consolidation: release/r1-final (frontend)

Single branch: release/r1-final

## Branches merged
- Base: release/r1-phase8 (Phases 6, 6b, 7a-7d, 8a, 8b; the 7e login work is already in its history, e.g. commit 1a5140e).
- Merged (no-ff merge commits): release/r1-scale (9a Enterprise Scale), then release/r1-geo (9b districts/DS/GN + DEV SETUP; it contains r1-scale).
- release/r1-login does not exist (locally or on origin); nothing to merge. There is no p7e-done tag either: the login commits are ancestors of p8-done. Older branches are left in place.

## Conflicts
None. The branches form one linear chain, so r1-final has exactly the same files as release/r1-geo. No migration conflicts: one chain, last migration 20261206163216_GeoMasterLists.

## Tag ancestry (git merge-base --is-ancestor <tag> release/r1-final)
p7c-done, p8-done, p9a-done, p9b-done, p7d-done: all ancestors (yes). p7e-done: tag does not exist.

## Checks
- npm ci not needed (package-lock.json unchanged). npm run build (oxlint + vite build): OK. No unit-test script exists in this repo.
- Playwright (msedge, E2E_SEED=full, new DB scci_final_e2e_1): 80 passed, 1 skipped (the data-condition skip noted in earlier phases), 0 failed.
- Untracked public/brand/*.jpg.jpg files in the working folder are stray old images, unreferenced; left untracked.
Fresh throwaway DB (scci_final_e2e_1): migrate --create-database applied the whole chain cleanly. A copy of the dev schema could not be read from here (psql auth fails); the chain is unchanged from r1-geo, whose GeoMasterLists migration the dev API already applied, so the dev API needs NO restart for this merge.
