# 31 — Ready-to-Use Milestone Prompts

- **Purpose**: Provide copy-pasteable prompts for the coding phase, one per milestone (`M0`–`M8`), bridging specification and implementation.
- **Audience**: Project lead / developer driving an AI coding agent.
- **Prerequisites**: [AGENTS.md](../AGENTS.md), [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md)
- **Related Docs**: [21-IMPLEMENTATION-GUIDE.md](21-IMPLEMENTATION-GUIDE.md) · [35-PROGRESS-TRACKER.md](35-PROGRESS-TRACKER.md)

---

## Milestone M0 Prompt — Skeleton, Tooling, and Build Foundation

```text
Read AGENTS.md, docs/04-FOLDER-STRUCTURE.md, docs/12-BUILD-PACKAGING-CI.md, docs/22-CODING-STANDARDS.md, and docs/30-EXECUTION-PLAN.md (M0) first.

Goal: Complete Milestone M0 (T-M0-01 to T-M0-03).
Build:
1. package.json (pnpm, Node 20+ LTS, Electron latest supporting Win 10, electron-vite, React, TypeScript, better-sqlite3, zod, i18next, zustand, vitest, eslint, prettier).
2. Strict tsconfig.json, electron.vite.config.ts, eslint.config.mjs, .prettierrc, vitest.config.ts.
3. scripts/check-boundaries.mjs (verifies src/core/ has zero electron/react/better-sqlite3 imports) and scripts/check-offline.mjs.
4. Minimal placeholder entry points so `pnpm dev` / `pnpm build` compile cleanly.

Do NOT touch: Feature UI, SQLite schema/migrations, scheduler, tray, or installer packaging (M1+).

Acceptance Criteria & Commands:
- Run `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm check:boundaries`, and `pnpm build`.
- Update docs/35-PROGRESS-TRACKER.md for T-M0-01..03.
- Report: what was done, exact command outputs verified, anything not tested, and confirm readiness for M1.
```

---

## Milestone M1 Prompt — Database, Migrations, and Core Domain Logic

```text
Read AGENTS.md, docs/03-ARCHITECTURE.md, docs/05-DATA-MODEL.md, docs/07-FEATURE-SPECS.md, docs/08-SCHEDULER-NOTIFICATIONS.md (§3), and docs/30-EXECUTION-PLAN.md (M1) first.

Goal: Complete Milestone M1 (T-M1-01 to T-M1-08).
Build:
1. migrations/0001_initial.sql and src/main/db/connection.ts (WAL, foreign_keys=ON), migrator.ts (pre-migration backup), sqliteRepositories.ts.
2. Pure core modules in src/core/: timetable (Week A/B rotation), grades (1-7 & 45-pt EE/TOK bonus), scheduler (pure computeDueNotifications with quiet hours, deduplication, catch-up grouping), services (Subject, Task, Exam, Grade, IbCore, Cas, Seed).
3. Comprehensive Vitest suites in tests/unit/ (timetable, tasks, grades, scheduler incl. DST & no-duplicate) and tests/integration/ (migrations).

Do NOT touch: IPC handlers, preload, React UI, tray, or packaging.

Acceptance Criteria & Commands:
- Run `pnpm lint`, `pnpm typecheck`, `pnpm check:boundaries`, and `pnpm test`.
- Update docs/35-PROGRESS-TRACKER.md for T-M1-01..08.
- Report: what was done, exact test counts/results, anything not tested, and confirm readiness for M2.
```

---

## Milestone M2 Prompt — Typed IPC, Preload Bridge, and App Shell

