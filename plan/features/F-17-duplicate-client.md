# F-17 · Duplicate client
Priority: Should | Milestone: M4 (if time, else early v2) | Status: Confirmed | Decisions: D-033 | Open: none

## Summary (PM)
"Duplicate" on a client page opens the new-client form prefilled with that client's field values
(except name, dates and portal fields), for repeat or similar projects.

## User stories
- As a founder, I want to start a similar client's onboarding without retyping scope and fees.

## Roles and permissions
Founders only.

## Flow
Client page → Duplicate → new-client form prefilled (client_name, project_name, said_yes_at,
start_date cleared; portal fields regenerated) → submit → normal creation (F-01).

## Business rules
1. Documents are generated fresh from current templates, not copied from the source client.
2. Checklist and timeline come from current templates.

## Edge cases and failures
- Source client has archived fields → those values are dropped from the form.

## Notifications
None.

## Data
client and everything F-01 creates.

## Developer notes
Reuses the F-01 form with `?from=<clientId>`; no separate server action needed beyond clients.create.

## Acceptance criteria
- Given client A with fee ₹50,000, duplicating shows the form with fee prefilled and name empty.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F17-01 | happy | Duplicate and submit | New client, fresh PIN and docs |
| TC-F17-02 | edge | Source has archived field | Value not carried over |

## UAT script (client)
Duplicate a test client, give it a new name, and check its documents use the copied fee.
