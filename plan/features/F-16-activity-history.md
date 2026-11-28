# F-16 · Activity history
Priority: Should | Milestone: M4 (if time, else early v2) | Status: Confirmed | Decisions: D-033 | Open: none

## Summary (PM)
A per-client "Activity" tab listing who did what and when: created, documents edited / exported /
shown, agreement accepted, checklist ticks, PIN reset, portal views. Useful with two founders.

## User stories
- As a founder, I want to see whether my co-founder already sent the welcome document.

## Roles and permissions
Founders only.

## Flow
Client page → Activity tab → newest first, 50 per page: time (IST), actor (founder name / "Client" /
"System"), action in plain words, link to the target.

## Business rules
1. Logging is written by the DAL from M2 onward (cheap) even if the tab ships later.
2. Document edits logged at most once per 10 minutes per document per founder (autosave noise).

## Edge cases and failures
- Deleted target → entry shows "(deleted)".

## Notifications
None.

## Data
activity_log.

## Developer notes
`logActivity()` helper in the DAL; tab is a simple paginated list.

## Acceptance criteria
- Given a founder exports a PDF, the Activity tab shows "<name> downloaded <document> as PDF" with time.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F16-01 | happy | Do 5 different actions | 5 entries, newest first |
| TC-F16-02 | edge | Autosave for 15 minutes | At most 2 edit entries |

## UAT script (client)
Each founder does something on the same test client; check both names appear in Activity.
