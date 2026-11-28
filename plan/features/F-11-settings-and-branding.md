# F-11 · Settings and branding
Priority: Must | Milestone: M2 | Status: Confirmed | Decisions: D-025, D-038 | Open: Q-014

## Summary (PM)
One settings page for company name, logo (placeholder text mark until a real logo exists), brand
colour, contact details, address and default booking link. Used on PDFs, Word files and the portal.

## User stories
- As a founder, I want every document and the portal to carry my company's look.

## Roles and permissions
Founders only.

## Flow
Settings → Company: edit fields, upload logo (PNG/JPG ≤ 200 KB) or remove it, pick colour, save.
Live preview of a PDF header and portal header.

## Business rules
1. No logo → text mark: company name in brand colour (D-038).
2. Colour must be a valid hex with sufficient contrast on white (warn if contrast < 4.5:1 for text).
3. Changes apply to future exports and the portal immediately; stored documents' content is not changed.

## Edge cases and failures
- Logo too big / wrong type → error with size/type hint.

## Notifications
None.

## Data
settings.

## Developer notes
Logo stored as data URL in settings (≤ 200 KB, avoids separate storage A-07).

## Acceptance criteria
- Given no logo, PDFs and portal show the company name as a coloured text mark; after uploading a
  logo, both show it.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F11-01 | happy | Change name/colour | PDF + portal updated |
| TC-F11-02 | negative | Upload 1 MB PNG | Refused |
| TC-F11-03 | edge | Low-contrast colour | Warning |

## UAT script (client)
Set your company name and colour, export any PDF and open the portal to check both.
