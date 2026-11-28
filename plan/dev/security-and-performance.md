# Security and performance

## Auth and sessions
- Founders: Google OAuth via Better Auth; allow-list `ALLOWED_EMAILS` enforced at user creation and
  on every session read (D-021). Session cookie httpOnly, Secure, SameSite=Lax (library default).
- Clients: no accounts (D-003). Portal = unguessable 256-bit token + 6-digit PIN (D-018). PIN
  hashed with scrypt; 5 wrong tries → 15-minute lock per client; PIN shown to founders only at
  creation/reset. Portal cookie signed with `PORTAL_COOKIE_SECRET`, scoped to that portal's path.
  (PIN length / lock values: **Proposed, not confirmed (Q-014)**.)

## Role-permission matrix
| Action | Founder | Client (portal, PIN ok) | Anyone |
|---|---|---|---|
| Manage settings, fields, templates | ✅ | ❌ | ❌ |
| Create / edit / archive / delete clients | ✅ | ❌ | ❌ |
| Edit documents (unlocked) | ✅ | ❌ | ❌ |
| View documents marked show_in_portal | ✅ | ✅ own only | ❌ |
| Accept agreement | ❌ | ✅ own, once | ❌ |
| View timeline | ✅ | ✅ own | ❌ |

## Validation
- Zod schemas shared by form and action.
- Tiptap JSON validated against the allowed node/mark list before saving (blocks injected nodes).
  Rendering uses Tiptap's HTML generator; no `dangerouslySetInnerHTML` on raw input.
- Logo: MIME sniffed, ≤ 200 KB, PNG/JPG only (**Proposed (Q-014)**; SVG rejected to avoid script).

## OWASP Top 10 (2025) checklist
- Broken access control: DAL checks every call; portal queries always filter by the token's client.
- Cryptographic failures: HTTPS only, HSTS, hashed PINs, signed cookies.
- Injection: Drizzle parameterised queries; no raw SQL built from input.
- Insecure design: snapshot documents; accepted agreements locked with a content hash.
- Security misconfiguration: security headers + CSP; no secrets in the client bundle.
- Vulnerable components: Dependabot, lockfile, `npm audit --audit-level=high` in CI.
- Authentication failures: OAuth only for founders; PIN rate limit.
- Software/data integrity: deploys only from CI on protected main / tags.
- Logging and monitoring: activity_log + Sentry; no PII or secrets in logs.
- SSRF: no server-side fetching of user-provided URLs.

## Privacy (India DPDP Act, D-035)
Minimal PII; privacy note in portal footer (A-12); a deletion request = permanent client delete.
Neon region: **Proposed: AWS Singapore (ap-southeast-1), closest to India (Q-015)**.

## Performance budgets
- Founder pages: server response < 800 ms when warm. Neon scales to zero after 5 minutes idle, so
  the first request after a pause may take ~1 s longer; accepted (D-042).
- Portal: LCP < 2.5 s on mobile 4G; ≤ 100 KB JS on portal routes (mostly Server Components).
- PDF/DOCX generation < 3 s for a 10-page document.
- Load: 2 users, ~1 new client/month, a few portal views. Bandwidth far below 1 GB/month (Netlify
  credits, 05-research.md).
