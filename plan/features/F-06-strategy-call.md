# F-06 · Strategy call (booking, agenda, notes, recap)
Priority: Must | Milestone: M2 | Status: Confirmed | Decisions: D-001, D-024, D-030, D-036 | Open: none

## Summary (PM)
Step 4 of the first-hour checklist and the first item of first-week follow-through. Provided as
starter templates generated per client: Booking message, Call confirmation message, Agenda +
discovery questions, Strategy Call notes (internal), Recap message. Booking itself happens on the
founders' Google Calendar booking page (link only).

## User stories
- As a founder, I want ready booking and confirmation messages with the client's name and my booking link.
- As a founder, I want an agenda and discovery questions prepared, and a notes page to fill during the call.
- As a founder, I want to send a recap the same day using my notes.

## Roles and permissions
Founder: all. Client: none of these are shown by default (notes and agenda internal, D-030);
founders may choose to show the recap.

## Flow
1. Client creation generates: "Booking message" (kind message), "Call confirmation" (message,
   field `call_time` filled later), "Strategy call agenda" (strategy_agenda), "Strategy call notes"
   (strategy_notes), "Recap message" (message).
2. Founder copies the booking message text into WhatsApp/email; ticks "Send the booking message".
3. Client books on Google Calendar; founder types the call time into the confirmation message and
   copies it; ticks "Confirm the call time".
4. During the call, founder writes in the notes document (autosave).
5. Founder edits the recap message (can paste from notes), copies it, ticks "Send the recap".

## Business rules
1. Notes/agenda default show_in_portal = false.
2. Autosave in the editor every 2 s after typing stops; "Saved" indicator.
3. Message templates are short and plain-text friendly (copy as text).

## Edge cases and failures
- Booking link missing → marker in booking message.
- Lost connection while taking notes → editor shows "Not saved — retrying" and keeps local changes
  until saved (localStorage draft backup).

## Notifications
None (D-034).

## Data
client_document (kinds message, strategy_agenda, strategy_notes), client_checklist_item.

## Developer notes
No calendar API (D-024). Draft backup in localStorage keyed by document id; cleared after save.

## Acceptance criteria
- Given a new client, all five strategy-call documents exist with name and booking link filled; notes
  and agenda are hidden from the portal.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F06-01 | happy | Create client | Five docs present and filled |
| TC-F06-02 | happy | Type notes, reload | Notes persisted |
| TC-F06-03 | edge | Go offline while typing, come back | Changes saved after reconnect |
| TC-F06-04 | permission | Portal | Notes/agenda not listed |

## UAT script (client)
Copy the booking message for the test client into WhatsApp (to yourself), open the link, check it is
your booking page; type a few notes in the notes page, reload, see them saved.