```text
Read AGENTS.md, docs/03-ARCHITECTURE.md, docs/06-IPC-API-CONTRACT.md, docs/11-UI-LAYER-AND-THEMING.md, and docs/14-SECURITY-PRIVACY.md first.

Goal: Complete Milestone M2 (T-M2-01 to T-M2-04).
Build:
1. src/main/app/ (singleInstance.ts, window.ts with contextIsolation=true, nodeIntegration=false, sandbox=true, csp.ts).
2. src/main/logger/rotatingLogger.ts (local userData/logs/).
3. src/shared/schemas/ (zod), src/preload/ (contextBridge window.studyPlanner), src/main/ipc/ handlers delegating to M1 core services.
4. src/renderer/theme/ (tokens.css, light.css, dark.css, fonts.css), src/renderer/ui/ primitives, and src/renderer/app/ (RouterShell, ErrorBoundary).

Do NOT touch: Full feature module screens (M3), i18n JSON population (M4), or tray/scheduler ticker (M5).

Acceptance Criteria & Commands:
- Run `pnpm lint`, `pnpm typecheck`, `pnpm check:boundaries`, `pnpm test`, and `pnpm build`.
- Update docs/35-PROGRESS-TRACKER.md for T-M2-01..04.
- Report: what was done, verification results, anything not tested, and confirm readiness for M3.
```

---

## Milestone M3 Prompt — Feature Modules

```text
Read AGENTS.md, docs/07-FEATURE-SPECS.md, docs/11-UI-LAYER-AND-THEMING.md, and docs/23-MINIMAL-UI-GUIDE.md first.

Goal: Complete Milestone M3 (T-M3-01 to T-M3-09).
Build:
1. Zustand stores (src/renderer/store/) and IPC hooks (src/renderer/hooks/).
2. All feature screens in src/renderer/features/: Today, Timetable, Homework (with subtasks), Exams (with revision checklist), Grades (1-7 + 45-pt), Focus (Pomodoro), IB Tracker (IA/EE/TOK milestones + CAS hours log), Quick Search (Ctrl/Cmd+K), and Onboarding Wizard (with seed data option).
3. In-app keyboard shortcuts (Ctrl/Cmd+K, Ctrl/Cmd+N, Ctrl/Cmd+1..7).

Do NOT touch: src/core/ business logic, tray/autostart/notifications (M5), or Settings full 9-group screen (M6). Use i18n keys (`t(...)`) for all UI text.

Acceptance Criteria & Commands:
- Run `pnpm lint`, `pnpm typecheck`, `pnpm check:boundaries`, `pnpm test`, and `pnpm build`.
- Update docs/35-PROGRESS-TRACKER.md for T-M3-01..09.
- Report: what was done, tests/verifications run, anything not tested, and confirm readiness for M4.
```

---

## Milestone M4 Prompt — Internationalization (`en`, `vi`, `zh-CN`)

```text
Read AGENTS.md, docs/09-I18N.md, and docs/30-EXECUTION-PLAN.md (M4) first.

Goal: Complete Milestone M4 (T-M4-01 to T-M4-04).
Build:
1. src/shared/i18n/ (locale registry, OS detection, i18next initialization for main & renderer).
2. Complete 5-namespace JSON files in src/locales/en/, src/locales/vi/, and src/locales/zh-CN/ covering every UI, tray, notification, error, and seed string.
3. Runtime language switching (main -> renderer event:localeChanged) and Intl date/number/relative-time formatting.
4. scripts/check-i18n-parity.mjs and tests/unit/i18nParity.test.ts.

Do NOT touch: Packaging/CI (M7) or scheduler OS adapters (M5).

Acceptance Criteria & Commands:
- Run `pnpm check:i18n`, `pnpm lint`, `pnpm typecheck`, and `pnpm test`.
- Update docs/35-PROGRESS-TRACKER.md for T-M4-01..04.
- Report: what was done, i18n parity check output, anything not tested, and confirm readiness for M5.
```

---

## Milestone M5 Prompt — Scheduler, Tray, Autostart, and Native Notifications

```text
Read AGENTS.md, docs/08-SCHEDULER-NOTIFICATIONS.md, and docs/30-EXECUTION-PLAN.md (M5) first.

Goal: Complete Milestone M5 (T-M5-01 to T-M5-04).
Build:
1. src/main/scheduler/schedulerRunner.ts (30s ticker, powerMonitor resume, notification_log deduplication).
2. src/main/notifications/nativeNotifier.ts (Windows AppUserModelID, macOS permission status, Linux libnotify, click navigation, snooze/mark-done where supported, catch-up summary, test notification).
3. src/main/tray/trayManager.ts (translated menu, close-to-tray, Linux no-tray safe fallback).
4. src/main/autostart/autostartManager.ts (Win/macOS loginItemSettings, Linux ~/.config/autostart .desktop with --minimized).

Do NOT touch: Settings UI (M6) or electron-builder installers (M7).

Acceptance Criteria & Commands:
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and verify notifications/tray locally.
- Update docs/35-PROGRESS-TRACKER.md for T-M5-01..04.
- Report: what was done, tests verified, OS-specific behaviors not testable on current host, and confirm readiness for M6.
```

