# F-15 · Search clients
Priority: Must | Milestone: M3 | Status: Confirmed | Decisions: D-033 | Open: none

## Summary (PM)
A search box on the dashboard that filters clients by client name, project name or email.

## User stories
- As a founder, I want to find a client by typing part of their name or project.

## Roles and permissions
Founders only.

## Flow
Type in search → results update after a 300 ms pause → respects the current status tab ("All"
searches everything). Search term kept in the URL (`?q=`) so it survives reload.

## Business rules
1. Case-insensitive "contains" match on client_name, project_name and the client_email field value.
2. Empty search shows the normal list.

## Edge cases and failures
- No results → "No clients match 'xyz'" with a clear button.
- `%` and `_` are escaped (literal match).

## Notifications
None.

## Data
client.

## Developer notes
`ILIKE` with an escaped pattern via Drizzle; fine at this volume.

## Acceptance criteria
- Given clients "Acme" and "Bolt", typing "ac" shows only Acme.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F15-01 | happy | Search by project name | Match found |
| TC-F15-02 | edge | Search "%" | No error, literal match |
| TC-F15-03 | edge | No results | Empty message |

## UAT script (client)
Search for a test client by part of its project name.
