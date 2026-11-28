# F-10 · Editing generated documents and export
Priority: Must | Milestone: M2 | Status: Confirmed | Decisions: D-005, D-013, D-015, D-016, D-025, D-030 | Open: none

## Summary (PM)
Every filled document stays editable in the same Word-like editor. From any document the founder
can download a branded PDF, download a Word file, copy it as email/WhatsApp text, or show it in the
client portal.

## User stories
- As a founder, I want to tweak a client's welcome document before sending it.
- As a founder, I want a PDF and a Word version with my branding.

## Roles and permissions
Founders: edit/export/show/delete (unless locked). Client: portal PDF of shown docs (F-05).

## Flow
1. Client page → document list (title, kind, updated, "In portal" badge, locked badge, missing count).
2. Open document → editor (no field chips; values are text now) → autosave.
3. Action bar: Download PDF · Download Word · Copy as text · Show in portal toggle · Delete.
4. "Add document" → pick template → generated with current field values.

## Business rules
1. PDF/DOCX: A4, header with logo (or company-name text mark, D-038) and brand colour rule,
   footer with company contact and page numbers; file name `<client>-<title>.pdf`.
2. Copy as text writes both text/plain and text/html to the clipboard.
3. Locked documents (accepted agreements): read-only; export still allowed.
4. Missing markers render highlighted in editor, plain `[Label]` in exports.
5. Each export logs `document.exported` with format.

## Edge cases and failures
- Clipboard API blocked → fallback dialog with selectable text.
- Tables wider than page → columns shrink proportionally.
- Images: not supported in documents v1 (only logo in header). (**Proposed, not confirmed — Q-017**.)

## Notifications
None.

## Data
client_document, settings, activity_log.

## Developer notes
`lib/render/to-pdfmake.ts`, `to-docx.ts`, `to-text.ts`, `to-html.ts` — pure converters from Tiptap
JSON, each with unit + snapshot tests. pdfmake default Roboto font; verify ₹ glyph, else embed Noto Sans.

## Acceptance criteria
- Given a filled welcome document with headings, list, table and links, the PDF and DOCX show the same
  structure, branded header, footer with page numbers, and working links.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F10-01 | happy | Edit, reload | Changes saved |
| TC-F10-02 | happy | PDF export | Structure, branding, page numbers |
| TC-F10-03 | happy | DOCX opens in Word & Google Docs | Structure preserved |
| TC-F10-04 | happy | Copy as text into Gmail | Rich formatting kept |
| TC-F10-05 | edge | Locked doc | Read-only, export works |
| TC-F10-06 | permission | Export route without session | 401 |
| TC-F10-07 | unit | Converters on fixture JSON | Snapshot match |

## UAT script (client)
Open the test client's welcome document, change a sentence, download PDF and Word, and check both
show your change and your company name at the top.
