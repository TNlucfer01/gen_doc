# M1 · Foundation
Dates: Mon 2026-11-30 – Tue 2026-12-01 | Features: F-13 | Needs: A-01, A-02, A-03, A-04, A-05, A-06
Client demo: sign in with Google on the live Netlify URL; a third account is refused.

## Tasks (in order)
- [x] T-M1-01 · `create-next-app` (TS, ESLint, Tailwind, App Router, src dir, `@/*`), Node 24, `.npmrc save-exact=true`, pin versions from dev/architecture.md, TypeScript 5.9 strict + `noUncheckedIndexedAccess`. Refs: dev/architecture.md. Done when: `npm run dev` shows the starter page; lockfile committed.
- [ ] T-M1-02 · GitHub public repo (D-045), `main` protected (PR + green CI), PR template, CODEOWNERS (`@TNlucfer01`), Dependabot (npm, actions), secret scanning on. Refs: dev/engineering-practices.md#git--review. Done when: direct push to main is blocked.
- [ ] T-M1-03 · Neon project (region per Q-015), `DATABASE_URL` in `.env.local`; Drizzle + drizzle-kit config; `src/db/index.ts` (neon-http) and websocket Pool helper. Refs: dev/data-model.md. Done when: `drizzle-kit generate` + `migrate` creates an empty migration table.
- [x] T-M1-04 · Lint/format/type tooling: ESLint flat config (eslint-config-next + typescript-eslint), Prettier, husky + lint-staged pre-commit, scripts `lint`, `typecheck`, `format`. Done when: a lint error blocks a commit.
- [x] T-M1-05 · Test tooling: Vitest + Testing Library with one passing unit test; Playwright with one passing E2E (home redirects to `/login`). Refs: qa/test-strategy.md. Done when: `npm test` and `npm run e2e` pass locally.
- [ ] T-M1-06 · CI workflow: install → lint → typecheck → unit → build → e2e (against `next start`) → `npm audit --audit-level=high`. Done when: CI green on a PR.
- [ ] T-M1-07 · Google Cloud project + OAuth client (A-04), Testing mode with both founders as test users; Better Auth with Drizzle adapter + Google provider; generate auth schema → Drizzle migration; allow-list hook + session re-check; `/login`, sign-out; route protection for `(app)`. Refs: F-13. Done when: TC-F13-01..04 pass.
- [ ] T-M1-08 · Error tracking (Sentry free if Q-010 = yes) for server + client; structured logger helper that never logs PII. Done when: a test error appears in Sentry.
- [ ] T-M1-09 · Security headers + CSP in next.config; `.env.example` with names only (dev/engineering-practices.md#config--secrets). Done when: securityheaders check shows A or better on the deploy.
- [ ] T-M1-10 · Netlify site from GitHub (A-02), env vars set in Netlify, production deploys only from tags `v*` (deploy previews for PRs as credits allow), CI step runs `drizzle-kit migrate` before tagging deploy. Refs: production/environments-and-deploy.md. Done when: tag `v0.1.0` is live on the `*.netlify.app` URL and sign-in works there.
- [ ] T-M1-11 · Nightly backup workflow: `pg_dump` of Neon to a GitHub Actions artifact (retention 30 days) — encrypt with `age` using a key in GitHub secrets. Refs: production/runbook.md#backup. Done when: one artifact exists and a test restore into a local Postgres works.
- [ ] T-M1-12 · README: run locally in ≤ 5 commands; CHANGELOG started. Done when: the co-founder can run it from the README alone.

## Milestone is done when
Every task meets the Definition of Done in dev/engineering-practices.md; TC-F13-* pass in CI;
regression checklist items 1–2 pass; both founders sign in on production and sign off (logged as a D-xxx).
