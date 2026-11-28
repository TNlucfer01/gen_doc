# Server Actions and Route Handlers
Every action: Zod-validate → check founder session (or portal cookie) → DAL → revalidate.
Result shape: `{ ok: true, data }` or `{ ok: false, error: { code, message, fieldErrors? } }`.
Error codes: UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, VALIDATION, CONFLICT (locked doc), RATE_LIMITED.

## Founder Server Actions (`src/server/actions`)
| Action | Input | Effect | Feature |
|---|---|---|---|
| settings.update | company fields, logo file ≤ 200 KB, colour | update settings | F-11 |
| fields.create / update / archive / reorder | key, label, type, required, default | field_definition CRUD (system fields: label only) | F-09 |
| templates.create / update / archive / reorder / duplicate | name, kind, content JSON, flags | template CRUD | F-09 |
| checklistTemplate.save | ordered items | replace checklist template | F-08 |
| timelineTemplate.save | ordered items | replace timeline template | F-12 |
| clients.create | field values, said_yes_at, start_date | one transaction: client + PIN + filled docs (auto_create templates) + checklist + timeline + activity; returns PIN once | F-01 |
| clients.update | field values | updates fields; does NOT re-render docs (D-015); optional "re-fill missing markers" (Q-013) | F-01 |
| clients.setStatus | status | onboarding / active / archived; archiving offers to disable portal | F-01 |
| clients.delete | id + typed client name to confirm | permanent delete | F-01 |
| clients.duplicate | id | new client with same field values except name/dates; fresh docs and PIN | F-17 |
| clients.resetPin | id | new PIN returned once; clears lock | F-05 |
| clients.setPortalEnabled | bool | | F-05 |
| documents.create | client_id, template_id | add another doc from a template | F-10 |
| documents.update | id, title, content | CONFLICT if locked | F-10 |
| documents.setShowInPortal | id, bool | | F-05 |
| documents.delete | id | refused if locked | F-10 |
| checklist.toggle | item id, done | sets done_at / done_by | F-08 |
| checklist.add / remove / edit | per-client item | client-specific tweaks | F-08 |
| timeline.save | client_id, items | | F-12 |

## Founder Route Handlers
| Method and path | Returns | Feature |
|---|---|---|
| GET /api/documents/[id]/pdf | application/pdf (branded) | F-10 |
| GET /api/documents/[id]/docx | .docx | F-10 |
| GET, POST /api/auth/[...all] | Better Auth | F-13 |
"Copy as text" runs in the browser: the page receives plain text + HTML for the document.

## Portal (`/p/[token]`)
| Action / route | Input | Effect | Feature |
|---|---|---|---|
| portal.verifyPin (action) | token, pin | 5 fails → 15 min lock; success sets signed httpOnly cookie scoped to `/p/<token>`, 7 days | F-05 |
| GET /p/[token] (page) | cookie | branded portal: intro, timeline, documents with show_in_portal | F-05 |
| GET /p/[token]/documents/[id] (page) | cookie | read-only document | F-05 |
| GET /p/[token]/documents/[id]/pdf | cookie | PDF, only if shown | F-05 |
| portal.acceptAgreement (action) | token, document id, typed_name, agree = true | only for kind=agreement, shown, unlocked: store acceptance (IP, UA, sha256), lock doc, tick linked checklist item, log activity | F-02 |
Unknown or disabled token → generic 404 (doesn't reveal whether a token exists).
