# Client Onboarding Service App · Brief (Confirmed 2026-11-28, D-011)

## Idea
After a client says yes, the company must send several onboarding documents and messages. The
owner can't always be present to do this by hand. The software takes the client's details once and
produces the standardised documents for each step of the onboarding procedure.

## Goal (client's words)
"Within the first hour after a client says yes, they have a signed agreement, a welcome document, a
ready portal and a booked strategy call, so they see a clear process before doubt can creep in."

## Current manual process (from client's master doc, 2026-11-28)
- A master Google-Doc-style document with 4 template tabs: 1. Agreement · 2. Welcome Document ·
  3. Client Portal · 4. Strategy Call
- For each new client: make a copy of the master, fill a **fields table** at the top of each tab,
  then replace every [BRACKETED] field by hand.
- Tick a checklist to see what's still open.
- Header fields seen so far: [CLIENT NAME], [PROJECT NAME], [DATE] (said yes on). Full field list
  per template: Q-002.

## Onboarding procedure ("first-hour checklist")
### 1. Agreement signed
- Fill in the Agreement template with the scope and fee discussed
- Send it for e-signature
- Receive the signed copy
- Send the deposit invoice
- Confirm the deposit is paid
### 2. Welcome document sent
- Fill in the Welcome Document with the timeline and what we need from the client
- Add the portal link and the call booking link
- Send it (email or PDF)
### 3. Client portal ready
- Create the portal from the Client Portal template
- Upload the signed agreement, invoice and welcome document
- Fill in the timeline with real dates
- Share access and test the link
### 4. Strategy call scheduled
- Send the booking message
- Confirm the call time
- Prepare the agenda and discovery questions
### First-week follow-through
- Hold the strategy call and take notes in the Strategy Call tab
- Send the recap message the same day
- Post the project plan and first milestone in the portal
- Collect all assets and access from the client
- Send the first progress update
- Put the next check-in on the calendar

## Draft feature list (all Proposed, not confirmed)
- F-01 Client record: enter the client's fields once (name, project, date, scope, fee, links…)
- F-02 Agreement generator (scope, fee) → PDF, e-signature (Q-004)
- F-03 Deposit invoice generator + paid confirmation (Q-005)
- F-04 Welcome Document generator (timeline, client needs, portal + booking link) → PDF/email
- F-05 Client Portal from template (agreement, invoice, welcome doc, timeline) (Q-003)
- F-06 Strategy Call doc: booking message, agenda, discovery questions, notes tab, recap message
- F-07 First-week messages: project plan/milestone, asset & access request, progress update,
  next check-in
- F-08 Per-client onboarding checklist / progress tracker (replaces manual ticking)
- F-09 Template editor: create/edit templates with placeholders in the browser (D-005)
- F-10 Editable generated documents: tweak a filled document; export PDF/.docx/copy text (D-005, D-016)
- F-11 Settings & branding (D-025)
- F-12 Timeline template with day offsets (D-029)
- F-13 Google sign-in, 2-email allow-list (D-021)
- F-14 Dashboard: all clients with onboarding progress + overdue flags (D-033)
- F-15 Search clients (D-033, Must)
- F-16 Activity history per client/document (D-033, Should)
- F-17 Duplicate client (D-033, Should)

## Version 2 (deferred, D-034)
- Automated email / WhatsApp sending to clients
- Alerts to founders (email/push) when a document is due

## Context and constraints
- Company: software / custom software services; 2 people (user + co-founder), ~1 new client/month.
- Users: the two founders (D-003). Clients only see their private portal link (D-004).
- Scope v1: generate documents + track checklist; founders send manually (D-002).
- Templates: none exist yet; must be created and edited in the app with placeholders, and every
  generated document stays editable (D-005).
- Calendar/booking: Google Calendar (D-006, proposed).
- Budget: free only (D-007). Built and hosted by the user, a developer (D-008).
- Deadline: first usable version by 2026-12-12 (D-012). References: none used before.
- Decision-makers: the two founders (D-009).