---

## Milestone M6 Prompt — Settings, Backup/Restore, and Corrupted-DB Recovery

```text
Read AGENTS.md, docs/05-DATA-MODEL.md (§5), docs/10-SETTINGS-SPEC.md, and docs/30-EXECUTION-PLAN.md (M6) first.

Goal: Complete Milestone M6 (T-M6-01 to T-M6-04).
Build:
1. src/renderer/features/settings/ implementing all 9 grouped tabs with immediate persistence and live side effects.
2. Versioned JSON export & zod-validated transactional import (data:exportJson, data:importJson).
3. Automatic rolling db.backup() & manual backup/restore (src/main/db/backup.ts).
4. Startup PRAGMA quick_check, corrupt DB quarantine, and RecoveryScreen (src/main/db/recovery.ts).

Do NOT touch: Packaging/CI (M7).

Acceptance Criteria & Commands:
- Run `pnpm lint`, `pnpm typecheck`, `pnpm check:i18n`, and `pnpm test` (including backupRecovery.test.ts).
- Update docs/35-PROGRESS-TRACKER.md for T-M6-01..04.
- Report: what was done, test results, anything not tested, and confirm readiness for M7.
```

---

## Milestone M7 Prompt — Packaging, CI Matrix, and Cross-Platform Installers

```text
Read AGENTS.md, docs/12-BUILD-PACKAGING-CI.md, docs/24-BUILD-AND-RELEASE-GUIDE.md, and docs/30-EXECUTION-PLAN.md (M7) first.

Goal: Complete Milestone M7 (T-M7-01 to T-M7-05).
Build:
1. electron-builder.yml configured for Win x64/arm64 NSIS .exe, macOS x64/arm64/universal .dmg (asarUnpack, @electron/universal), and Linux x64 .deb only (with libnotify4 & libayatana-appindicator3-1).
2. scripts/verify-arch.mjs and scripts/check-offline.mjs.
3. .github/workflows/ci-verify.yml and .github/workflows/release-build.yml with signing placeholders.

Do NOT touch: Core domain logic or feature UI.

Acceptance Criteria & Commands:
- Run `pnpm check:offline`, `pnpm build`, and local installer build + `node scripts/verify-arch.mjs` for the host OS.
- Update docs/35-PROGRESS-TRACKER.md for T-M7-01..05.
- Report: what was done, build artifacts verified, cross-OS targets awaiting CI runners, and confirm readiness for M8.
```

---

## Milestone M8 Prompt — Hardening, Cross-OS QA, and Release Candidate

```text
Read AGENTS.md, docs/13-TESTING-STRATEGY.md, docs/14-SECURITY-PRIVACY.md, docs/32-QA-CHECKLISTS.md, and docs/30-EXECUTION-PLAN.md (M8) first.

Goal: Complete Milestone M8 (T-M8-01 to T-M8-03).
Execute:
1. Full automated suite (`pnpm lint`, `pnpm typecheck`, `pnpm check:boundaries`, `pnpm check:i18n`, `pnpm check:offline`, `pnpm test`).
2. Offline firewall/CSP/IPC security audit and performance check (<2.5s cold start, <100ms search).
3. Visual overflow check in `en`, `vi`, and `zh-CN` (light & dark themes).
4. Update CHANGELOG.md and prepare Release Candidate checklist in docs/32-QA-CHECKLISTS.md.

Acceptance Criteria & Commands:
- All automated checks pass with 0 failures.
- Update docs/35-PROGRESS-TRACKER.md for T-M8-01..03.
- Report: full QA summary, any remaining manual OS sign-offs needed, and RC readiness.
```
