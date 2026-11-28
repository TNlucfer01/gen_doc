# F-04 · Welcome Document
Priority: Must | Milestone: M2 | Status: Confirmed | Decisions: D-001, D-024, D-036 | Open: none

## Summary (PM)
Step 2 of the first-hour checklist. A branded welcome document with the timeline, what the company
needs from the client, the portal link + PIN and the call booking link. Exported to PDF, copied as
email text, and shown in the portal.

## User stories
- As a founder, I want a welcome document that already contains the portal and booking links so the
  client knows exactly what happens next.

## Roles and permissions
Founder: edit/export/show. Client: view when shown.

## Flow
1. Auto-created from template kind `welcome` with fields: client_name, project_name, portal_link,
   booking_link, start_date, and a `{{timeline}}` block.
2. Founder reviews, edits, then: Download PDF, or Copy as text (paste into Gmail), and/or Show in portal.
3. Founder ticks "Send it (email or PDF)".

## Business rules
1. `{{timeline}}` is a special system field rendering the client's timeline items as a list
   (label – date) at generation time (snapshot, D-015).
2. Portal PIN is **not** placed in the welcome document by default (send separately, D-018); the
   starter template says "PIN sent separately". (**Proposed, not confirmed — Q-016**.)
3. Booking link note: earliest slot is ≥ 4 h later by Google's default (05-research.md).

## Edge cases and failures
- Booking link empty → marker `[Booking link]` + banner.
- Timeline edited after generation → document keeps old dates; client page shows hint "timeline
  changed after the welcome document was created".

## Notifications
None (founder sends manually, D-002).

## Data
client_document, client_timeline_item, field values.

## Developer notes
`timeline` system field handled in `lib/render/fill.ts`. Copy-as-text keeps links as full URLs.

## Acceptance criteria
- Given a client with portal and booking links, the welcome document shows both as clickable links
  in editor, PDF, DOCX and copied HTML.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F04-01 | happy | Generate; export PDF | Links clickable, timeline listed |
| TC-F04-02 | happy | Copy as text, paste in Gmail | Formatting + links preserved |
| TC-F04-03 | edge | No booking link | Marker + banner |

## UAT script (client)
Open the welcome document for the test client, click Copy as text, paste into a new Gmail draft
and check the links open the portal and your booking page.
