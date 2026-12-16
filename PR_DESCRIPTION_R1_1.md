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

## Stage 2: Services module

- New "Services" page: service records for members and non-members, filters, "Who took this service", Excel and PDF export, and a list of non-member recipients.
- A non-member recipient is shown as "Now a member" when a member account with the same NIC exists.
- Admin Settings > Services: categories and services can be added, renamed and hidden, with a change history. Used ones can only be hidden.
- Member details get three tabs: Services, Contributions, Other income. They are records only and do not affect the fee ledger, Outstanding, dues, renewals or status.
- A paid service record creates one linked Other income entry.

**Database:** one new migration, `20261216173543_Release11Stage2Services` (25 in total), applied automatically at start-up. It creates 7 new tables, seeds 6 categories with 14 services, and changes no existing data.
