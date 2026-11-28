# Traceability

| Feature | Priority | Milestone | Decisions | Data | API | Tasks | Tests | UAT |
|---|---|---|---|---|---|---|---|---|
| F-01 Clients | Must | M2 | D-002, D-014, D-015, D-027 | client, client_document, client_checklist_item, client_timeline_item | clients.create/update/setStatus/delete | T-M2-10, T-M2-11 | TC-F01-01..07 | F-01 UAT (M2) |
| F-02 Agreement + accept | Must | M2/M3 | D-001, D-022, D-036 | client_document.locked_at, agreement_acceptance | portal.acceptAgreement | T-M2-08, T-M3-06 | TC-F02-01..07 | F-02 UAT (M3) |
| F-03 Invoice | Must | M2 | D-023, D-036 | client_document | documents.*, /api/documents/[id]/pdf | T-M2-08, T-M2-13 | TC-F03-01..03 | F-03 UAT (M2) |
| F-04 Welcome Document | Must | M2 | D-001, D-024, D-036 | client_document, client_timeline_item | documents.*, exports | T-M2-08, T-M2-09, T-M2-13 | TC-F04-01..03 | F-04 UAT (M2) |
| F-05 Client portal | Must | M3 | D-004, D-018, D-019, D-022, D-025, D-026, D-030 | client (token, PIN), client_document.show_in_portal | portal.verifyPin, /p/[token]/*, clients.resetPin/setPortalEnabled, documents.setShowInPortal | T-M3-04, T-M3-05 | TC-F05-01..07 | F-05 UAT (M3) |
| F-06 Strategy call | Must | M2 | D-001, D-024, D-030, D-036 | client_document | documents.* | T-M2-08, T-M2-14 | TC-F06-01..04 | F-06 UAT (M2) |
| F-07 First-week docs | Must | M2/M3 | D-019, D-032, D-036 | client_document | documents.create, setShowInPortal | T-M2-08, T-M2-14, T-M3-05 | TC-F07-01..03 | F-07 UAT (M3) |
| F-08 Checklist + timer | Must | M3 | D-017, D-020, D-034, D-036 | checklist_template_item, client_checklist_item | checklistTemplate.save, checklist.* | T-M2-08, T-M3-01, T-M3-02 | TC-F08-01..05 | F-08 UAT (M3) |
| F-09 Template editor & fields | Must | M2 | D-005, D-013, D-014, D-015, D-036 | field_definition, template | fields.*, templates.* | T-M2-05..09 | TC-F09-01..06 | F-09 UAT (M2) |
| F-10 Editing & export | Must | M2 | D-005, D-013, D-015, D-016, D-025, D-030 | client_document, settings | documents.*, /api/documents/[id]/pdf, /docx | T-M2-12, T-M2-13 | TC-F10-01..07 | F-10 UAT (M2) |
| F-11 Settings & branding | Must | M2 | D-025, D-038 | settings | settings.update | T-M2-04 | TC-F11-01..03 | F-11 UAT (M2) |
| F-12 Timeline | Must | M3 | D-029 | timeline_template_item, client_timeline_item | timelineTemplate.save, timeline.save | T-M2-08, T-M3-03 | TC-F12-01..03 | F-12 UAT (M3) |
| F-13 Login | Must | M1 | D-003, D-021 | Better Auth tables | /api/auth/[...all] | T-M1-07 | TC-F13-01..04 | F-13 UAT (M1) |
| F-14 Dashboard | Must | M3 | D-020, D-033 | client, client_checklist_item (+marker), agreement_acceptance | DAL query (page) | T-M3-01, T-M3-07 | TC-F14-01..04 | F-14 UAT (M3) |
| F-15 Search | Must | M3 | D-033 | client | DAL query (page) | T-M3-08 | TC-F15-01..03 | F-15 UAT (M3) |
| F-16 Activity history | Should | M4 | D-033 | activity_log | logActivity (DAL) | T-M2-02, T-M4-06 | TC-F16-01..02 | F-16 UAT (M4) |
| F-17 Duplicate client | Should | M4 | D-033 | client | clients.duplicate / create | T-M4-07 | TC-F17-01..02 | F-17 UAT (M4) |

Engineering practices → M1 setup tasks: project & versions T-M1-01; repo/branch protection/Dependabot
T-M1-02; DB & migrations T-M1-03; lint/format/types/hooks T-M1-04; test tools T-M1-05; CI T-M1-06;
auth T-M1-07; error tracking/logging T-M1-08; security headers & env T-M1-09; deploy T-M1-10;
backups T-M1-11; README/CHANGELOG T-M1-12. Left out by decision: staging env & load tests (D-042).
