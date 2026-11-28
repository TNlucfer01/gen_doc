# Client Onboarding Service App

Internal onboarding workspace and client portal built with Next.js 16 (App Router), TypeScript 5.9, Drizzle ORM + Neon Postgres, Better Auth (Google), Tailwind CSS, Vitest, and Playwright.

## Run locally (5 commands)

Requires **Node.js 24 LTS** (`.nvmrc`).

```bash
git clone https://github.com/TNlucfer01/gen_doc.git && cd gen_doc
npm ci
cp .env.example .env.local   # fill in DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ALLOWED_EMAILS, PORTAL_COOKIE_SECRET
npm run db:migrate && npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Useful scripts

- `npm run lint` — ESLint (`--max-warnings=0`)
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm test` — Vitest unit tests
- `npm run e2e` — Playwright E2E tests (run `npm run build` first)
- `npm run db:generate` / `npm run db:migrate` — Drizzle migrations

## Documentation

The full signed-off project plan lives in [`plan/00-INDEX.md`](plan/00-INDEX.md).
