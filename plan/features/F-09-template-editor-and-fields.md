# F-09 · Template editor and custom fields
Priority: Must | Milestone: M2 | Status: Confirmed | Decisions: D-005, D-013, D-014, D-015, D-036 | Open: none

## Summary (PM)
The heart of the app. Founders write templates in a Word-like editor and insert placeholder
"chips" for any field they define (e.g. `{{deposit_amount}}`). The new-client form is built from
the fields. The app ships with starter templates and fields so day one needs no setup (D-036).

## User stories
- As a founder, I want to create my own fields and drop them into documents without code.
- As a founder, I want to format templates like a Word document (headings, lists, tables, links).

## Roles and permissions
Founders only.

## Flow
1. Settings → Fields: list with key, label, type, required, default; add / edit / archive / reorder.
   System fields: label editable only.
2. Templates: list (name, kind, auto-create, show-in-portal default); New / Duplicate / Archive /
   reorder.
3. Template editor: title, kind, toggles; toolbar (H1–H3, bold, italic, underline, lists, align,
   link, table, horizontal rule, undo/redo) and "Insert field" menu (searchable). Typing `{{` opens
   the same menu. Chips show the field label. Autosave.
4. Preview with sample values ("Preview as…" picks an existing client).

## Business rules
1. Field key: `^[a-z][a-z0-9_]{1,40}$`, unique, immutable after creation (label can change).
2. Archiving a field: existing chips render as `[Label]` marker on new generation; old documents
   unaffected (snapshot).
3. Unknown/archived field chip in a template is shown with a warning outline.
4. Template edits never touch client documents (D-015).
5. Starter set (seed): fields client_name, project_name, client_email, client_phone, said_yes_at,
   start_date, portal_link, portal_pin, booking_link, today, timeline, scope_summary, project_fee,
   deposit_amount, invoice_number, invoice_date, payment_details, call_time; templates per F-02…F-07
   plus portal intro.

## Edge cases and failures
- Paste from Word/Google Docs → kept formatting limited to allowed nodes (sanitised).
- Very long template (20+ pages) → editor stays responsive; PDF < 3 s budget.
- Deleting a field used in templates → offered "archive" instead.

## Notifications
None.

## Data
field_definition, template.

## Developer notes
Tiptap 3 with `immediatelyRender: false`; custom inline atom node `field` (attrs: key); suggestion
menu via `@tiptap/suggestion`. Allowed-node schema shared with server validator. Starter content in
`src/db/seed/templates/*.json`.

## Acceptance criteria
- Given a founder creates field `deposit_amount`, inserts it into the invoice template and creates a
  client with 25000, then the invoice shows ₹25,000 where the chip was.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F09-01 | happy | Create field, insert chip, save | Chip persists after reload |
| TC-F09-02 | negative | Key "Deposit Amount" | Validation error |
| TC-F09-03 | edge | Archive field used in template | Warning outline; new docs show marker |
| TC-F09-04 | happy | Paste formatted text from Google Docs | Headings/lists kept, junk removed |
| TC-F09-05 | happy | Fresh install | Starter fields and templates present |
| TC-F09-06 | unit | fill() with all field types | Correct formatting (date IST, ₹) |

## UAT script (client)
Add a field "Website URL", put it in the Welcome Document template, create a client with a URL and
check it appears in their welcome document.
