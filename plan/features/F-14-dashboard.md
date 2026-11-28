# F-14 · Dashboard (all clients and their progress)
Priority: Must | Milestone: M3 | Status: Confirmed | Decisions: D-033, D-020 | Open: none

## Summary (PM)
The home page. Lists clients with status, time since yes, checklist progress, overdue count, and
"agreement accepted" / "deposit paid" badges. Answers the pre-mortem worry "can't see each client's
progress at a glance" (02-interview-log.md, round 10).

## User stories
- As a founder, I want to open the app and immediately see which client needs attention.

## Roles and permissions
Founders only.

## Flow
1. Filter tabs: Onboarding (default) · Active · Archived · All, plus search (F-15).
2. Each row: client name, project, said-yes time ("2 h ago"), progress bar (x/y), overdue count in
   red, badges (Agreement accepted, Deposit paid), next open step.
3. Sorted: clients with overdue items first, then most recent said-yes.
4. Empty state: "No clients yet" with a "Create your first client" button.

## Business rules
1. Badges come from checklist items carrying a `marker` (`agreement_signed`, `deposit_paid`) set on
   the checklist template; agreement badge also set by an acceptance (F-02).
2. Overdue as defined in F-08.

## Edge cases and failures
- More than 25 clients → paginate 25 per page.

## Notifications
None (v2, D-034).

## Data
client, client_checklist_item (+ `marker text null`, also on checklist_template_item), agreement_acceptance.

## Developer notes
One aggregated DAL query (counts per client). Add the `marker` column in the M3 migration and update
dev/data-model.md in the same task.

## Acceptance criteria
- Given 3 clients where one has overdue items, that client is listed first with a red overdue count.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F14-01 | happy | 3 clients, one overdue | Overdue first, counts correct |
| TC-F14-02 | edge | No clients | Empty state |
| TC-F14-03 | happy | Archived filter | Only archived clients |
| TC-F14-04 | happy | Accept agreement in portal | Badge appears |

## UAT script (client)
With two test clients, tick some items for one; check the dashboard shows the right progress and badges.
