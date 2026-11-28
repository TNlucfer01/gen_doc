# Scope and roadmap

## Goal and KPIs
Goal (client's words): "Within the first hour after a client says yes, they have a signed agreement,
a welcome document, a ready portal and a booked strategy call."
- KPI 1: all first-hour checklist items done ≤ 60 min after "said yes" (measured by checklist timestamps).
- KPI 2: new client set up in the app in ≤ 5 minutes.
- KPI 3: zero documents written from scratch for a new client.

## Scope (MoSCoW)
| ID | Feature | Priority | Milestone |
|---|---|---|---|
| F-13 | Login (Google, 2 emails) | Must | M1 |
| F-11 | Settings & branding | Must | M2 |
| F-09 | Template editor & custom fields (+ starter templates) | Must | M2 |
| F-01 | Clients | Must | M2 |
| F-10 | Document editing & export (PDF, DOCX, copy) | Must | M2 |
| F-02 | Agreement + in-portal acceptance | Must | M2 / M3 |
| F-03 | Deposit invoice | Must | M2 |
| F-04 | Welcome Document | Must | M2 |
| F-06 | Strategy call docs | Must | M2 |
| F-07 | First-week documents | Must | M2 / M3 |
| F-08 | Checklist + timer | Must | M3 |
| F-12 | Timeline | Must | M3 |
| F-05 | Client portal | Must | M3 |
| F-14 | Dashboard | Must | M3 |
| F-15 | Search | Must | M3 |
| F-16 | Activity history | Should | M4 if time |
| F-17 | Duplicate client | Should | M4 if time |

## Out of scope for v1 (Won't)
- Automatic email / WhatsApp sending; email/push alerts to founders (D-034) → v2
- Online payments, auto invoice numbering (D-023)
- Legally advanced e-signature (D-022); intake questionnaires, proposals, reports/time tracking (D-037)
- Client uploads, access-details form (D-019); Google Calendar API (D-024)
- Custom domain (D-031); mobile app; multiple languages; analytics (D-035)

## Milestones and timeline
| Milestone | Dates | Goal | Client demo | Depends on |
|---|---|---|---|---|
| M1 Foundation | Mon 30 Nov – Tue 1 Dec 2026 | Repo, CI, DB, auth, deploy, backups | Google sign-in live | A-01..A-06 |
| M2 Templates & documents | Wed 2 Dec – Mon 7 Dec | Editor, fields, clients, filled docs, exports | Filled Welcome Doc as PDF/Word | A-08, A-09, A-13 |
| M3 Checklist, portal, dashboard | Tue 8 Dec – Thu 10 Dec | Timer, timeline, portal + accept, dashboard, search | Portal on a phone | A-10 |
| M4 Hardening & launch | Fri 11 Dec – Sat 12 Dec | a11y, perf, security, launch; Should items if time | First real onboarding | A-11, A-12 |
Each milestone = one iteration ending in a demo to the co-founder and a release tag.

## v2 backlog (ordered, from interview)
1. Automatic email/WhatsApp sending with founder approval (pattern from Dubsado research)
2. Alerts to founders when a step is due (uses stored `due_at`)
3. F-16 / F-17 if not shipped in v1
4. Client intake questionnaire; proposals; online deposit payment
