# Research: similar products and techniques
Started 2026-11-28. Public pages only; no sign-ups or logins.

## HoneyBook — https://www.honeybook.com
Sources: https://www.honeybook.com/llms.txt, https://www.honeybook.com/pricing.md (verified 2026-10-06 by HoneyBook)
- What: client-management + payments for solo/small service businesses; lead → proposal →
  contract → invoice → payment → project, all on one per-client "project". 100K+ businesses.
- Pricing: Starter $36/mo ($29 yearly), Essentials $59 ($49), Premium $129 ($109). Card fees from
  2.7% + 10¢. Free 30-day trial.
- Features: unlimited clients/projects, invoices & payments, proposals & contracts (e-sign),
  calendar, professional templates, **client portal** (Starter); scheduler, **automations**, SMS
  reminders, 2 team members (Essentials); multiple companies, unlimited team (Premium).
- Takeaways for us:
  - Core idea matches ours: one record per client where "did they sign, did they pay" is one look.
    → our client page should show agreement-accepted + deposit-paid status at the top (F-01/F-14).
  - Automations and scheduler are paid-tier features → validates our v2 deferral (D-034).
  - Team of 2 needs their $49+/mo tier → cost reason for building our own (D-007).

## Dubsado — https://www.dubsado.com/
Source: homepage (2026-11-28). 30,000+ creative businesses; 2.5M contracts signed.
- Features: lead-capture forms, scheduling (discovery calls), proposals, contracts & e-sign,
  invoices & payment plans with automatic reminders, automated workflows ("journeys" triggered
  around milestones, with approval over important steps), branded client portal, questionnaires,
  time tracking & reports, mobile app.
- Patterns worth copying:
  - **Proposal + contract + invoice in one send**: the client gets all three from one link.
    → our portal already shows agreement + invoice together (F-05); the welcome step should point
    to that single portal link rather than separate attachments.
  - **Branded portal as "one home for every project"** → validates D-025 branding + D-004 portal.
  - **Workflows with approval over important steps** → good model for v2 automation (D-034):
    automate the message, keep a founder approval before it sends.
- Pricing: "Start for free" trial; paid plans (not checked on this page).

## Google Calendar appointment schedules — https://support.google.com/calendar/answer/10729749
- Works with a **personal Google Account** (computer only; not creatable in mobile apps). Some
  premium features need Google Workspace or Google One. → answers Q-006: free booking page is OK.
- Options: duration, weekly availability, scheduling window, **default 4-hour minimum lead time**,
  buffer time, max bookings/day, Google Meet link, booking form (name, email + extra fields),
  email verification against spam, up to 5 reminders (text not editable), optional Stripe payment.
- Implication: the client can *book* inside the first hour (our goal), but by default the earliest
  slot is ≥4 h later. Fine for D-001; note in welcome/booking message templates.
- Founders store the booking-page URL as a field (D-024); co-founder can be a co-host.

## User complaints (reviews)
Source: search excerpts, https://sarahworboyes.co.uk/dubsado-vs-honeybook/ ("The setup process can
feel overwhelming"); https://manyrequests.com/blog/honeybook-vs-dubsado (agency comparison).
- Main complaint pattern: **setup is overwhelming** — many features, long configuration before
  the first client can be onboarded.
  → Pitfall to avoid: our app must ship with **ready starter templates** (Agreement, Welcome,
  Portal, Strategy Call, messages, invoice) and the default checklist pre-filled from the client's
  master doc, so the first client can be onboarded on day one. Proposed as part of F-09 (Q-007).
- Monthly cost for a 2-person team ($49+/mo) is a recurring reason small teams build their own.

## Feature comparison

| Feature | HoneyBook | Dubsado | In our plan? |
|---|---|---|---|
| Per-client record with sign/pay status | ✅ | ✅ | ✅ F-01, F-14 |
| Contract + e-sign | ✅ | ✅ (legally binding e-sign) | ✅ simple accept, F-02 (D-022) |
| Invoices | ✅ | ✅ + payment plans | ✅ template, manual paid (D-023) |
| Online payments | ✅ | ✅ | ❌ (D-023) |
| Branded client portal | ✅ | ✅ | ✅ F-05, D-025 |
| Templates | ✅ professional | ✅ | ✅ own editor F-09 |
| Scheduler / call booking | ✅ (paid tier) | ✅ | ✅ Google booking link (D-024) |
| Automations / reminders | ✅ (paid tier) | ✅ journeys w/ approval | ❌ v2 (D-034) |
| Questionnaires / intake forms | lead forms | ✅ | ❓ Q-008 |
| Proposals (pre-sale) | ✅ | ✅ | ❓ Q-008 |
| Reports / time tracking | ✅ | ✅ | ❓ Q-008 |
| First-hour checklist + timer | ❌ | ❌ | ✅ F-08 (our differentiator) |
| Mobile app | ✅ | ✅ | ❌ (portal mobile-friendly only) |

