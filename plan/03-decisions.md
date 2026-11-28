# Decisions

## D-001 · Onboarding procedure has 4 first-hour steps + first-week follow-through
Decision: Step 1 Agreement signed, 2 Welcome document, 3 Client portal, 4 Strategy call, then
first-week follow-through, exactly as in the client's master doc.
Decided by: Client | Date: 2026-11-28 | Affects: 01-brief.md, all features

## D-002 · First version generates documents and tracks the checklist; no auto-sending
Options considered: generate only; generate+track; generate+send+track; fully automatic
Why: simplest version that removes the copy-and-fill work. Decided by: Client | Date: 2026-11-28
Affects: F-02..F-08

## D-003 · Users are the owner and their team (staff log in); clients do not log in to the app
Decided by: Client | Date: 2026-11-28 | Affects: roles, auth

## D-004 · Client portal lives inside this software (private per-client link)
Options considered: inside software; Notion; Google Drive; decide later
Decided by: Client | Date: 2026-11-28 | Affects: F-05
Note: client views portal via private link without an account (consistent with D-003); confirm in Phase 2.

## D-005 · Templates are editable in the app; generated documents stay editable
Decision: users create/edit templates in a web editor with placeholders (e.g. {{client_name}});
filling a client's details produces a draft that can still be edited freely before export/sending.
Decided by: Client | Date: 2026-11-28 | Affects: F-09, F-02..F-07

## D-006 · Call booking via Google Calendar
Proposed by client ("I think we can use Google Calendar"); exact mechanism (booking page link vs
API) to confirm in Phase 2/3. Status: Proposed | Date: 2026-11-28 | Affects: F-06

## D-007 · Zero cost: free tiers only for hosting, DB, email, etc.
Decided by: Client | Date: 2026-11-28 | Affects: stack, access checklist

## D-008 · Client (a developer) builds and hosts the software
Decided by: Client | Date: 2026-11-28 | Affects: delivery, stack

## D-009 · Final approvers: the user and their co-founder (company of two)
Decided by: Client | Date: 2026-11-28 | Affects: pm/governance.md

## D-010 · Working name: Client Onboarding Service App
Decided by: Client | Date: 2026-11-28

## D-011 · Brief confirmed
Decided by: Client | Date: 2026-11-28 | Affects: 01-brief.md

## D-012 · First usable version due in 2 weeks (target 2026-12-12)
Decided by: Client | Date: 2026-11-28 | Affects: pm/scope-and-roadmap.md

## D-013 · Rich-text (Word-like) editor for templates and generated documents
Options considered: rich text; Markdown; plain text | Proposed by Claude, accepted by client
Date: 2026-11-28 | Affects: F-09, F-10

## D-014 · Custom user-defined placeholder fields; new-client form built from them
Options considered: custom fields; fixed list | Proposed by Claude, accepted by client
Date: 2026-11-28 | Affects: F-01, F-09

## D-015 · Generated client documents are snapshots; template edits don't change them
Options considered: snapshot; offer re-apply | Proposed by Claude, accepted by client
Date: 2026-11-28 | Affects: F-09, F-10

## D-016 · Export: PDF, copy as text, .docx, and display in client portal
Decided by: Client | Date: 2026-11-28 | Affects: F-02..F-07, F-10

## D-017 · Checklist is an editable template copied per client
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: F-08

## D-018 · Portal access = secret link + 4–6 digit PIN
Options considered: link+PIN; link only; email OTP | Proposed by Claude, accepted by client
Date: 2026-11-28 | Affects: F-05, security

## D-019 · Portal is view-only (documents + timeline)
Options considered: uploads, access form, booking link in portal | Decided by: Client
Date: 2026-11-28 | Affects: F-05; asset collection stays outside the app

## D-020 · In-app timer and overdue flags (60 min first-hour, 7 days first-week); no email reminders
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: F-08

## D-021 · Founders log in with Google sign-in; allow-list of two emails
Options considered: Google; email+password; magic link | Proposed by Claude, accepted by client
Date: 2026-11-28 | Affects: auth

## D-022 · Agreement accepted in portal by typed name + "I agree" (name, timestamp, IP recorded; doc locked)
Options considered: in-portal accept; sign outside app; defer | Proposed by Claude, accepted by client
Date: 2026-11-28 | Affects: F-02, F-05 (amends D-019: portal is view-only except agreement acceptance)
Note: legal enforceability of click-to-accept under India's IT Act to be noted as a risk.

## D-023 · Invoice is an editable template; payment confirmed manually
Options considered: template; full invoicing; payment link | Proposed by Claude, accepted by client
Date: 2026-11-28 | Affects: F-03

## D-024 · Strategy call booked via Google Calendar booking-page link (stored as a field)
Options considered: booking link; Calendar API | Proposed by Claude, accepted by client
Date: 2026-11-28 | Affects: F-06 (replaces proposed D-006)

## D-025 · Company branding (name, logo, colour, contact) on PDFs and portal
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: F-11 settings, exports, F-05

## D-026 · Founders' screens desktop-first; client portal mobile-friendly
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: ux

## D-027 · Client statuses Onboarding → Active → Archived; restorable; portal can be disabled
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: F-01, F-05

