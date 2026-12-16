# Application approval flow (Release 1)

Updated 2026-12-13. The same file is in both repositories.

## The sequence

Intake -> Submit -> **Eligibility** -> **Committee** -> **Board** -> Approved by the Board (member created,
`SCCI-M-YYYY-NNNN`). The application number is `SCCI-A-YYYY-NNNN`. Numbers are never reused.

Only an Administrator records decisions. Every step is logged: who, when, status before and after, reason, meeting
number and date, and any override reason.

## Decisions at each stage

| Stage | Positive | Pending further information | Negative |
|---|---|---|---|
| Eligibility | Eligible | reason required | Not eligible: reason required, closes the application |
| Committee | Approve | reason required | Not approved: reason required, closes |
| Board | Approve (creates the member) | reason required | Not approved: reason required, closes |

The result of the eligibility rules is **advice**. It does not block Submit. Recording Eligible (or approving at the
Committee or the Board) while a blocking rule is not met needs an override reason, which is logged. The one-year
residence rule (BR-016) is a warning only. The only mandatory document is the Business Registration certificate.

## States

| Status in code | Shown as | Stage waiting | Allowed now | Resubmit goes to |
|---|---|---|---|---|
| `Draft` | Draft | none | Submit | n/a (Submit goes to Eligibility) |
| `EligibilityReview` | Eligibility screening | Eligibility | Eligible / Pending / Not eligible | n/a |
| `UnderReview` | Under review | Committee | Approve / Pending / Not approved | n/a |
| `CommitteeApproved` | Committee approved | Board | Approve / Pending / Not approved | n/a |
| `NeedsMoreInformation` | Pending further information (asked by X) | X, the stage that asked | all three decisions of X, or Resubmit | the waiting status of X |
| `Approved` | Approved by the Board | none | nothing | refused (409) |
| `Rejected` | Not approved | none | nothing | refused (409) |

`X` is stored in `MembershipApplications.pendingStage` while the application is pending.

## What is remembered

* An approval, once recorded, is final for that stage. It is never asked again and nothing clears it: not a
  "Pending further information" from a later stage, not a resubmission, not a new run of the eligibility rules.
* The screens show it as a completed step: "Approved on DD/MM/YYYY by ... (meeting ...)" with a link to the log.
* Decision history is only added to. Nothing is deleted or rewritten.

## What Resubmit does

Resubmit records that the applicant has supplied the information and returns the application to the stage that asked
for it (Eligibility, Committee or Board). Earlier approvals stay. The log reads
"Resubmitted for review, returned to Eligibility / Committee / Board".

## Decisions are never locked before the end

Until the Board gives final approval (or a stage records Not approved), the current stage can record any of its three
decisions at any time, including while the application is pending. Resubmit is optional. Each decision needs its own
meeting details and reason, and is logged with the old and new status.

## Refusals

| Request | Answer |
|---|---|
| Decision for a stage that already approved | 409, for example "The Committee already approved this application on DD/MM/YYYY. The Board decides next." |
| Any action on a closed application | 409 |
| Submit when already submitted; the same Pending decision sent twice | 409 |
| Decision before its stage | 400, "Waiting for eligibility. ..." or "The Board decides only after the Committee has approved (BR-027)." |

A double click or two administrators at once cannot record a step twice: the application row is locked until the
request finishes.

## Dashboard

| Card | Counts |
|---|---|
| Draft | not submitted yet |
| Pending eligibility | submitted, waiting for the Eligibility decision |
| Awaiting Committee | Eligibility approved |
| Awaiting Board | Committee approved |
| Pending further information | with "Asked by Eligibility / Committee / Board" |

## Existing data (migration `20261213160458_ApprovalPendingStage`)

Applied automatically at start-up. It adds `pendingStage` and, without deleting or changing any history:

* records an Eligibility approval "System migration (screened eligible before this change)" for applications that
  already have a Committee or Board decision, are further along, are pending, or are Under review and meet the
  blocking rules;
* leaves Under review applications that fail a rule and have no decision waiting at Eligibility;
* moves applications that are Under review although the Committee had approved them (the old resubmit fault) to
  Committee approved;
* infers the asking stage of pending applications from their decisions, else Committee, and logs that it was assumed.

Running it again changes nothing.