## Patterns to copy
- One portal link that holds agreement + invoice + welcome together (Dubsado "one send").
- Branded portal as the client's single home for the project.
- v2 automation: automatic drafts with founder approval before sending (Dubsado journeys).

## Pitfalls to avoid
- Overwhelming setup → ship starter templates and default checklist.
- Feature sprawl → keep v1 to the confirmed 16 features.

## What this means for the stack
- No paid service needed for v1: Google booking page is free; no payment gateway; no email sending.
- Needs: rich-text editor with placeholder nodes; HTML → PDF and → .docx export; Google OAuth;
  small database; free hosting. Specific libraries chosen in Phase 5 from current official docs.

## Free hosting & database check (2026-11-28, for D-007)
| Option | Finding | Source | Verdict |
|---|---|---|---|
| Vercel Hobby | "You shall only use the Services under a Hobby plan for your personal or non-commercial use." | https://vercel.com/legal/terms | ❌ company tool = commercial |
| Render free web | Spins down after 15 min idle; ~1 min cold start; 750 h/month | https://render.com/docs/free | ⚠️ client portal would load slowly |
| Render free Postgres | 1 GB; **expires 30 days after creation**; no backups | https://render.com/docs/free | ❌ |
| Supabase free | 500 MB DB, 1 GB files; **paused after 1 week of inactivity**; no backups | https://supabase.com/pricing | ⚠️ ~1 client/month → would pause |
| Neon free | 1 GB/project, 100 CU-h/month, scale to zero after 5 min; **not paused for inactivity**; restore window up to 6 h / 1 day | https://neon.com/pricing | ✅ database |
| Netlify free | Hard monthly limits, no charges; site paused until next cycle if exceeded | https://www.netlify.com/pricing/ | ✅ host (commercial-use terms to confirm, Q-009) |

Implication: daily backup must be our own job (scheduled `pg_dump` via GitHub Actions to an encrypted
artifact), since free tiers don't include durable backups (D-035, D-045).

## Netlify free plan terms & credits (2026-11-28, Q-009)
- Commercial use: allowed — "On the Free plan, you can deploy commercial projects, personal sites…"
  (https://www.netlify.com/blog/introducing-netlify-free-plan/).
- Credits (accounts created since 2025-09-04): 300 credits/month; a **production deploy costs 15**
  credits; bandwidth 20 credits/GB; at zero credits every project pauses until next cycle
  (via https://convika.com/compare/free-hosting-business-use-compared/ citing
  https://www.netlify.com/pricing/; re-check on pricing page at M1).
- Implication: ~20 production deploys/month max → deploy to production only on release tags,
  develop locally; keep bandwidth tiny (PDFs generated on demand, small assets).

## Stack docs & versions (2026-11-28)
npm latest stable (via `npm view`): next 16.4.6, react 19.3.1, typescript 7.0.2 (5.9.3 latest 5.x),
drizzle-orm 0.45.4, drizzle-kit 0.31.11, @neondatabase/serverless 1.2.2, better-auth 1.7.28,
@tiptap/react + starter-kit 3.35.1, pdfmake 0.3.15, docx 9.16.1, tailwindcss 4.3.5, zod 4.6.7,
vitest 5.1.2, @playwright/test 1.65.1, eslint 10.16.0, eslint-config-next 16.4.6, prettier 3.10.1.
Local Node: v24.19.0.
- Next.js 16 (https://nextjs.org/docs/app/getting-started/installation): Node ≥ 20.9; defaults TS,
  ESLint, Tailwind, App Router, Turbopack, `@/*` alias; `next lint` removed, use ESLint CLI;
  `next build` no longer lints.
- Next.js data security (https://nextjs.org/docs/app/guides/data-security): server-only Data
  Access Layer returning DTOs; `server-only` package; re-check auth + authorization inside every
  Server Action; validate all input; Server Actions CSRF via Origin/Host check; only
  `NEXT_PUBLIC_` env vars reach the client.
- Better Auth (https://www.better-auth.com/docs/installation, /docs/concepts/database): package
  `better-auth`; env `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`; `drizzleAdapter(db,{provider:"pg"})`;
  handler `app/api/auth/[...all]/route.ts`; schema via `npx auth@latest generate`; block
  non-allow-listed users with `databaseHooks.user.create.before` throwing `APIError`.
- Drizzle + Neon (https://orm.drizzle.team/docs/get-started/neon-new): `drizzle-orm`,
  `@neondatabase/serverless`, `drizzle-kit`; `neon-http` driver for simple queries, websockets for
  interactive transactions; `drizzle-kit generate` + `migrate` (docs now show `@rc`; we pin stable).
- Tiptap (https://tiptap.dev/docs/editor/getting-started/install/nextjs): `@tiptap/react`,
  `@tiptap/pm`, `@tiptap/starter-kit`; set `immediatelyRender: false` in Next.js to avoid
  hydration mismatch.
- Netlify + Next.js (https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/):
  Next ≥ 13.5 via OpenNext adapter, auto-configured; App Router, RSC, Server Actions, Route
  Handlers, middleware, Turbopack supported; Node middleware can't use filesystem/C++ addons.
