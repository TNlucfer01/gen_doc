# Runbook

## Monitoring and alerts
- Sentry (Q-010): errors emailed to both founders.
- Optional free uptime monitor pinging the login page (Q-010).
- Netlify dashboard: credits used (300/month; 15 per production deploy) — check weekly.
- Neon console: storage (1 GB), compute hours (100 CU-h/month) — check monthly.

## Logs
Netlify Functions logs (server); Sentry for stack traces. Logs never contain PINs, tokens or client
details beyond IDs.

## Backup
- Nightly GitHub Actions job: `pg_dump --format=custom` of production → encrypted with `age` (public
  key in GitHub secrets) → uploaded as workflow artifact, kept 30 days. Private key kept offline by
  the founders (password manager).
- Neon's own restore window (up to 1 day on free) helps for very recent mistakes.

## Restore (test monthly, and before launch)
1. Download the artifact, decrypt with the private key.
2. Create a new Neon branch or local Postgres; `pg_restore --clean --no-owner`.
3. Verify counts (clients, documents); for real recovery, point `DATABASE_URL` in Netlify to the
   restored branch and redeploy.

## Incident response
| Symptom | First checks | Fix |
|---|---|---|
| Site shows Netlify "paused" | Credits exhausted | Wait for cycle, or upgrade temporarily; reduce deploys |
| Login fails | Google OAuth redirect URI, `BETTER_AUTH_URL`, `ALLOWED_EMAILS` | Correct env/OAuth config, redeploy |
| 500 errors | Sentry stack trace; Neon status | Roll back deploy; fix forward |
| Client can't open portal | Portal enabled? PIN locked? | Reset PIN / enable portal |
| Suspected data leak | Disable affected portals; rotate `PORTAL_COOKIE_SECRET`, `BETTER_AUTH_SECRET` | Investigate activity_log; inform affected clients (DPDP) |
S1 incidents: fix immediately, write a short note in CHANGELOG/issue afterwards.

## Routine maintenance
- Weekly: merge Dependabot PRs after green CI.
- Monthly: restore test; check free-tier usage; review open Q-/v2 backlog.
- Every release: regression checklist.

## Cost tracking
Expected cost ₹0/month (D-007). Watch: Netlify credits, Neon CU-hours. If a limit is hit, log a D-xxx
before paying for anything.

## Who to call
Founder (developer) for anything technical; co-founder as backup for portal/PIN resets via the app.
