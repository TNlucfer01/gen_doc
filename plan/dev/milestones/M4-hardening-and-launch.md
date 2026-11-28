# M4 · Hardening and launch (+ Should features if time)
Dates: Fri 2026-12-11 – Sat 2026-12-12 | Features: F-16, F-17 (Should) | Needs: A-11, A-12
Client demo: onboard a real (or realistic) first client end to end in under an hour.

## Tasks (in order)
- [ ] T-M4-01 · Accessibility pass (axe in Playwright on login, dashboard, client page, portal) and fix issues. Refs: qa/test-strategy.md. Done when: no serious/critical axe violations.
- [ ] T-M4-02 · Lighthouse mobile on portal: LCP < 2.5 s, performance ≥ 90. Refs: dev/security-and-performance.md. Done when: report saved in CI artifact.
- [ ] T-M4-03 · Security review against OWASP checklist + `npm audit` clean + test that every Server Action rejects without session/portal cookie. Done when: checklist ticked in PR.
- [ ] T-M4-04 · Privacy note (A-12) and final starter Agreement text reviewed by founders (A-11). Done when: both approved (D-xxx).
- [ ] T-M4-05 · Launch checklist (production/launch-checklist.md) completed; backup restore re-tested. Done when: all items ticked.
- [ ] T-M4-06 · (Should) Activity tab. Refs: F-16. Done when: TC-F16-01..02 pass. If not done by 12 Dec noon → move to v2 backlog (D-xxx).
- [ ] T-M4-07 · (Should) Duplicate client. Refs: F-17. Done when: TC-F17-01..02 pass. Same cut rule.
- [ ] T-M4-08 · Release `v1.0.0`, CHANGELOG, tag. Done when: production live; founders sign off v1 (D-xxx).

## Milestone is done when
Must features all pass their TCs in CI; launch checklist done; founders complete final UAT and sign
off; Should features either shipped or explicitly moved to v2 with a decision.
