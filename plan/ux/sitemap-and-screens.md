# Sitemap and screens
Desktop-first for founders, mobile-friendly portal (D-026). Accessibility target WCAG 2.2 AA.
Design system: shadcn/ui components, Tailwind, brand colour (F-11) used for accents only; system
font stack; 8 px spacing grid. No SEO needed (founder area and portal are `noindex`).

## Founders (after Google sign-in)
```
/login
/                     Dashboard (F-14, F-15)
/clients/new          New-client form (F-01, F-17 via ?from=)
/clients/[id]         Client page — tabs: Documents · Checklist · Timeline · Portal · Activity
/clients/[id]/documents/[docId]   Document editor (F-10)
/templates            Template list (F-09)
/templates/[id]       Template editor (F-09)
/settings             Company & branding (F-11)
/settings/fields      Custom fields (F-09)
/settings/checklist   Checklist template (F-08)
/settings/timeline    Timeline template (F-12)
```
## Client (no account)
```
/p/[token]                     PIN screen → portal home (F-05)
/p/[token]/documents/[id]      Read-only document; agreement accept form (F-02)
```

## Screens
**Login** — purpose: sign in. Content: logo/text mark, "Continue with Google". States: error
("account not allowed", "Google sign-in cancelled").

**Dashboard** — see which client needs attention. Content: status tabs, search, client rows
(name, project, since-yes, progress bar, overdue count, badges, next step), "New client" button.
States: empty ("Create your first client"), loading skeleton rows, no search results.

**New-client form** — enter details once. Fields in configured order with type-specific inputs,
required markers, defaults. Submit → success panel with portal link + PIN (copy buttons, "shown once"
warning) → "Go to client". States: validation errors inline, saving spinner, server error banner.

**Client page** — header: name, project, status menu (Onboarding/Active/Archived), since-yes timer,
missing-fields banner, Edit details, Duplicate (F-17), Delete (typed confirm dialog in-app).
Tabs:
- Documents: list with kind icon, In-portal toggle, locked badge, missing count; "Add document".
- Checklist: progress bar, groups, checkboxes, due times, red overdue, "Open document" links.
- Timeline: editable rows, recalculate.
- Portal: link (copy), PIN reset (new PIN shown once), on/off, Preview.
- Activity (F-16).

**Document editor** — toolbar, editor area (A4-width page look), action bar (PDF, Word, Copy as
text, Show in portal, Delete), save status. Locked: banner "Accepted by … on …", read-only.

**Templates** — list with kind, auto-create, default-in-portal, drag reorder; editor with
"Insert field" menu, preview-as-client.

**Settings** — forms with live PDF/portal header preview; fields table with add/edit/archive;
checklist and timeline editors (drag reorder, offsets).

**Portal (mobile first)** — PIN screen (6 boxes, numeric keypad, lock message). Home: header with
logo + project, "Next steps" card (accept agreement / book your call), timeline (vertical), documents
list (title, date, View, PDF), footer (contact, privacy note). Document page: readable 16 px text,
download PDF; agreement: name field + checkbox + Accept button, success state.
States: empty documents, not-available page, locked PIN.

## Responsive behaviour
Founder screens: ≥ 1024 px optimised; usable down to 768 px (sidebar collapses). Portal: 360 px
upward, single column, no horizontal scroll, tap targets ≥ 44 px.
