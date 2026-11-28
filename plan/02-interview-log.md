# Interview log

## Round 1 · 2026-11-28 · Idea capture
Asked: step 1 of procedure; business type/volume; who sends; generate vs send vs track; variable
fields; existing templates; portal tool; booking tool; success metric; deadline/budget; builder &
stack; references; decision-maker.

Answered (client pasted their master onboarding doc):
- Step 1 = "Agreement signed" (fill Agreement with scope + fee, e-sign, signed copy, deposit
  invoice, deposit paid). → D-001
- Goal = everything done within the first hour after the client says yes.
- Current process = copy master doc per client, fill fields table, replace [BRACKETED] fields,
  tick checklist. Templates: Agreement, Welcome Document, Client Portal, Strategy Call.
- Other questions: not yet answered.

## Round 2 · 2026-11-28 · Scope choices
- Scope: Generate + track (fill templates, keep per-client checklist; user sends manually). → D-002
- Users: owner + team. → D-003
- Portal: inside this software (private link per client). → D-004
- Signing/deposit: not sure yet. → Q-004/Q-005 stay open, revisit after research.

## Round 3 · 2026-11-28 · Remaining Phase 1 questions
1. Templates: none ready. Wants templates to be **dynamic**: create/edit document templates on the
   website with placeholders; after filling a client's details, the generated document must still
   be **editable** before final use. → D-005
2. Company: software / custom software services; ~1 new client per month; 2 people.
3. Booking/calendar: no tool used before; suggests Google Calendar. → D-006 (proposed)
4. Budget: must be free (free tiers only). → D-007
5. Builder: the user is a developer; will build and host it. → D-008
6. References: has never used similar tools.
7. Decision-makers: the user and their co-founder friend (only two people). → D-009
Project name: "Client Onboarding Service App" (working name). → D-010

## Round 4 · 2026-11-28 · Brief confirmation
- Client confirmed the brief as written. → D-011
- First usable version wanted in 2 weeks (by 2026-12-12). → D-012

## Round 5 · 2026-11-28 · Phase 2 round 1: templates and editor
- Editor: rich text, Word-like (headings, bold, lists, tables, links). → D-013
- Placeholders: custom fields the user defines, inserted from a menu; new-client form generated
  from the fields. → D-014
- Template edits later: existing client documents stay as snapshots; only new clients get changes. → D-015
- Export: PDF download, copy as email/message text, Word (.docx) download, shown in client portal. → D-016

## Round 6 · 2026-11-28 · Phase 2 round 2: clients, checklist, portal
- Checklist: editable checklist template (add/remove/reorder); each client gets a copy. → D-017
- Portal access: secret unguessable link + short PIN shared separately. → D-018
- Portal use: view only (documents & timeline). No uploads, no access form, no booking in portal. → D-019
  Consequence: "Collect all assets and access" happens outside the app (stays a checklist item).
- First-hour timer: show time since "said yes"; first-hour steps flagged overdue after 60 min,
  first-week steps after 7 days; in-app only. → D-020

## Round 7 · 2026-11-28 · Phase 2 round 3: login, agreement, invoice, calendar
- Login: Google sign-in, allow-list of the two founders' emails. → D-021
- Agreement signing: simple accept in portal (typed name + "I agree"; record name, time, IP;
  lock agreement). Only exception to view-only portal. → D-022 (amends D-019)
- Invoice: just another editable template (amount, GST, bank/UPI); PDF; "deposit paid" ticked manually. → D-023
- Calendar: Google Calendar appointment booking page link stored as a field; no API. → D-024
  To verify in research: free personal Google accounts' booking-page limits (Q-006).

## Round 8 · 2026-11-28 · Phase 2 round 4: branding, devices, lifecycle, MVP
- Branding: settings page for company name, logo, brand colour, contact; used on PDFs + portal. → D-025
- Devices: desktop for founders; client portal must work well on mobile. → D-026
- Lifecycle: Onboarding → Active → Archived (restorable); portal link can be disabled; permanent
  delete only by explicit action. → D-027
- MVP (2 weeks): ALL selected as must-have — templates/fields/generate/edit, checklist+timer,
  portal+agreement accept, .docx export+branding. → D-028 (schedule risk noted)

## Round 9 · 2026-11-28 · Phase 2 round 5: timeline, visibility, hosting, updates
- Timeline: template with day offsets; dates auto-calculated from start date, editable per client. → D-029
- Portal visibility: per-document "Show in portal" toggle, private by default; notes/agenda internal. → D-030
- Hosting: free subdomain for now; custom domain later. → D-031
- Progress updates / project plan: template documents published to portal + copy text to email/WhatsApp. → D-032

## Round 10 · 2026-11-28 · Loose-end sweep
1. What's missing: client agreed to add back-office items (dashboard of all clients, search,
   duplicate client, activity history). → F-14..F-16, D-033
2. Pre-mortem — likely reasons for being unhappy by March 2027:
   - Can't see the progress of each client's project at a glance. → covered by F-14 dashboard (v1)
   - No automated email / WhatsApp sending to clients. → v2 (D-034), risk R-pre-1
   - No alerts to the founders when it's time to send a document. → v2 (D-034); v1 has in-app
     overdue flags only (D-020)
3. Proposals accepted (English only; minimal client data + DPDP privacy note; daily DB backups on
   free tier; no analytics). Everything else goes to version 2. → D-035
- Priority confirmed: F-14 dashboard + search Must; duplicate client + activity history Should.
- Phase 3 research to be done in the user's Chrome (public pages only).

## Round 11 · 2026-11-28 · Research follow-up
- Starter templates + default checklist shipped with the app: yes. → D-036 (closes Q-007)
- Intake questionnaire, proposals, reports/time tracking: v2 or later. → D-037 (closes Q-008)

## Round 12 · 2026-11-28 · Access items
- No logo yet → use a placeholder logo for now; real logo later. → D-038
- GitHub account: exists (A-01 can be created by founder).
- No Google Cloud account yet → founder must create one for A-04 (free).

## Round 13 · 2026-11-28 · Stack
- Client knows React well; asked if Next.js is hard → explained (routing, server/client
  components, server actions, layouts). Client fine with Next.js.
- Asked about Netlify commercial terms → allowed; 300 credits/month, 15 per prod deploy.
- Has used Supabase; chose Neon + Better Auth after pause-risk explanation. → D-039
- "Everything else fine" → stack confirmed.

## Round 14 · 2026-11-28 · Sign-off
- All proposed answers to Q-010..Q-018 accepted. → D-043
- Plan signed off; build starts with M1 on 2026-11-30. → D-044
