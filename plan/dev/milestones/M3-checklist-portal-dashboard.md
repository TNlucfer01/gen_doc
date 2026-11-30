# M3 · Checklist, timeline, portal and dashboard
Dates: Tue 2026-12-08 – Thu 2026-12-10 | Features: F-08, F-12, F-05, F-02 (accept), F-07 (portal), F-14, F-15 | Needs: A-10, A-13 (phone)
Client demo: on a phone, open a client's portal with the PIN, accept the agreement; see the dashboard update.

## Tasks (in order)
- [x] T-M3-01 · Migration: `marker` column on checklist template/client items; seed markers `agreement_signed`, `deposit_paid`. Update dev/data-model.md. Refs: F-14. Done when: migration applied, doc updated.
- [ ] T-M3-02 · Checklist template editor in Settings + client Checklist tab (tick, add/edit/remove, linked doc shortcut) + `lib/time.ts` due/overdue + timer component. Refs: F-08. Done when: TC-F08-01..05 pass.
- [ ] T-M3-03 · Timeline template editor + client Timeline tab + recalculate (in-app confirm). Refs: F-12. Done when: TC-F12-01..03 pass.
- [ ] T-M3-04 · Portal: PIN screen, hashing, lock, signed cookie, layout (logo, intro, next steps, timeline, documents, footer privacy note), read-only doc page, portal PDF route, generic 404, `portal.viewed` logging. Refs: F-05, dev/security-and-performance.md. Done when: TC-F05-01..06 pass.
- [ ] T-M3-05 · Founder portal controls: preview, copy link, reset PIN, portal on/off, show-in-portal toggles. Refs: F-05. Done when: TC-F05-07, TC-F07-01..02 pass.
- [ ] T-M3-06 · Agreement acceptance flow + PDF acceptance block + checklist auto-tick. Refs: F-02. Done when: TC-F02-01..07 pass.
- [ ] T-M3-07 · Dashboard with aggregated query, filters, sort, badges, pagination, empty state. Refs: F-14. Done when: TC-F14-01..04 pass.
- [ ] T-M3-08 · Search with URL `?q=` and escaping. Refs: F-15. Done when: TC-F15-01..03 pass.
- [ ] T-M3-09 · E2E critical journey: login → new client → export welcome PDF → portal PIN → accept agreement → dashboard badge. Refs: qa/test-strategy.md. Done when: green in CI.
- [ ] T-M3-10 · Release `v0.3.0`. Done when: demo works on production on a real phone.

## Milestone is done when
All tasks meet the Definition of Done; TC-F02, F05, F07, F08, F12, F14, F15 pass in CI; regression
checklist passes; founders complete M3 UAT and sign off (D-xxx).
