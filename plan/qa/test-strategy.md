# Test strategy

## Pyramid and tools
| Level | Tool | What | Volume |
|---|---|---|---|
| Unit | Vitest | `lib/render/*` (fill, converters), `lib/time.ts`, Zod schemas, PIN hashing, allow-list | Many (fast) |
| Integration | Vitest + test Neon branch / local Postgres (Docker) | DAL + Server Actions incl. permission checks, create-client transaction | Medium |
| E2E | Playwright (Chromium + mobile Chrome emulation) | Critical journeys (below) | Few |
| Manual | UAT scripts | Each milestone (user/uat-plan.md) | Per milestone |

Coverage target: 80 % lines for `src/lib` and `src/server` (signal, not a goal).
Tests are written with the feature; a bug fix always adds a regression test.

## Critical E2E journeys
1. Login allowed / refused (F-13) — Google mocked via Better Auth test helpers or a test-only
   credentials provider enabled only when `E2E=1` (never in production build).
2. New client → documents exist → export welcome PDF/DOCX (F-01, F-04, F-10).
3. Portal: PIN wrong/right → accept agreement → founder sees badge (F-05, F-02, F-14).
4. Checklist overdue with mocked clock (F-08).

## CI (every PR and main)
lint → typecheck → unit → integration (Postgres service container) → build → E2E → npm audit.
A failing step blocks merge.

## Environments and data
Local: `.env.local` + local Postgres or a Neon dev branch. CI: Postgres service container, seeded
with `npm run db:seed` + fixtures. Production: real data only; never run tests against it.
Test data: fake clients only (A-13); no real client PII in fixtures.

## Browser / device matrix
Founders: latest Chrome and Edge on Windows/macOS. Portal: Chrome Android (360×800), Safari iOS
(390×844), desktop Chrome. Manual check on one real Android phone each milestone.

## Accessibility, performance, security
- axe-core via `@axe-core/playwright` on key pages (T-M4-01); no serious/critical issues.
- Lighthouse mobile on portal (T-M4-02): performance ≥ 90, LCP < 2.5 s.
- Security: permission tests for every action (no session / wrong client / wrong portal), PIN
  lock test, `npm audit`, OWASP checklist (T-M4-03). No load test (D-042).

## Bug severity and triage
| Sev | Meaning | Example | Rule |
|---|---|---|---|
| S1 | Data loss, security hole, app down | Portal shows another client's docs | Fix immediately, hotfix release |
| S2 | Core flow broken, no workaround | PDF export fails | Fix before milestone sign-off |
| S3 | Flow works with workaround | Copy-as-text loses a list | Fix in next milestone |
| S4 | Cosmetic | Misaligned icon | Backlog |
Bugs tracked as GitHub issues labelled `bug`, `S1–S4`, linked to F-/TC- IDs.

## Entry / exit per milestone
Entry: previous milestone signed off; tasks meet Definition of Ready.
Exit: all milestone TCs pass in CI; no open S1/S2; regression checklist passes; UAT signed off.
