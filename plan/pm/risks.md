# Risks

| # | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| R-01 | 2-week deadline with all groups Must, one developer (D-028) | High | High | Build in milestone order so templates→documents ship first; Should items (F-16, F-17) are the cut line; M4 cut rule at 12 Dec noon | Founder (dev) |
| R-02 | Editor + PDF/DOCX converters take longer than planned (tables, fonts, ₹) | Medium | High | Converters first in M2 with snapshot tests; limit node types; no images in docs (Q-017) | Founder (dev) |
| R-03 | Netlify free credits run out (15 per prod deploy, 300/month) → site paused | Medium | High | Deploy to production only on release tags; develop locally; monitor credits; fall back to Render if needed | Founder |
| R-04 | Click-to-accept agreement may be weaker evidence than a full e-signature under India's IT Act | Medium | Medium | Record name, time, IP, user agent, content hash; lock doc; founders may get legal advice on the agreement text (A-11); full e-sign in v2 if needed | Founders |
| R-05 | Pre-mortem: no automatic sending → founders still forget to send messages | Medium | Medium | Overdue flags + dashboard in v1; automatic sending + alerts first in v2 (D-034) | Founders |
| R-06 | Pre-mortem: can't see each client's progress | Low (after F-14) | Medium | Dashboard with progress, overdue, badges (F-14) | Founder (dev) |
| R-07 | Free tiers have no durable backups | Medium | High | Nightly encrypted pg_dump via GitHub Actions + tested restore (T-M1-11) | Founder |
| R-08 | Portal link forwarded to the wrong person | Low | Medium | PIN required, sent separately (Q-016); founders can reset PIN or disable portal | Founders |
| R-09 | Neon cold start (~1 s) makes first page feel slow | Medium | Low | Accepted (D-042); show loading states | Founder (dev) |
| R-10 | Free-plan terms or limits change (Netlify, Neon, Google) | Low | Medium | Re-check at each release; note alternatives in 05-research.md | Founder |
| R-11 | Starter template text not legally/commercially right | Medium | Medium | Founders review all starter templates (A-11) before first real client | Founders |
