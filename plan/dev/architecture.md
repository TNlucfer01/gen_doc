# Architecture
Stack decided in D-039. Versions = latest stable on 2026-11-28 (05-research.md); exact pins land
in `package-lock.json` at T-M1-01.

## Stack
| Layer | Choice | Version | Why (decision) |
|---|---|---|---|
| Runtime | Node.js LTS | ≥ 20.9 (use 24 LTS locally & in CI) | Next.js 16 minimum |
| Framework | Next.js App Router + React | next 16.4.x, react 19.3.x | Client knows React; one codebase for founder UI, portal, server (D-039) |
| Language | TypeScript, strict | 5.9.x | TS 7 (native compiler) just released; stay on proven 5.x until ecosystem catches up (D-040) |
| DB | Neon Postgres (free) | — | Never paused for inactivity (05-research.md) |
| ORM / migrations | Drizzle ORM + drizzle-kit | 0.45.x / 0.31.x (stable, not `@rc`) | Typed SQL, versioned migrations |
| DB driver | @neondatabase/serverless (`neon-http`) | 1.2.x | Serverless-friendly; websockets only if a transaction needs it |
| Auth | Better Auth + Google provider + Drizzle adapter | 1.7.x | Free, data in our DB; allow-list via DB hook (D-021) |
| Validation | Zod | 4.x | Validate every Server Action / route input |
| Editor | Tiptap (StarterKit + Table + Link + Underline + TextAlign) + custom `field` node | 3.x | Word-like editing (D-013), placeholder chips (D-014) |
| PDF | pdfmake (server) from Tiptap JSON | 0.3.x | Pure JS; no headless browser on free host |
| Word | docx (server) from Tiptap JSON | 9.x | Pure JS .docx generation (D-016) |
| UI | Tailwind CSS + shadcn/ui | 4.x | Fast, consistent UI |
| Hosting | Netlify Free (OpenNext adapter) | — | Commercial use allowed, hard limits (D-031, 05-research.md) |
| CI / backups | GitHub Actions | — | CI + nightly `pg_dump` (D-035) |
| Errors | Sentry free plan (**Proposed, not confirmed — Q-010**) | — | Error tracking from day one |
| Tests | Vitest + Testing Library; Playwright | 5.x; 1.65.x | Unit/integration; E2E |

Rejected: Vercel Hobby (non-commercial only), Render (cold start, DB expiry), Supabase (pauses).

## System diagram
```mermaid
flowchart LR
  F[Founders' browser] -- Google sign-in --> G[Google OAuth]
  F -- HTTPS --> N[Netlify: Next.js app]
  C[Client's phone/browser] -- /p/token + PIN --> N
  N -- Server Actions / Route Handlers --> DAL[Data Access Layer server-only]
  DAL -- neon-http --> DB[(Neon Postgres)]
  N --> E[PDF/DOCX export: pdfmake, docx]
  N -. errors .-> S[Sentry]
  GA[GitHub Actions] -- CI, deploy on tag --> N
  GA -- nightly pg_dump --> B[(Encrypted backup artifact)]
```

## Folder structure
```
src/
  app/
    (auth)/login/page.tsx
    (app)/layout.tsx                 founder shell; requires session
    (app)/page.tsx                   dashboard (F-14)
    (app)/clients/new/page.tsx       new-client form (F-01)
    (app)/clients/[id]/...           client page: documents, checklist, timeline, activity
    (app)/clients/[id]/documents/[docId]/page.tsx   document editor (F-10)
    (app)/templates/...              template list + editor (F-09)
    (app)/settings/...               branding, fields, checklist & timeline templates (F-11, F-12, F-08)
    p/[token]/...                    client portal (F-05), PIN gate, agreement accept (F-02)
    api/auth/[...all]/route.ts       Better Auth
    api/documents/[id]/pdf|docx/route.ts   founder exports
    p/[token]/documents/[id]/pdf/route.ts  portal PDF
  components/ui/                     shadcn/ui
  components/editor/                 Tiptap editor, field node, toolbar
  server/
    dal/                             server-only data access (one file per entity), returns DTOs
    actions/                         Server Actions (validate → authorize → DAL → revalidate)
    auth.ts                          Better Auth config
    portal-session.ts                PIN cookie signing/verification
  lib/
    render/                          fill fields, tiptap→text/html, tiptap→pdfmake, tiptap→docx
    time.ts                          due-at, overdue, IST formatting
  db/
    schema.ts                        Drizzle schema
    index.ts                         db client
    seed/                            starter templates, fields, checklist, timeline (D-036)
drizzle/                             generated migrations (committed)
tests/  e2e/                         Playwright
```

## Third-party services
Google OAuth (A-04), Neon (A-03), Netlify (A-02), GitHub (A-01), Sentry (A-06, Q-010).
Google Calendar is used only as a link (D-024); no API calls.

## Key design points
- **Snapshots (D-015):** generating a client document copies the template JSON, replaces every
  `field` node with the client's value as plain text, and stores the result. Later template edits
  never touch it.
- **Missing values:** a field with no value renders as a highlighted `[Label]` and the client page
  shows a "N fields missing" warning; nothing blocks generation.
- **Time:** all timestamps stored UTC; displayed in Asia/Kolkata (**Proposed, not confirmed — Q-011**).
- **v2 hooks (D-034):** every checklist item stores `due_at`, so v2 alerts/auto-send can query
  "due and not done" without schema changes.