## D-028 · All four feature groups are Must for the 2-week first version
Decided by: Client | Date: 2026-11-28 | Affects: pm/scope-and-roadmap.md, pm/risks.md

## D-029 · Timeline template with day offsets; dates auto-calculated, editable per client
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: F-12 timeline, F-05

## D-030 · Per-document "Show in portal" toggle, private by default
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: F-05, F-10

## D-031 · Free hosting subdomain for v1; own domain later
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: production/

## D-032 · Progress updates and project plan are template docs published to portal
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: F-07

## D-033 · Back-office features added: dashboard (all clients + progress), search, duplicate client, activity history
Decided by: Client | Date: 2026-11-28 | Affects: F-14, F-15, F-16
Priority: dashboard + search = Must; duplicate client + activity history = Should (if time, else early v2). Proposed by Claude, accepted by client 2026-11-28.

## D-034 · Automated email/WhatsApp sending and push/email alerts to founders deferred to v2
Decided by: Client ("we can add everything else in the second version") | Date: 2026-11-28
Affects: pm/scope-and-roadmap.md (Won't for v1), pm/risks.md
Note: v1 data model should keep a per-step "due at" so v2 alerts/sending can plug in.

## D-035 · v1 non-functional defaults: English only; minimal client PII + DPDP privacy note; daily DB backups (free tier); no analytics
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: dev/security-and-performance.md, production/

## D-036 · App ships with starter templates (Agreement, Welcome, Portal, Strategy Call agenda +
discovery questions, invoice, all messages) and the default checklist from the master doc
Why: research shows "overwhelming setup" is the top complaint | Proposed by Claude, accepted by client
Date: 2026-11-28 | Affects: F-09, F-08, seed data

## D-037 · Intake questionnaire, proposals, reports/time tracking → v2 or later
Proposed by Claude, accepted by client | Date: 2026-11-28 | Affects: pm/scope-and-roadmap.md (Won't v1)

## D-038 · Placeholder logo (company-name text mark) until a real logo exists
Decided by: Client | Date: 2026-11-28 | Affects: F-11, A-08

## D-039 · Stack: Next.js + TypeScript, Neon Postgres + Drizzle ORM, Better Auth (Google), Tiptap
editor, pdfmake + docx for export, Tailwind CSS + shadcn/ui, Netlify free hosting, GitHub Actions
(CI + daily pg_dump backup), Vitest + Playwright
Options considered: Vercel (non-commercial only ❌), Render (cold starts, DB expiry), Supabase
(pauses after 1 week inactivity), SvelteKit/Remix
Why: client knows React; one codebase; all free with commercial use allowed; Neon never pauses.
Decided by: Client (accepted Claude's recommendation) | Date: 2026-11-28
Exact versions: pinned in dev/architecture.md from official docs/npm at plan time; lockfile at T-M1-01.
Affects: dev/*, production/*

## D-040 · TypeScript 5.9.x instead of 7.0
Why: TS 7 (native compiler) is brand new; tooling compatibility unproven. Revisit after v1.
Proposed by Claude (engineering judgment within D-039) | Date: 2026-11-28 | Affects: dev/

## D-041 · Code review: co-founder reviews when available; solo merge allowed with green CI
Why: team of 2 where one is the developer. Proposed by Claude, accepted by client (D-043)
Date: 2026-11-28 | Affects: dev/engineering-practices.md

## D-042 · No separate staging env or load testing; deploy previews + production on tags
Why: Netlify 15 credits per production deploy; tiny load. Proposed by Claude | Date: 2026-11-28
Affects: production/, qa/

## D-043 · Proposed answers to Q-010..Q-018 accepted
Sentry free (+ optional uptime monitor); IST display; solo merge on green CI (confirms D-041);
"re-fill missing markers" button; PIN 6 digits / 5 tries → 15 min lock / 7-day cookie / logo PNG/JPG;
Neon region Singapore; PIN sent separately from welcome doc; no images in documents v1; timeline in
calendar days. Proposed by Claude, accepted by client | Date: 2026-11-28

## D-044 · Plan signed off; build starts M1 on 2026-11-30
Decided by: Client (both founders) | Date: 2026-11-28 | Affects: all plan files

## D-045 · GitHub repository is public on GitHub Free; solo developer (`@TNlucfer01`) in CODEOWNERS
Why: GitHub Free requires a public repo for branch protection/rulesets and secret scanning (`Q-019`), keeping cost at ₹0 (`D-007`). Only `@TNlucfer01` develops code.
Note: No secrets ever committed; nightly backup artifacts in Actions remain `age`-encrypted (`T-M1-11`, `runbook.md`) and must not log PII.
Decided by: Founder (developer) | Date: 2026-11-28 | Affects: 06-access-checklist.md (A-01), dev/milestones/M1-foundation.md (T-M1-02), dev/engineering-practices.md, dev/architecture.md, 05-research.md

## D-046 · Use `DATABASE_URL` + Drizzle + `@neondatabase/serverless` without `neon.ts` (`Q-020`, proposed for founder review)
Why: Keeps the codebase strictly aligned with `dev/architecture.md` and `T-M1-03` without adding unapproved `neon.ts` policies or extra Neon CLI SDK dependencies while founder is away.
Decided by: Developer (provisional per founder instruction to decide and note for review) | Date: 2026-11-28 | Affects: T-M1-03, Q-020
