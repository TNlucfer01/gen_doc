# F-02 · Agreement and in-portal acceptance
Priority: Must | Milestone: M2 (document), M3 (accept) | Status: Confirmed | Decisions: D-001, D-022, D-036 | Open: none

## Summary (PM)
Step 1 of the first-hour checklist. The Agreement is generated from the agreement template (scope,
fee), shown in the client's portal, and the client accepts it by typing their name and ticking
"I agree". The app records who, when, IP and a hash of the exact text, then locks the document.

## User stories
- As a founder, I want the client to accept the agreement online so I don't wait for print/scan.
- As a client, I want to read and accept the agreement on my phone in a minute.

## Roles and permissions
| Action | Founder | Client (PIN ok) |
|---|---|---|
| Edit agreement before acceptance | ✅ | ❌ |
| Accept | ❌ | ✅ once |
| Edit after acceptance | ❌ (locked) | ❌ |

## Flow
1. Agreement document exists (auto-created from template kind `agreement`).
2. Founder reviews/edits, toggles "Show in portal".
3. Client opens portal → Agreement card shows "Awaiting your acceptance" → opens it → reads →
   types full name → ticks "I have read and agree" → Accept.
4. App stores acceptance, locks document, ticks the checklist item linked to the agreement
   ("Receive the signed copy"), logs activity. Portal shows "Accepted by <name> on <date>".
5. Founder's client page shows "Agreement accepted" badge with details; PDF includes an acceptance
   block (name, date/time IST, IP).

## Business rules
1. Only documents of kind `agreement`, shown in portal, unlocked, can be accepted.
2. Typed name required (2–100 chars); checkbox must be ticked.
3. One acceptance per document; a second attempt shows the existing acceptance.
4. sha256 is computed over the stored content JSON at acceptance time.
5. To change an accepted agreement, the founder creates a new agreement document from the template
   (old one stays locked as history).

## Edge cases and failures
- Founder edits the agreement while client has it open → accept action re-checks `updated_at`;
  if changed, client sees "This agreement was updated, please review again".
- Document hidden from portal mid-read → accept returns NOT_FOUND.
- Network loss on accept → idempotent: retry returns the same acceptance.

## Notifications
None in v1; founder sees badge + activity entry (v2 alert, D-034).

## Data
client_document (locked_at), agreement_acceptance, client_checklist_item, activity_log.

## Developer notes
Portal action `portal.acceptAgreement`; read IP from `x-forwarded-for` / Netlify `x-nf-client-connection-ip`.
PDF converter appends acceptance block. Legal note: click-to-accept is an e-record; enforceability
risk logged in pm/risks.md.

## Acceptance criteria
- Given an unlocked agreement shown in the portal, when the client types a name, ticks and accepts,
  then the document is locked, the acceptance is stored with IP and hash, and the linked checklist
  item is ticked.
- Given a locked agreement, when a founder tries to edit, then the editor is read-only.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F02-01 | happy | Accept with name + tick | Locked, acceptance row, checklist ticked |
| TC-F02-02 | negative | Accept without tick | Validation error |
| TC-F02-03 | edge | Founder edits after client opened | Client asked to review again |
| TC-F02-04 | edge | Double-click accept | Single acceptance row |
| TC-F02-05 | permission | Accept a non-agreement document id | FORBIDDEN/NOT_FOUND |
| TC-F02-06 | permission | Accept another client's agreement with own cookie | NOT_FOUND |
| TC-F02-07 | happy | Download PDF after acceptance | Acceptance block present |

## UAT script (client)
1. Open the test client's portal on your phone, enter the PIN.
2. Open the Agreement, type a name, tick, accept. See "Accepted by…".
3. On your laptop, check the client page shows the badge and the agreement can no longer be edited.
