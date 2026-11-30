# Open questions

## Q-001 · What is step 1 of the onboarding procedure?
Blocking: yes | Owner: client | Asked: 2026-11-28 | Status: answered as D-001

## Q-002 · Full contents of the 4 template tabs (fields tables + body text)
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered — client has no templates yet; starter templates drafted by Claude (D-005, D-036)

## Q-003 · What tool is the client portal?
Blocking: yes (F-05) | Owner: client | Asked: 2026-11-28 | Status: answered as D-004

## Q-004 · E-signature tool, or should the software handle signing?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-022

## Q-005 · Invoicing tool / payment gateway, if any
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-023

## Q-006 · Does a free personal Google account support an appointment booking page (limits)?
Blocking: no | Owner: Claude (research, Phase 3) | Asked: 2026-11-28 | Status: answered (yes, personal accounts supported; see 05-research.md)

## Q-007 · Ship ready-made starter templates + default checklist with the app?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-036

## Q-008 · Competitor features not in plan: intake questionnaire, proposals, reports — include / later / skip?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-037

## Q-009 · Confirm Netlify free plan terms allow commercial use
Blocking: no (blocks deploy in M1 only) | Owner: Claude/founder at T-M1 setup | Asked: 2026-11-28 | Status: answered — commercial use allowed (05-research.md); credit limit noted as risk

## Q-010 · Use Sentry free plan for error tracking (and an optional free uptime monitor)?
Blocking: no (M1 task T-M1-08) | Owner: founder | Asked: 2026-11-28 | Status: answered as D-043 (proposal accepted) 

## Q-011 · Show all dates/times in IST (Asia/Kolkata)?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-043 (proposal accepted) 

## Q-012 · OK with solo merges on green CI when co-founder can't review (D-041)?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-043 (proposal accepted) 

## Q-013 · After editing a client's field values, offer "re-fill still-missing markers" in their documents?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-043 (proposal accepted) 

## Q-014 · Portal PIN 6 digits, 5 tries → 15 min lock, cookie 7 days; logo PNG/JPG only?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-043 (proposal accepted) 

## Q-015 · Neon region Singapore (closest to India)?
Blocking: no (needed at T-M1-03) | Owner: client | Asked: 2026-11-28 | Status: answered as D-043 (proposal accepted) 

## Q-016 · Keep the portal PIN out of the welcome document (send it separately)?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-043 (proposal accepted) | Affects: F-04

## Q-017 · No images inside documents in v1 (logo in header only)?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-043 (proposal accepted) | Affects: F-10

## Q-018 · Timeline offsets in calendar days (not working days)?
Blocking: no | Owner: client | Asked: 2026-11-28 | Status: answered as D-043 (proposal accepted) | Affects: F-12

## Q-019 · GitHub Free private repo does not support branch protection/rulesets or repo secret scanning — how should T-M1-02 proceed?
Blocking: yes (T-M1-02) | Owner: founder | Asked: 2026-11-28 | Status: answered as D-045 | Affects: T-M1-02, dev/engineering-practices.md, 06-access-checklist.md
Note: `gh api` on `TNlucfer01/gen_doc` (`private: true`, GitHub Free) returned `403 Upgrade to GitHub Pro or make this repository public to enable this feature` for branch protection and rulesets, and `404 Secret scanning is disabled` (GitHub Secret Protection is paid on private repos; Dependabot vulnerability alerts are free). Answered: repo will be public on GitHub Free; `@TNlucfer01` is solo developer for `CODEOWNERS`.

## Q-020 · Neon CLI (`neon init` / `neon.ts` / `neon deploy`) vs. `DATABASE_URL`-only setup for T-M1-03
Blocking: yes (T-M1-03) | Owner: founder | Asked: 2026-11-28 | Status: provisionally resolved as D-046 (pending founder review) | Affects: T-M1-03, dev/architecture.md, package.json
Note: User pasted Neon's onboarding prompt (`neon init ... --project-id frosty-union-79737764 --branch production --services postgres`, `neon deploy`), which creates `neon.ts`, installs agent tooling, and may add npm dependencies not listed in `dev/architecture.md`. Provisionally proceeding with Option A (`D-046`: `DATABASE_URL` + Drizzle + `@neondatabase/serverless` per `dev/architecture.md`) while awaiting `DATABASE_URL` and founder review.
