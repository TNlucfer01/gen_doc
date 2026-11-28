# F-05 · Client portal
Priority: Must | Milestone: M3 | Status: Confirmed | Decisions: D-004, D-018, D-019, D-022, D-025, D-026, D-030 | Open: Q-014

## Summary (PM)
Step 3 of the first-hour checklist. A private, branded, mobile-friendly page per client at
`/p/<token>`, protected by a PIN. Shows an intro, the project timeline and the documents the
founders chose to show (agreement, invoice, welcome document, project plan, progress updates).
View-only, except accepting the agreement (F-02).

## User stories
- As a client, I want one link where I find everything about my project.
- As a founder, I want to control exactly which documents the client sees.

## Roles and permissions
| Action | Founder | Client (PIN ok) | Anyone |
|---|---|---|---|
| Open portal | ✅ (preview button) | ✅ own | ❌ (404 / PIN screen) |
| Choose visible documents | ✅ | ❌ | ❌ |
| Reset PIN, turn portal on/off | ✅ | ❌ | ❌ |

## Flow
1. Client opens link → PIN screen (company logo/name) → enters 6 digits → portal.
2. Portal: header (logo, company, project name), intro (doc kind `portal_intro` if shown),
   "Next steps" (agreement awaiting acceptance, booking link), timeline, documents list (title,
   date, open, download PDF), footer (contact, privacy note).
3. Founder: on client page, "Preview portal" opens it without PIN; "Copy link", "Reset PIN",
   "Portal on/off", per-document "Show in portal" toggle.

## Business rules
1. Token: 32 random bytes base64url; PIN 6 digits, hashed (Q-014).
2. 5 wrong PINs → locked 15 min (message shows minutes left). Reset PIN clears lock.
3. Cookie valid 7 days, only for that portal path.
4. Only documents with show_in_portal = true are listed or downloadable.
5. Portal disabled or token unknown → generic "This link is not available" page (404).
6. Each portal view logs `portal.viewed` (at most once per hour per client).

## Edge cases and failures
- No documents shown → "Your documents will appear here soon."
- Brute-force across tokens → tokens unguessable; per-client lock only matters once token is known.
- Founder hides a document the client has open → next action returns not available.

## Notifications
None (D-034).

## Data
client (token, pin fields, portal_enabled), client_document.show_in_portal, client_timeline_item,
settings, activity_log.

## Developer notes
Route group `p/[token]` with its own minimal layout (no founder shell). Mostly Server Components;
PIN form is a tiny client component. Portal PDF route re-checks cookie + visibility.

## Acceptance criteria
- Given a correct PIN, the client sees only shown documents and the timeline, on a 360 px wide screen
  without horizontal scroll.
- Given 5 wrong PINs, the 6th attempt is refused for 15 minutes.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F05-01 | happy | Correct PIN | Portal visible, cookie set |
| TC-F05-02 | negative | Wrong PIN ×5 | Locked message; correct PIN also refused until lock ends |
| TC-F05-03 | permission | Use cookie of client A on client B's token | PIN screen |
| TC-F05-04 | edge | Hidden doc URL guessed | Not available |
| TC-F05-05 | edge | Portal disabled | Generic not-available page |
| TC-F05-06 | happy | Mobile 360 px | Layout fits; text readable |
| TC-F05-07 | happy | Reset PIN | Old PIN fails, new works |

## UAT script (client)
1. On your phone, open the test client's link, try a wrong PIN, then the right one.
2. Check you see the timeline and only the documents you switched on.
3. Switch one document off on your laptop and refresh the phone: it disappears.
