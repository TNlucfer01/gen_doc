# M2 · Templates, clients and documents
Dates: Wed 2026-12-02 – Mon 2026-12-07 | Features: F-11, F-09, F-01, F-10, F-02 (document), F-03, F-04, F-06, F-07 | Needs: A-08 (placeholder ok), A-09, A-13
Client demo: create a test client and download its filled Welcome Document as PDF and Word.

## Tasks (in order)
- [ ] T-M2-01 · Schema + migration: settings, field_definition, template, checklist_template_item, timeline_template_item, client, client_document, client_checklist_item, client_timeline_item, agreement_acceptance, activity_log. Refs: dev/data-model.md. Done when: migration applies cleanly on a fresh DB.
- [x] T-M2-02 · DAL skeleton (`server-only`, session check helper, DTO mappers, `logActivity`). Refs: dev/engineering-practices.md#data-security. Done when: unit test proves DAL refuses without session.
- [x] T-M2-03 · Founder app shell: sidebar (Dashboard, Clients, Templates, Settings), user menu, shadcn/ui setup. Refs: ux/sitemap-and-screens.md. Done when: navigation works on desktop.
- [x] T-M2-04 · Settings & branding page + logo upload/text-mark. Refs: F-11. Done when: TC-F11-01..03 pass.
- [x] T-M2-05 · Fields page (CRUD, reorder, system fields protected). Refs: F-09. Done when: TC-F09-02 passes.
- [x] T-M2-06 · Tiptap editor component: toolbar, tables, links, `field` node, `{{` suggestion menu, autosave, paste sanitising, allowed-node validator shared with server. Refs: F-09. Done when: TC-F09-01, TC-F09-04 pass.
- [ ] T-M2-07 · Templates list + editor page (create/duplicate/archive/reorder, flags). Refs: F-09. Done when: templates persist and reload correctly.
- [ ] T-M2-08 · Seed starter content (D-036): fields, templates (agreement, invoice, welcome, portal intro, booking msg, confirmation msg, agenda+discovery questions, notes, recap msg, project plan, asset request msg, progress update), checklist (master doc items with markers), timeline. Refs: F-02..F-08, F-12. Done when: TC-F09-05 passes; founders review the text (A-11).
- [ ] T-M2-09 · `lib/render/fill.ts` (field values → text, formatting per type, IST dates, ₹, `timeline` block, missing markers) with unit tests. Refs: F-09 rules, F-04 rule 1. Done when: TC-F09-06 passes.
- [ ] T-M2-10 · New-client form (generated from fields) + clients.create transaction (docs, checklist, timeline, token, PIN shown once). Refs: F-01. Done when: TC-F01-01..04, TC-F01-07 pass.
- [ ] T-M2-11 · Client page: header (status, said-yes, missing-fields banner), Documents tab, edit client fields, status change, delete with typed confirm. Refs: F-01, F-10. Done when: TC-F01-05, TC-F01-06 pass.
- [ ] T-M2-12 · Document editor page + add-from-template + delete + locked read-only mode. Refs: F-10. Done when: TC-F10-01, TC-F10-05 pass.
- [ ] T-M2-13 · Converters `to-pdfmake`, `to-docx`, `to-text`, `to-html` + branded header/footer; export routes; copy-as-text with fallback. Refs: F-10, F-03. Done when: TC-F10-02..04, TC-F10-06..07, TC-F03-01..03, TC-F04-01..03 pass.
- [ ] T-M2-14 · Strategy-call & first-week docs behave per spec (hidden by default, localStorage draft backup). Refs: F-06, F-07. Done when: TC-F06-01..04, TC-F07-03 pass.
- [ ] T-M2-15 · Release `v0.2.0`. Done when: demo works on production.

## Milestone is done when
All tasks meet the Definition of Done; TC-F01, F03, F04, F06, F09, F10, F11 tests listed above pass
in CI; regression checklist 1–5 passes; founders complete M2 UAT (user/uat-plan.md) and sign off (D-xxx).
