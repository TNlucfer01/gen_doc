# Engineering practices
Sources: 05-research.md "Stack docs & versions" (official docs, read 2026-11-28). Scaled to a
2-person internal app; omissions are logged as decisions.

## Next.js 16 (https://nextjs.org/docs)
- App Router only. Server Components by default; add `"use client"` only for interactive pieces
  (editor, toolbar, dialogs, timer).
- Route groups: `(auth)`, `(app)` founder area, `p/[token]` portal. Shared shells in `layout.tsx`.
- Mutations through **Server Actions** in `src/server/actions/*`; file downloads (PDF/DOCX)
  through Route Handlers.
- `next lint` is removed in 16: run `eslint .` directly (flat config with `eslint-config-next`).
  `next build` doesn't lint, so CI runs lint separately.
- Turbopack for dev and build (default).

## Data security (https://nextjs.org/docs/app/guides/data-security)
- All DB access lives in `src/server/dal/*`, each file starting with `import "server-only"`.
  DAL functions check the session/portal access and return minimal DTOs (never raw rows with
  `portal_pin_hash` etc.).
- **Every Server Action**: 1) parse input with Zod, 2) re-check the session (founder) or portal
  cookie (client) and that the record belongs to that scope, 3) call DAL, 4) `revalidatePath`.
  Page-level checks do not protect actions.
- Only `NEXT_PUBLIC_*` env vars reach the browser; we need none except optionally the Sentry DSN.
- Server Actions' built-in Origin/Host CSRF check stays on; no `allowedOrigins` needed.

## Better Auth (https://www.better-auth.com/docs)
- Config in `src/server/auth.ts` with `drizzleAdapter(db, { provider: "pg" })`, Google provider.
- Allow-list: `databaseHooks.user.create.before` throws `APIError("FORBIDDEN")` unless the email is
  in `ALLOWED_EMAILS` (comma-separated env var). Also re-check on every session read.
- Generate auth tables with `npx auth@latest generate`, then commit them via Drizzle migrations
  (don't use `auth migrate` against prod, so Drizzle stays the single migration source).

## Drizzle + Neon (https://orm.drizzle.team/docs/get-started/neon-new)
- Schema in `src/db/schema.ts`; migrations generated with `drizzle-kit generate` into `drizzle/`
  and committed. Apply with `drizzle-kit migrate` (CI step before deploy). Never `push` to prod.
- `neon-http` driver by default; use the websocket `Pool` only where an interactive transaction is
  needed (client creation = create client + docs + checklist + timeline atomically → use a
  transaction).
- Migrations must be backwards compatible (add columns nullable first, backfill, then constrain).
- Seed script `npm run db:seed` inserts starter templates, fields, checklist, timeline (D-036);
  idempotent.

## Tiptap 3 (https://tiptap.dev/docs)
- `useEditor({ immediatelyRender: false, ... })` to avoid hydration mismatches.
- Custom inline atom node `field` with attr `key`; rendered as a chip; inserted via toolbar menu or
  typing `{{`. Stored JSON only (no HTML in DB).
- Only open-source (MIT) extensions; no Tiptap Pro/Cloud.

## Code quality
- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`. No `any` without a comment.
- ESLint (flat config, `eslint-config-next` + `typescript-eslint`) and Prettier. Zero warnings on main.
- Pre-commit hooks: husky + lint-staged run eslint --fix, prettier, `tsc --noEmit` on staged files.
- Naming: files kebab-case, components PascalCase, DB columns snake_case, TS camelCase.
- Layers: UI (app/, components/) → actions (server/actions) → DAL (server/dal) → db. Pure logic
  (field filling, converters, due-dates) in `lib/` with unit tests.

## Git & review
- GitHub flow: `main` protected (PR required, CI green). Short-lived branches `feat/F-09-editor`.
- Conventional Commits (`feat:`, `fix:`, `chore:`...). Two founders: the other founder reviews when
  available; solo merges allowed only with green CI (D-041, team of 2).
- PR template: linked F-/T- IDs, screenshots for UI, checklist of DoD.

## Config & secrets (twelve-factor)
- `.env.example` committed with names only: `DATABASE_URL`, `BETTER_AUTH_SECRET`,
  `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ALLOWED_EMAILS`,
  `PORTAL_COOKIE_SECRET`, `SENTRY_DSN`.
- Real values in `.env.local` (gitignored) and Netlify environment settings. Never in plan files.

## Dependencies
- `package-lock.json` committed; exact versions (`save-exact=true` in `.npmrc`).
- Dependabot weekly PRs for npm + GitHub Actions. Every major library needs a reason in architecture.md.

## Security
- OWASP Top 10 (2025) as checklist — see security-and-performance.md.
- Security headers via `next.config` `headers()`: CSP, HSTS, X-Content-Type-Options,
  Referrer-Policy, frame-ancestors 'none'.
- GitHub secret scanning + Dependabot alerts on.

## Observability
- Sentry for server and client errors (Q-010). Structured `console` logs (JSON) in server code;
  never log PINs, tokens or client PII beyond IDs.
- Uptime: free external monitor optional (Proposed — Q-010).

## Accessibility & performance
- WCAG 2.2 AA for portal and founder UI (shadcn/ui components are accessible by default).
- Portal on mobile: LCP < 2.5 s on 4G; JS for portal kept small (portal is mostly Server Components).

## Definition of Ready
Task has: linked F-/T- ID, acceptance check written, screen described in ux/, no blocking Q-.

## Definition of Done
Code reviewed (or self-reviewed with green CI, D-041) · lint/type/test pass in CI · tests for new
logic (unit) and journey (E2E if critical) · deployed to staging/preview or production tag as per
milestone · acceptance criteria met · plan files updated (task ticked, D-/Q- logged).

## Deliberately left out (scaled to project)
- Separate staging environment: using Netlify deploy previews + local; production only on tags
  (credit limit, D-042).
- Load testing: 2 users + ~1 client/month (D-042).
- API versioning / rate limiting for public API: no public API; only the PIN endpoint is rate-limited.
