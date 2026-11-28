# UAT plan
Who tests: the co-founder (non-developer) with the developer watching silently; both sign off.
Where: production URL after the milestone release tag. Data: fake test clients only.

## How to report issues
Create a GitHub issue (or write in the shared chat) with: what you did, what you expected, what
happened, screenshot, and S1–S4 guess (qa/test-strategy.md). The developer links it to the F-/TC- ID.

## How to sign off
When every script for the milestone passes (or only S3/S4 issues remain), reply "M<n> signed off"
— the developer logs a D-xxx with the date in 03-decisions.md.

## M1 — Foundation
- F-13 UAT script (features/F-13-login.md).

## M2 — Templates, clients, documents
- F-11 settings, F-09 fields/templates, F-01 create client, F-03 invoice, F-04 welcome document,
  F-06 strategy call docs, F-10 editing and export (UAT sections in each feature file).
- Extra: read every starter template and mark wording changes needed (A-11).

## M3 — Checklist, portal, dashboard
- F-08 checklist, F-12 timeline, F-05 portal (on a real phone), F-02 accept agreement, F-07 portal
  documents, F-14 dashboard, F-15 search.

## M4 / v1 — Launch
- Full first-hour run-through: create a realistic client and complete every first-hour step in
  under 60 minutes using only the app + Gmail/WhatsApp + Google Calendar.
- F-16, F-17 if shipped.
- Approve privacy note (A-12) and agreement text (A-11).
