# F-12 · Timeline template and client timeline
Priority: Must | Milestone: M3 | Status: Confirmed | Decisions: D-029 | Open: none

## Summary (PM)
A timeline template with day offsets (e.g. Kickoff day 0, Design day 7, Launch day 30). Each client
gets real dates calculated from their start date, editable per client, shown in the portal and
inserted into the welcome document.

## User stories
- As a founder, I want real dates filled automatically so the timeline step takes seconds.

## Roles and permissions
Founders edit; clients view in portal.

## Flow
1. Settings → Timeline: rows label + day offset, reorder.
2. New client → items with date = start_date + offset.
3. Client page → Timeline tab: edit labels/dates, add/remove rows, "Recalculate from start date".
4. Portal shows a vertical timeline; past items marked done-style, next item highlighted.

## Business rules
1. Offsets are calendar days (weekends included). (**Proposed, not confirmed — Q-018**: working days option.)
2. Recalculate overwrites manual date edits after a confirm prompt in-app (not a browser dialog).
3. Starter timeline: Kickoff (0), Strategy call (1), Project plan shared (3), First progress update (7).

## Edge cases and failures
- Empty timeline → portal hides the section.

## Notifications
None.

## Data
timeline_template_item, client_timeline_item.

## Developer notes
Date math in `lib/time.ts`, IST dates (Q-011).

## Acceptance criteria
- Given start date 2026-12-01 and offset 7, the item date is 2026-12-08 on the client page and portal.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F12-01 | happy | Create client | Dates correct |
| TC-F12-02 | happy | Edit a date | Portal shows new date |
| TC-F12-03 | edge | Recalculate | Confirm prompt; dates reset |

## UAT script (client)
Set the timeline template, create a client starting next Monday, check the dates on the client page
and in the portal.
