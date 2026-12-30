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

## Stage 3: Ratings, Chamber roles, Missing details, Sri Lanka date

- **Member rating (admin and staff only, never visible to members):** Green / Yellow / Orange / Red, Unrated by default. A rating log (date, user, old and new colour, note, optional reason; add, edit, remove, all with history), optional "Future leader" Yes/No with a note, a "Rating" tab on the account, and a "Ratings" page with filters (colour, status, type, future leader, search), 10/20/50 per page and Excel / PDF export. Room is kept for a future automatic score.
- **Blacklist warnings (warn, never block):** a NIC or passport that matches a Red (red box) or Orange (amber box) member shows "This NIC/passport matches a member rated Red (name, number). Please review." with a link, on every registration path (new, existing-member entry, club affiliate, representative, bulk import, application). The warning is recorded in the registration / application timeline. Deactivated members still match. Red and Orange also show on the account and in the people list.
- **Chamber roles & positions:** per person a history of Position, Committee / body, From, To (roles can overlap) with optional approval details (AGM, Board of Directors, Executive Committee, Election, Other; approver; date; reference). A "Chamber roles" tab, a "Chamber Roles" page (position, committee, Current / Past, "held on" date, search, 10/20/50, Excel / PDF incl. approval fields) and Admin Settings lists for Positions and Committees (add, rename, deactivate, order; free text still allowed). The existing-member entry has an optional "Chamber roles" section; a new registration has none. Old role tags are migrated into role records (dates "not recorded").
- **Record-only entries:** Chamber roles, rating log entries, Contributions and manual Other income need no mandatory field except one meaningful value; dates are optional; reasons on edit / remove are optional (the history is still kept); an incomplete record shows a grey "Incomplete" chip. Still mandatory: the Fee Matrix approval record, the reason for skipping an approval stage, and the mandatory documents before "Eligible".
- **Missing details improved:** stage (Draft / Waiting for Eligibility / Committee / Board / Member), a chip per missing item that opens where it is entered, "Blocked: missing documents", counts per item, a "View all" page with filters (item, stage, type, date added, search), 10/20/50 and Excel / PDF. One backend source shared with the eligibility checklist.
- **Old feature-flagged "Chamber Services" module removed** (controller, model, routes, menu, flag, tests). Its two database tables are left in place and can be dropped later. The new Services stays.
- **Deleted accounts:** service records, contributions, other income, Chamber roles and rating entries are kept and show "Deleted account" with the name and number saved at the time.
- **Sri Lanka date everywhere (Asia/Colombo):** one shared helper in the API (`SriLankaTime`) and one in the web app (`src/lib/dates.js`); no code uses the server or browser date any more (a source-scan test enforces it). Tested with a fake clock at 00:30 and 23:30 Sri Lanka time.
- **Ceybase IT logo:** not done. No logo file was supplied (searched the master folder and both repositories).

**Database:** one new migration, `20261217034326_Release11Stage3` (26 in total), applied automatically at start-up. See `AUTO_MIGRATE_R1_1.md`.

### Deploy notes for the whole of Release 1.1

1. Merge both repositories together.
2. Admin Settings, Fee Matrix: **add fee year 2027** (with its approval record). Only 2026 exists after the migration.
3. Admin Settings, Youth Club: set the age limit to **18 to 40**.
4. The old Chamber Services tables (`ChamberServiceRecords`, `ServiceParticipants`) are no longer used and can be dropped later.
5. Keep `Database__MigrateOnStartup` at its default (`true`).

## Ceybase logo (Release 1.1 final touch, frontend only)
- New reusable `PoweredByCeybase` component (variants: topbar, login, mobile-login). Hides itself if the image fails to load; logo loads eagerly with width/height attributes (no layout shift); not clickable.
- App top bar: "POWERED BY" + logo + divider at the left on every authenticated page, light and dark; label and divider hidden under 768px (logo 28px).
- Login page: bottom-left row aligned with the headline (centered under the card below 1024px). The old "Powered by Ceybase IT (Pvt) Ltd" line in the sign-in card is removed; the sign-in animation is unchanged and the row fades out with the card.
- PDF exports: logo (~24px) in the footer beside "Powered by Ceybase IT (Pvt) Ltd". Excel exports: text line only.
- Asset: transparent PNG/WebP made from the supplied image (`src/assets/brand/`). No backend change.
