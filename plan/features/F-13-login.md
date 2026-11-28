# F-13 · Login (Google, two allowed emails)
Priority: Must | Milestone: M1 | Status: Confirmed | Decisions: D-003, D-021 | Open: none

## Summary (PM)
Founders sign in with Google. Only the emails in `ALLOWED_EMAILS` (the two founders, A-05) can get
in. Everything except `/p/*` and `/login` requires a session.

## User stories
- As a founder, I want to sign in with my Google account without another password.

## Roles and permissions
Allowed emails: full access. Any other Google account: refused.

## Flow
1. Visit any founder page → redirect to /login → "Continue with Google".
2. Google consent → back to app → if allowed, dashboard; else "This account isn't allowed" page.
3. Sign out from the user menu.

## Business rules
1. Allow-list checked at user creation (DB hook) and on every session read.
2. Sessions per Better Auth defaults (refreshed on use).
3. Google OAuth app stays in "Testing" mode with the two founders as test users (A-04).

## Edge cases and failures
- Founder removed from ALLOWED_EMAILS → next request signs them out.
- Google error / cancel → back to /login with a message.

## Notifications
None.

## Data
user, session, account, verification (Better Auth).

## Developer notes
`src/server/auth.ts`, `app/api/auth/[...all]/route.ts`; route protection for `(app)` routes plus
DAL re-checks (defence in depth).

## Acceptance criteria
- Given an allowed email, sign-in lands on the dashboard; given any other email, access is refused and
  no user row is created.

## Test cases (QA)
| ID | Type | Steps | Expected |
|---|---|---|---|
| TC-F13-01 | happy | Allowed account sign-in | Dashboard |
| TC-F13-02 | negative | Other Google account | Refused, no user row |
| TC-F13-03 | permission | Open /clients without session | Redirect to /login |
| TC-F13-04 | edge | Remove email from env | Signed out on next request |

## UAT script (client)
Both founders sign in with Google; try a third Google account and confirm it's refused.
