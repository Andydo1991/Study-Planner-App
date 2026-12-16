# 21 — Master Implementation Guide

- **Purpose**: Serve as the step-by-step operations manual for building Study Planner layer by layer in the exact milestone order.
- **Audience**: Developers and AI coding agents.
- **Prerequisites**: [03-ARCHITECTURE.md](03-ARCHITECTURE.md), [04-FOLDER-STRUCTURE.md](04-FOLDER-STRUCTURE.md), [20-DEV-ENVIRONMENT-SETUP.md](20-DEV-ENVIRONMENT-SETUP.md)
- **Related Docs**: [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md) · [31-MILESTONE-PROMPTS.md](31-MILESTONE-PROMPTS.md)

---

## Layer 1: Tooling & Skeleton (`M0`)

- **Read**: `04-FOLDER-STRUCTURE.md`, `12-BUILD-PACKAGING-CI.md`, `22-CODING-STANDARDS.md`.
- **Create**: `package.json`, `tsconfig.json` (strict), `electron.vite.config.ts`, `eslint.config.mjs`, `.prettierrc`, `vitest.config.ts`, `scripts/check-boundaries.mjs`.
- **Rules**: Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`); ESLint enforces `src/core/` cannot import `electron` or `react`.
- **Commands**: `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm check:boundaries`.
- **Expected Result**: All checks pass with 0 errors; `electron-vite dev` opens a blank placeholder window.

## Layer 2: Database, Migrations & Core Services (`M1`)

- **Read**: `05-DATA-MODEL.md`, `07-FEATURE-SPECS.md`, `08-SCHEDULER-NOTIFICATIONS.md` §3.
- **Create**: `migrations/0001_initial.sql`, `src/main/db/connection.ts`, `src/main/db/migrator.ts`, `src/main/db/sqliteRepositories.ts`, `src/core/timetable/`, `src/core/grades/`, `src/core/scheduler/`, `src/core/services/*`.
- **Rules**: Every timestamp stored as ISO-8601 UTC; `better-sqlite3` runs in WAL mode with `foreign_keys = ON`.
- **Commands**: `pnpm test tests/unit tests/integration/migrations.test.ts`.
- **Expected Result**: All core unit tests (Week A/B, 45-pt grades, pure scheduler, migrations) pass.

## Layer 3: Typed IPC, Preload & App Shell (`M2`)

- **Read**: `03-ARCHITECTURE.md`, `06-IPC-API-CONTRACT.md`, `14-SECURITY-PRIVACY.md`.
- **Create**: `src/shared/types/*`, `src/shared/schemas/*`, `src/preload/index.ts`, `src/main/ipc/*`, `src/main/app/*`, `src/main/logger/*`, `src/renderer/app/*`.
- **Rules**: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, strict CSP, `zod` validation on every IPC handler.
- **Commands**: `pnpm test`, `pnpm build`.
- **Expected Result**: App launches with single-instance lock, rotating local logger, and navigable sidebar shell.

## Layer 4: Feature Modules (`M3`)

- **Read**: `07-FEATURE-SPECS.md`, `11-UI-LAYER-AND-THEMING.md`, `23-MINIMAL-UI-GUIDE.md`.
- **Create**: `src/renderer/theme/*`, `src/renderer/ui/*`, `src/renderer/store/*`, `src/renderer/features/*` (Today, Timetable, Homework, Exams, Grades, Focus, IB Tracker, Search, Onboarding).
- **Rules**: UI primitives use CSS tokens only; feature JSX delegates all data operations to hooks/stores.
- **Commands**: `pnpm lint`, `pnpm typecheck`, `pnpm test`.
- **Expected Result**: All 8 modules + Onboarding work end-to-end against local SQLite.

## Layer 5: Internationalization (`M4`)

- **Read**: `09-I18N.md`.
- **Create**: `src/shared/i18n/*`, `src/locales/{en,vi,zh-CN}/*.json`, `scripts/check-i18n-parity.mjs`.
- **Rules**: Zero hardcoded UI/dialog/notification strings; `Intl` formatting for dates/numbers/relative time.
- **Commands**: `pnpm check:i18n`, `pnpm test`.
- **Expected Result**: Live switching between `en`, `vi`, `zh-CN` without restart; 100% key parity.

## Layer 6: Scheduler, Tray, Autostart & Notifications (`M5`)

- **Read**: `08-SCHEDULER-NOTIFICATIONS.md`.
- **Create**: `src/main/scheduler/schedulerRunner.ts`, `src/main/tray/trayManager.ts`, `src/main/autostart/autostartManager.ts`, `src/main/notifications/nativeNotifier.ts`.
- **Rules**: `app.setAppUserModelId('com.studyplanner.app')` on Windows; Linux no-tray safe fallback; `notification_log` `dedupe_key` prevents duplicates.
- **Commands**: `pnpm test`, manual OS notification & tray verification.
- **Expected Result**: Background reminders fire reliably, sleep/wake catch-up groups into 1 notification, tray menu translates live.

## Layer 7: Settings, Backup/Restore & Recovery (`M6`)

- **Read**: `10-SETTINGS-SPEC.md`, `05-DATA-MODEL.md` §5.
- **Create**: `src/renderer/features/settings/*`, `src/main/db/backup.ts`, `src/main/db/recovery.ts`.
- **Rules**: All 9 settings groups apply immediately; corrupt DB is quarantined before recovery UI appears.
- **Commands**: `pnpm test tests/integration/backupRecovery.test.ts`.
- **Expected Result**: JSON export/import round-trips cleanly; corrupt DB triggers recovery screen.

## Layer 8: Packaging & CI (`M7`) & QA Hardening (`M8`)

- **Read**: `12-BUILD-PACKAGING-CI.md`, `24-BUILD-AND-RELEASE-GUIDE.md`, `32-QA-CHECKLISTS.md`.
- **Create**: `electron-builder.yml`, `scripts/verify-arch.mjs`, `scripts/check-offline.mjs`, `.github/workflows/*.yml`.
- **Commands**: `pnpm build`, `pnpm check:offline`, `node scripts/verify-arch.mjs`.
- **Expected Result**: All 6 installer artifacts built, arch-verified, and passing offline QA checklists.
