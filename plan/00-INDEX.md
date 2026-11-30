# Client Onboarding Service App · Plan Index
Last updated: 2026-11-28
Planning status: Complete — signed off 2026-11-28 (D-044)
Build status: M1–M3 code complete + M4 Should features (T-M4-03 auth guard, T-M4-06 activity tab, T-M4-07 duplicate client) built & verified in unit/UI/build/non-DB E2E; awaiting live DATABASE_URL, Google OAuth, PORTAL_COOKIE_SECRET, and Netlify/Sentry secrets for db:migrate/db:seed and full CI E2E.

## Rules for every build session
1. Read this file first, then only what the current task needs: the current milestone file, the
   feature files it references, and dev/architecture.md or dev/data-model.md when relevant. These
   files are the source of truth, not what you remember from earlier in the conversation.
2. Work through the milestone tasks in order. After each task, tick it off and update the status above.
3. Not in the plan? Don't guess. Add a Q-xxx to 04-open-questions.md and ask the client. If they
   agree to a change, log a D-xxx and update the affected plan files before writing code.
4. Follow dev/engineering-practices.md for this stack: structure, naming, linting, testing, security,
   commits and branches. Don't add a new library or pattern without logging a D-xxx first.
5. A task is done when it meets the Definition of Done in dev/engineering-practices.md: the
   acceptance check passes, tests pass in CI, the code is reviewed, and any plan files it affected
   are updated.
6. When the conversation gets long, save progress here and suggest starting a fresh session. The
   next session picks up from this file.

## Key numbers
Features: 17 (Must 15 / Should 2 / Could 0) | Milestones: M1–M4 (30 Nov – 12 Dec 2026)
Open questions: 0 blocking (Q-020 provisionally D-046, pending review) | Access items pending: 11 (A-14..A-16 not needed)
Stack: Next.js 16 + TypeScript 5.9, Neon Postgres + Drizzle, Better Auth (Google), Tiptap 3,
pdfmake + docx, Tailwind + shadcn/ui, Netlify Free, GitHub Actions (D-039).

## File map
- 01-brief.md: idea, goal, procedure (master doc), constraints, feature list, v2 list
- 02-interview-log.md: every question asked and answer given (rounds 1–14)
- 03-decisions.md: D-001..D-044 decisions
- 04-open-questions.md: Q-001..Q-018 (all answered)
- 05-research.md: competitors, Google booking page, hosting/DB terms, stack docs & versions
- 06-access-checklist.md: A-01..A-16 accounts/assets, owners, status (no secrets)
- traceability.md: feature → decisions → data → API → tasks → tests → UAT
- features/F-01..F-17: one self-contained spec per feature (read the ones your task references)
- pm/scope-and-roadmap.md: KPIs, MoSCoW scope, out-of-scope, milestones, v2 backlog
- pm/risks.md: risks incl. pre-mortem and deadline risk
- pm/governance.md: approvals, sign-off, change requests, cadence
- ux/sitemap-and-screens.md: routes, screens, states, responsive rules
- dev/architecture.md: stack + versions, diagram, folder structure, design points
- dev/engineering-practices.md: stack practices (with sources), DoR/DoD, git, CI, security
- dev/data-model.md: tables, fields, ER diagram, retention
- dev/api.md: Server Actions and routes
- dev/security-and-performance.md: auth, permissions, OWASP, privacy, budgets
- dev/milestones/M1..M4: ordered tasks with done checks
- qa/test-strategy.md, qa/regression-checklist.md: testing pyramid, CI, severity, release smoke test
- user/personas-and-journeys.md, user/uat-plan.md, user/onboarding-and-help.md
- production/environments-and-deploy.md, production/launch-checklist.md, production/runbook.md
