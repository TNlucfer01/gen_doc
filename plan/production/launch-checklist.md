# Launch checklist (v1.0.0, target Sat 2026-12-12)

## Before launch
- [ ] All Must features pass their TCs in CI; no open S1/S2 bugs
- [ ] Regression checklist passes on production
- [ ] Starter Agreement and all templates reviewed by founders (A-11); company settings filled (placeholder logo ok, D-038)
- [ ] Privacy note in portal footer approved (A-12)
- [ ] Google booking page created and default booking link set (A-10)
- [ ] `ALLOWED_EMAILS` contains exactly the two founders; Google OAuth test users set
- [ ] Production env vars set in Netlify; secrets not in repo (secret scanning clean)
- [ ] Nightly backup ran in the last 24 h; test restore done this week
- [ ] Sentry receiving events; alert email to both founders
- [ ] Security headers verified; `npm audit` clean (high)
- [ ] axe and Lighthouse checks pass (T-M4-01/02)
- [ ] Netlify credit usage checked (enough for the month)
- [ ] Portal and founder pages send `noindex`

## Launch day
1. Tag `v1.0.0` → watch CI, migration and Netlify deploy.
2. Run regression checklist on production.
3. Run the full first-hour UAT with a realistic test client; delete it after.
4. Founders sign off v1 (D-xxx).

## Rollback plan
Republish previous Netlify deploy; if a migration caused data issues, restore last backup to a new
Neon branch, verify, then switch `DATABASE_URL` (runbook).

## After launch (first week)
- Check Sentry daily; check Netlify credits and Neon usage weekly.
- Onboard the first real client with the app; note friction → v2 backlog.
