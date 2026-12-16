# Release 1.1

## Stage 1

Both repositories, branch `DEV_SD`.

- Admin can skip the Eligibility and / or Committee stage, with a reason (setting, on by default). The member number is still given only at Board approval.
- Profile photo and NIC or passport copy (individuals) and BR certificates (every business) are required before an application can be marked Eligible.
- Eligibility checklist, "Missing details" on the person's page and on the Dashboard.
- Existing members: nominee details, optional documents, additional details, membership number history (a note only).
- Youth age-out list: filter for club affiliates, chamber members or all.
- Fee Matrix per year. An amount change or a new fee year needs an approval record.

**Database:** one new migration, `20261216134405_Release11Stage1` (24 in total), applied automatically at start-up. See `AUTO_MIGRATE_R1_1.md` in the backend repository.

**After the deploy:** add fee year 2027 in Admin Settings, Fee Matrix. Only 2026 exists after the migration.

**Merge both repositories together:** the frontend needs the new API.
