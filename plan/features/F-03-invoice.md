# F-03 · Deposit invoice
Priority: Must | Milestone: M2 | Status: Confirmed | Decisions: D-023, D-036 | Open: none

## Summary (PM)
The deposit invoice is an ordinary editable template (kind `invoice`) with fields like amount, GST,
bank/UPI details and invoice number. Founders export it to PDF, show it in the portal, and tick
"Confirm the deposit is paid" manually.

## User stories
- As a founder, I want a ready invoice with the client's details so I can send it within minutes.

## Roles and permissions
Founder: create/edit/export/show. Client: view/download when shown.

## Flow
1. Invoice document auto-created with fields filled (client name, project, `deposit_amount`,
   `invoice_number`, `invoice_date`, bank/UPI text from settings fields).
2. Founder checks the numbers, edits if needed, exports PDF or shows in portal.
3. When money arrives, founder ticks "Confirm the deposit is paid" in the checklist.

## Business rules
1. Invoice number is a normal field typed by the founder (no auto-numbering, D-023).
2. Amounts are text in the document; `currency_inr` fields format as ₹1,23,456.
3. GST lines are part of the template text; the founder edits if not GST-registered.

## Edge cases and failures
- Amount field missing → `[Deposit amount]` marker; client page warns.
- ₹ symbol must render in PDF (font check, TC-F03-02).

## Notifications
None.

## Data
client_document (kind invoice), field values.

## Developer notes
Starter invoice template in seed (D-036) with a 2-column table: description / amount. Uses table
support in the PDF/DOCX converters.

## Acceptance criteria
- Given a client with deposit amount 25000, the invoice shows ₹25,000 in the editor, PDF and DOCX.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F03-01 | happy | Create client with amount; export PDF | Values and table correct |
| TC-F03-02 | edge | ₹ in PDF and DOCX | Symbol renders (no tofu box) |
| TC-F03-03 | edge | No amount | Marker shown; banner warns |

## UAT script (client)
Create a client with deposit ₹25,000, open the invoice, download the PDF and check name, amount and
bank details look right.
