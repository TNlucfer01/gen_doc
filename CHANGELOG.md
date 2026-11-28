# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Next.js 16.4.6 App Router starter with React 19.3.1, Tailwind CSS 4.3.5, TypeScript 5.9.3 (`strict` + `noUncheckedIndexedAccess`), Node 24 (`.nvmrc`), and `.npmrc` (`save-exact=true`).
- Repository governance: `CODEOWNERS`, PR template, Dependabot config (`npm` + `github-actions`), CI workflow, release tag migration/deploy workflow, and encrypted nightly backup workflow.
- Drizzle ORM + `@neondatabase/serverless` (`neon-http` + WebSocket `Pool` transaction helper) and initial Better Auth schema migration (`drizzle/0000_lying_epoch.sql`).
- ESLint flat config, Prettier, Husky, and `lint-staged` pre-commit hooks.
- Vitest + Testing Library and Playwright E2E test setup.
- Better Auth Google OAuth integration, `ALLOWED_EMAILS` user/session allow-list enforcement, `/login`, sign-out, and `(app)` route protection.
- PII-redacting structured JSON logger and Sentry client/server/edge instrumentation.
- Security headers + Content Security Policy in `next.config.ts` and `.env.example`.
