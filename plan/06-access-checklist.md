# Access and requirements checklist
Never write secrets here. Record only status and where a secret is stored.
Cost: all items must be free (D-007). Specific providers fixed in Phase 5 (stack).

| ID | Item | Why (features) | Needed by | Cost | Provided by | Status |
|----|------|----------------|-----------|------|-------------|--------|
| A-01 | GitHub repository (public, D-045) + Actions CI | all; CI per engineering practices | Before work starts | Free | Founder (developer) | In progress (`TNlucfer01/gen_doc` public; awaiting branch protection + secret scanning) |
| A-02 | Hosting account (free tier, provider per Phase 5) | all; D-031 free subdomain | M1 | Free tier | Founder | Needed |
| A-03 | Database (free tier, provider per Phase 5) | all data | M1 | Free tier | Founder | Needed |
| A-04 | Google Cloud project + OAuth client (consent screen, redirect URIs) | F-13 Google sign-in | M1 | Free | Founder | Needed (no GCP account yet; founder to create, free) |
| A-05 | The two founders' Google emails for the allow-list | F-13 (D-021) | M1 | — | Founders | Needed |
| A-06 | Error monitoring (free tier) | runbook, logging | M1 | Free tier | Founder | Needed |
| A-07 | File storage for logo (may be DB/host storage) | F-11 branding | M2 | Free | Founder | Needed |
| A-08 | Company name, logo file, brand colour, address/contact | F-11, PDFs, portal | M2 | — | Founders | Pending (logo: placeholder per D-038) |
| A-09 | Invoice details: GSTIN (if registered), bank/UPI details, invoice number format | F-03 invoice template | M2 | — | Founders | Needed (entered in app settings, not here) |
| A-10 | Google Calendar appointment booking page URL | F-04, F-06 (D-024) | M3 | Free (personal account) | Founders | Needed |
| A-11 | Review of starter Agreement text (scope, fees, IP, payment terms) | F-02, D-036 | Before launch | — | Founders (lawyer optional) | Needed |
| A-12 | Privacy note text for portal (DPDP) | D-035 | Before launch | — | Claude drafts, founders approve | Needed |
| A-13 | Test data: one fake client (name, email, phone) + a phone for portal testing | QA, UAT | M2 | — | Founders | Needed |
| A-14 | Custom domain | later (D-031) | Not in v1 | — | — | Not needed |
| A-15 | Email/SMS/WhatsApp provider | v2 (D-034) | Not in v1 | — | — | Not needed |
| A-16 | Payment gateway | no online payments (D-023) | Not in v1 | — | — | Not needed |

## Lead times
- A-04 Google OAuth: an app in "Testing" mode works immediately for listed test users (fits two
  founders); verification not needed for v1. Confirm in Phase 5 from Google docs.
- No KYC / DLT / app-store items in v1 (no payments, no SMS).

Secrets (OAuth client secret, DB URL, session secret) live in `.env.local` (gitignored) locally
and in the host's environment settings in production.
