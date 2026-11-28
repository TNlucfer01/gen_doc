# Governance

## Who approves what (D-009)
| Area | Approver |
|---|---|
| Scope, priorities, timeline | Both founders |
| Template wording, agreement text, privacy note | Both founders |
| Technical choices within dev/engineering-practices.md | Founder (developer); new libraries need a D-xxx |
| Milestone sign-off | Both founders (the non-developer founder runs UAT) |

## Milestone sign-off
At the end of each milestone: demo on production → co-founder runs that milestone's UAT scripts
(user/uat-plan.md) → issues logged → sign-off recorded as a D-xxx with date in 03-decisions.md.

## Change requests
New idea or change → add Q-xxx in 04-open-questions.md → note impact on scope and dates (which
milestone, what gets cut) → both founders approve → log D-xxx → update affected plan files →
then code. During the 2-week build, new Musts must replace an existing Must or wait for v2.

## Communication cadence
- Daily: 10-minute check-in between founders (what's done, blocked, next) — update 00-INDEX build status.
- End of each milestone: demo + sign-off.
- Task board: the milestone files' checkboxes (or a GitHub Project mirroring T- IDs).
