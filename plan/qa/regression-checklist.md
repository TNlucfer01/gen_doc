# Regression checklist (run before every release tag)
Takes about 10 minutes on production after deploy (or on the deploy preview before tagging).

1. Sign in with a founder Google account → dashboard loads. Sign out.
2. Sign in with a non-allowed Google account → refused.
3. Create a test client (all fields) → PIN shown; documents, checklist, timeline present.
4. Open the Welcome Document → edit a word → reload → change kept.
5. Download PDF and Word of the Welcome Document → open both; branding, links, ₹ correct.
6. Copy as text → paste into Gmail draft → formatting and links kept.
7. Tick a first-hour checklist item → progress bar and dashboard update.
8. Open portal on a phone → wrong PIN once → right PIN → only shown documents visible.
9. Accept the agreement in the portal → founder page shows badge; agreement read-only.
10. Archive the test client with portal off → portal link shows "not available".
11. Check Sentry has no new errors from this run; delete the test client permanently.
