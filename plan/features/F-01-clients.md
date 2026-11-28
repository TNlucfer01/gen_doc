# F-01 · Clients (new-client form, record, lifecycle)
Priority: Must | Milestone: M2 | Status: Confirmed | Decisions: D-002, D-014, D-015, D-027 | Open: Q-013

## Summary (PM)
One record per client. Founders fill one form built from the custom fields; the app then creates the
client's documents, checklist, timeline and portal in one go. Success: a new client set up in under
5 minutes after they say yes.

## User stories
- As a founder, I want to enter a client's details once so that every document is filled for me.
- As a founder, I want to archive finished clients so the dashboard only shows active work.

## Roles and permissions
| Action | Founder | Client | Anyone |
|---|---|---|---|
| Create / edit / archive / restore | ✅ | ❌ | ❌ |
| Permanently delete | ✅ (typed confirmation) | ❌ | ❌ |

## Flow
1. Founder clicks "New client" → form shows every active field (system + custom) in `sort` order,
   prefilled with defaults; "Said yes at" defaults to now, "Start date" to today.
2. Founder fills and submits → one transaction creates: client (status Onboarding), portal token +
   6-digit PIN, a filled document for every template with `auto_create`, checklist from the
   checklist template (due_at = said_yes_at + offset), timeline from the timeline template
   (date = start_date + day_offset), activity "client.created".
3. Success screen shows the portal link and PIN once ("copy both"), then opens the client page.
Alternate: edit client fields later → values saved; documents unchanged (D-015); if Q-013 accepted,
a button "Fill still-missing fields in documents" replaces only remaining missing markers.
Status: Onboarding → Active (manual) → Archived (asks "Also turn off portal link?") → Restore.

## Business rules
1. `client_name` and `project_name` are required; other required fields warn but don't block.
2. Field values validated by type (email, url, phone, date, number, currency INR).
3. `portal_link` and `portal_pin` system fields are filled automatically, not typed.
4. `booking_link` defaults to settings.default_booking_url.
5. Delete requires typing the client name; cannot be undone.

## Edge cases and failures
- Transaction fails midway → nothing is created; form keeps the input and shows an error.
- Duplicate client name → allowed, list shows project name and date to distinguish.
- No templates / empty checklist template → client still created; client page shows "no documents
  yet — add from templates".
- Missing values → documents show highlighted `[Label]` markers; client page banner "3 fields missing".

## Notifications
None in v1 (D-034).

## Data
client, client_document, client_checklist_item, client_timeline_item, activity_log (dev/data-model.md).

## Developer notes
Pages `(app)/clients/new`, `(app)/clients/[id]`. Actions clients.create / update / setStatus /
delete (dev/api.md). Use the Neon websocket Pool for the create transaction. Field filling in
`lib/render/fill.ts` (pure, unit tested).

## Acceptance criteria
- Given templates and checklist exist, when a founder submits the form, then the client page shows
  all auto-create documents filled, the checklist with due times, the timeline with dates, and the
  PIN is displayed once.
- Given a client is archived, then it is hidden from the default dashboard filter and its portal
  returns 404 if the portal was turned off.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F01-01 | happy | Create client with all fields | Docs, checklist, timeline created; PIN shown once |
| TC-F01-02 | negative | Submit without client name | Validation error, nothing created |
| TC-F01-03 | edge | Leave optional field empty | Docs show `[Label]` marker; banner counts it |
| TC-F01-04 | edge | Force DB error mid-create | No partial client exists |
| TC-F01-05 | happy | Archive then restore | Status changes; portal toggle honoured |
| TC-F01-06 | negative | Delete with wrong typed name | Refused |
| TC-F01-07 | permission | Call create action without session | UNAUTHENTICATED |

## UAT script (client)
1. Click New client, type a test client's name, project and email, submit.
2. Check you see the portal link and PIN, and that the client page lists the Agreement, Welcome
   Document, Invoice and others with the name filled in.
3. Archive the client and confirm it disappears from the dashboard; restore it.
