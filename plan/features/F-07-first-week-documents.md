# F-07 · First-week documents (project plan, asset request, progress update)
Priority: Must | Milestone: M2 | Status: Confirmed | Decisions: D-032, D-019, D-036 | Open: none

## Summary (PM)
First-week follow-through documents generated from starter templates: Project plan + first milestone
(shown in portal when ready), Asset & access request message (lists what the client must send —
collected outside the app, D-019), First progress update (doc for portal + copy as text). Founders
can add more progress updates from the template at any time.

## User stories
- As a founder, I want to post the project plan to the portal and send a progress update quickly.
- As a founder, I want a ready message listing every asset and access I need.

## Roles and permissions
Founder: all. Client: views project plan and progress updates when shown.

## Flow
1. Generated at client creation (project_plan, message "Asset & access request", progress_update).
2. Founder fills the plan, toggles Show in portal; ticks "Post the project plan…".
3. Founder copies the asset request message; ticks "Collect all assets and access" when done.
4. Founder writes the first progress update, shows it and/or copies it; ticks "Send the first progress update".
5. Later updates: "Add document → Progress update" (titled "Progress update – <date>").

## Business rules
1. Asset request message advises the client never to send passwords in plain email/WhatsApp and to
   share access via invites or a password manager (security, D-019 note).
2. Progress updates sorted newest first in the portal.

## Edge cases and failures
- Founder forgets to show the plan → checklist item stays open; dashboard overdue flag after 7 days.

## Notifications
None (D-034).

## Data
client_document, client_checklist_item.

## Developer notes
"Add document from template" action (documents.create). Title date uses IST (Q-011).

## Acceptance criteria
- Given a client, the founder can add a second progress update and it appears in the portal above
  the first when shown.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F07-01 | happy | Show project plan | Visible in portal |
| TC-F07-02 | happy | Add 2nd progress update | Listed newest first |
| TC-F07-03 | happy | Copy asset request | Plain text with list preserved |

## UAT script (client)
For the test client, show the project plan and one progress update in the portal and check both on
your phone.
