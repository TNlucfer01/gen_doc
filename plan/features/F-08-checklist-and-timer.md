# F-08 · Onboarding checklist with first-hour timer
Priority: Must | Milestone: M3 | Status: Confirmed | Decisions: D-017, D-020, D-034, D-036 | Open: none

## Summary (PM)
Each client gets a copy of the editable checklist template (first-hour steps 1–4 and first-week
follow-through, prefilled from the master doc). A timer shows time since the client said yes;
first-hour items turn red after 60 minutes, first-week items after 7 days. In-app only.

## User stories
- As a founder, I want to see at a glance what's still open for each client and what's overdue.
- As a founder, I want to change the standard checklist without code.

## Roles and permissions
Founders only.

## Flow
1. Settings → Checklist: edit groups/items, order, due offset, optional linked template.
2. New client → items copied with due_at = said_yes_at + offset.
3. Client page: timer ("42 min since yes" / "3 days since yes"), progress bar (done/total), groups
   with checkboxes; each item shows due time; overdue items red; linked items have "Open document".
4. Founder ticks/unticks; per-client add/edit/remove items.

## Business rules
1. Defaults: first_hour offset 60 min; first_week 10080 min (D-020). Editable per template item.
2. Overdue = now > due_at and not done. Timer updates every 30 s client-side.
3. Changing the template never changes existing clients' checklists.
4. Default items exactly as in the master doc (01-brief.md) — seed (D-036).

## Edge cases and failures
- said_yes_at in the past (entered later) → items may be overdue immediately; that's correct.
- Two founders tick at once → last write wins; done_by shows who.

## Notifications
None in v1; due_at stored for v2 alerts (D-034).

## Data
checklist_template_item, client_checklist_item, activity_log.

## Developer notes
`lib/time.ts` computes due/overdue (unit tested with fixed clock). Timer is a small client component.

## Acceptance criteria
- Given a client who said yes 61 minutes ago with an open first-hour item, that item is shown red and
  the dashboard counts it as overdue.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F08-01 | happy | Create client | Checklist matches template, due times correct |
| TC-F08-02 | edge | Fake clock +61 min | First-hour open items overdue |
| TC-F08-03 | happy | Tick item | done_at, done_by set; progress updates |
| TC-F08-04 | happy | Edit template | Existing clients unchanged; new clients get change |
| TC-F08-05 | edge | Untick | Returns to open/overdue state |

## UAT script (client)
Create a test client with "said yes" 2 hours ago; check first-hour items show red; tick them and see
the progress bar move.
