# 30 — Master Execution Plan

- **Purpose**: Provide the milestone-by-milestone delivery plan (M0–M8), task breakdown (`T-Mx-xx`), dependency graph, critical path, solo-developer schedule, and stop-and-review gates.
- **Audience**: Delivery leads, solo developers, and AI coding agents.
- **Prerequisites**: [02-REQUIREMENTS.md](02-REQUIREMENTS.md), [04-FOLDER-STRUCTURE.md](04-FOLDER-STRUCTURE.md), [21-IMPLEMENTATION-GUIDE.md](21-IMPLEMENTATION-GUIDE.md)
- **Related Docs**: [31-MILESTONE-PROMPTS.md](31-MILESTONE-PROMPTS.md) · [32-QA-CHECKLISTS.md](32-QA-CHECKLISTS.md) · [33-RISKS-AND-DECISIONS.md](33-RISKS-AND-DECISIONS.md) · [35-PROGRESS-TRACKER.md](35-PROGRESS-TRACKER.md)

---

## 1. Milestone Dependency Graph & Critical Path

```mermaid
flowchart LR
  M0["M0: Skeleton & Tooling"] --> M1["M1: DB, Migrations & Core"]
  M1 --> M2["M2: Typed IPC, Preload & Shell"]
  M2 --> M3["M3: Feature Modules"]
  M3 --> M4["M4: i18n (en, vi, zh-CN)"]
  M1 --> M5["M5: Scheduler, Tray, Autostart & Notifications"]
  M2 --> M5
  M4 --> M6["M6: Settings, Backup & Recovery"]
  M5 --> M6
  M6 --> M7["M7: Packaging, CI & Installers"]
  M7 --> M8["M8: Hardening, Cross-OS QA & RC"]
```

**Critical Path**: `M0 -> M1 -> M2 -> M3 -> M4 -> M6 -> M7 -> M8` (with `M5` running in parallel after `M2` or immediately after `M4`).

---

## 2. Solo-Developer Schedule Template (Relative Weeks)

| Week       | Milestone(s)    | Buffer / Focus                                                              |
| :--------- | :-------------- | :-------------------------------------------------------------------------- |
| **Week 1** | M0, M1          | Tooling setup, SQLite schema, pure core logic & unit tests                  |
| **Week 2** | M2, M3 (Part 1) | Preload/IPC, app shell, Today, Timetable, Homework                          |
| **Week 3** | M3 (Part 2), M4 | Exams, Grades, Focus, IB Tracker, Search, 3-language i18n                   |
| **Week 4** | M5              | Scheduler, tray, autostart, OS notifications (+buffer for Linux/Win quirks) |
| **Week 5** | M6, M7 (Part 1) | Settings, JSON export/import, DB recovery, electron-builder setup           |
| **Week 6** | M7 (Part 2), M8 | CI matrix, Win arm64 & macOS universal buffers, cross-OS QA & RC            |

---

## 3. Milestone Breakdown

### M0: Skeleton, Tooling, and Build Foundation

- **Objective**: Initialize Node/pnpm/Electron-Vite/TypeScript strict config, ESLint/Prettier, Vitest, and boundary-check scripts.
- **Prerequisites**: None.
- **Tasks**:
  - `T-M0-01` (S): Create `package.json`, `tsconfig.json` (strict), `electron.vite.config.ts`, `vitest.config.ts`. (`NFR-008`, `NFR-015`) -> root configs
  - `T-M0-02` (S): Configure ESLint, Prettier, and `scripts/check-offline.mjs`. (`NFR-001`) -> `eslint.config.mjs`, `scripts/`
  - `T-M0-03` (S): Implement `scripts/check-boundaries.mjs` enforcing `src/core/` isolation. (`NFR-004`) -> `scripts/`
- **Risks**: `electron-vite` + `better-sqlite3` externalization config mismatch.
- **DoD & Stop/Review Gate**: `pnpm lint`, `pnpm typecheck`, `pnpm check:boundaries`, and `pnpm dev` boot a blank Electron window.

### M1: Database, Migrations, and Core Domain Logic

- **Objective**: Implement SQLite connection, `0001_initial.sql`, migrator, repositories, pure core calculators, and unit tests.
- **Prerequisites**: M0.
- **Tasks**:
  - `T-M1-01` (M): Write `migrations/0001_initial.sql` and `src/main/db/connection.ts` (WAL, FK ON). (`NFR-006`) -> `migrations/`, `src/main/db/`
  - `T-M1-02` (M): Implement `src/main/db/migrator.ts` with pre-migration backup. (`NFR-006`) -> `src/main/db/`
  - `T-M1-03` (L): Implement SQLite repositories & core CRUD services (`Subject`, `Task`, `Exam`, `Grade`, `IbCore`, `Cas`). (`FR-008`, `FR-010`, `FR-011`, `FR-012`, `FR-013`, `FR-014`, `FR-017`, `FR-018`) -> `src/core/services/`, `src/main/db/`
  - `T-M1-04` (M): Implement pure Week A/B rotation calculator (`src/core/timetable/`). (`FR-009`, `NFR-007`) -> `src/core/timetable/`
  - `T-M1-05` (M): Implement pure IB 1–7 & 45-pt EE/TOK bonus calculator (`src/core/grades/`). (`FR-015`) -> `src/core/grades/`
  - `T-M1-06` (S): Implement locale-aware IB Diploma seed data generator. (`FR-003`) -> `src/core/services/`
  - `T-M1-07` (L): Implement pure `computeDueNotifications` scheduler engine (`src/core/scheduler/`). (`FR-020`, `FR-021`, `FR-024`, `NFR-007`) -> `src/core/scheduler/`
  - `T-M1-08` (M): Write Vitest unit & migration integration test suites. (`NFR-015`) -> `tests/unit/`, `tests/integration/`
- **Risks**: DST edge cases in Week A/B and scheduler math.
- **DoD & Stop/Review Gate**: All M1 Vitest suites pass; `check:boundaries` passes.

### M2: Typed IPC, Preload Bridge, and App Shell

- **Objective**: Wire secure Electron window, single-instance lock, CSP, local logger, zod-validated IPC, and minimal replaceable app shell.
- **Prerequisites**: M1.
- **Tasks**:
  - `T-M2-01` (M): Implement `singleInstance.ts`, `window.ts` (`contextIsolation`, `sandbox`), and `csp.ts`. (`FR-001`, `NFR-002`, `NFR-003`) -> `src/main/app/`
  - `T-M2-02` (L): Implement `src/shared/schemas/`, `src/preload/`, and `src/main/ipc/` handlers. (`NFR-003`) -> `src/shared/`, `src/preload/`, `src/main/ipc/`
  - `T-M2-03` (S): Implement `rotatingLogger.ts` in `userData/logs/`. (`NFR-012`) -> `src/main/logger/`
  - `T-M2-04` (M): Create `src/renderer/theme/tokens.css`, `ui/` primitives, `RouterShell.tsx`, `ErrorBoundary.tsx`. (`NFR-005`) -> `src/renderer/`
- **Risks**: Preload bundling path issues in `electron-vite`.
- **DoD & Stop/Review Gate**: App launches with single-instance lock, CSP verified, and IPC ping/bootstrap succeeds.

### M3: Feature Modules

- **Objective**: Build all interactive feature modules using the minimal replaceable UI and wire them to IPC + Zustand.
- **Prerequisites**: M2.
- **Tasks**:
  - `T-M3-01` (M): Today Dashboard (`today/`). (`FR-007`, `NFR-005`)
  - `T-M3-02` (M): Timetable & Subject Manager (`timetable/`). (`FR-008`, `FR-010`)
  - `T-M3-03` (M): Homework/Tasks & Subtasks (`homework/`). (`FR-011`, `FR-012`)
  - `T-M3-04` (M): Exams & Revision Checklist (`exams/`). (`FR-013`)
  - `T-M3-05` (M): Grades & 45-pt Summary (`grades/`). (`FR-014`, `FR-015`)
  - `T-M3-06` (M): Focus Pomodoro Timer (`focus/`). (`FR-016`)
  - `T-M3-07` (M): IB Tracker (IA/EE/TOK milestones + CAS hours log) (`ib-tracker/`). (`FR-017`, `FR-018`)
  - `T-M3-08` (M): Global Quick Search (`Ctrl/Cmd+K`) & in-app keyboard shortcuts (`search/`, `hooks/`). (`FR-019`, `FR-030`)
  - `T-M3-09` (M): First-run Onboarding Wizard & Seed trigger (`onboarding/`). (`FR-002`, `FR-003`)
- **Risks**: Scope creep into visual polish—keep strictly to minimal UI rules (`23-MINIMAL-UI-GUIDE.md`).
- **DoD & Stop/Review Gate**: Every module creates, reads, updates, and deletes real SQLite records end-to-end.

### M4: Internationalization (`en`, `vi`, `zh-CN`)

- **Objective**: Eliminate all hardcoded strings, bundle all 3 locales for main + renderer, enable live switching, and verify parity.
- **Prerequisites**: M3.
- **Tasks**:
  - `T-M4-01` (M): Implement `src/shared/i18n/` detection & `i18next` setup. (`FR-027`) -> `src/shared/i18n/`
  - `T-M4-02` (M): Implement runtime language switching across renderer & main. (`FR-028`) -> `src/main/`, `src/renderer/`
  - `T-M4-03` (L): Populate all 5 JSON namespaces for `en`, `vi`, `zh-CN` and format dates/numbers via `Intl`. (`FR-027`, `NFR-010`) -> `src/locales/`
  - `T-M4-04` (S): Implement `scripts/check-i18n-parity.mjs` and `i18nParity.test.ts`. (`FR-028`, `NFR-011`) -> `scripts/`, `tests/unit/`
- **Risks**: Text overflow on Vietnamese labels.
- **DoD & Stop/Review Gate**: `pnpm check:i18n` passes; live switching updates all UI & tray strings without restart.

### M5: Scheduler, Tray, Autostart, and Native Notifications

- **Objective**: Implement background ticking scheduler, sleep/wake catch-up, system tray (with Linux no-tray fallback), autostart, and OS notifications.
- **Prerequisites**: M1, M2.
- **Tasks**:
  - `T-M5-01` (M): Wire `schedulerRunner.ts` (30s tick, `powerMonitor.on('resume')`, `notification_log`). (`FR-020`, `FR-022`) -> `src/main/scheduler/`
  - `T-M5-02` (L): Implement `nativeNotifier.ts` (Win `AppUserModelID`, macOS permissions, Linux `libnotify`, click/snooze/mark-done, catch-up summary, test button). (`FR-016`, `FR-022`, `FR-023`, `FR-024`, `FR-025`, `FR-026`) -> `src/main/notifications/`
  - `T-M5-03` (M): Implement `trayManager.ts` (translated menu, close-to-tray, Linux no-tray fallback). (`FR-004`, `FR-005`) -> `src/main/tray/`
  - `T-M5-04` (M): Implement `autostartManager.ts` (Win/macOS login item, Linux `.desktop` with `--minimized`). (`FR-006`) -> `src/main/autostart/`
- **Risks**: Linux GNOME missing tray host; Windows unsigned toast action limits.
- **DoD & Stop/Review Gate**: Notifications fire with window closed; sleep/wake groups missed items into 1 notification.

### M6: Settings, Backup/Restore, and Corrupted-DB Recovery

- **Objective**: Implement all 9 Settings groups, JSON export/import, automatic rolling DB backups, and corrupt-DB recovery UI.
- **Prerequisites**: M4, M5.
- **Tasks**:
  - `T-M6-01` (L): Build all 9 Settings tabs and immediate persistence/side effects. (`FR-026`, `FR-029`, `FR-030`) -> `src/renderer/features/settings/`
  - `T-M6-02` (M): Implement versioned JSON export & zod-validated transactional import. (`FR-031`) -> `src/core/services/`, `src/main/ipc/`
  - `T-M6-03` (M): Implement automatic rolling `db.backup()` and manual backup/restore. (`FR-032`) -> `src/main/db/backup.ts`
  - `T-M6-04` (M): Implement startup `PRAGMA quick_check`, corrupt quarantine, and Recovery screen. (`FR-033`) -> `src/main/db/recovery.ts`, `src/renderer/features/onboarding/`
- **Risks**: Partial import failure leaving dirty DB (mitigated by single SQLite transaction).
- **DoD & Stop/Review Gate**: Export/import round-trips; corrupt DB triggers recovery without data loss.

### M7: Packaging, CI Matrix, and Cross-Platform Installers

- **Objective**: Configure `electron-builder`, native module arch handling, post-build verification scripts, and GitHub Actions release matrix.
- **Prerequisites**: M6.
- **Tasks**:
  - `T-M7-01` (M): Configure `electron-builder.yml` for Win `x64`/`arm64` NSIS `.exe`. (`NFR-008`) -> `electron-builder.yml`
  - `T-M7-02` (M): Configure macOS `x64`/`arm64`/`universal` `.dmg` (`asarUnpack`, `@electron/universal` / `lipo`). (`NFR-008`, `NFR-009`) -> `electron-builder.yml`, `scripts/`
  - `T-M7-03` (S): Configure Linux `x64` `.deb` with `libnotify4` & `libayatana-appindicator3-1`. (`NFR-008`) -> `electron-builder.yml`, `build/linux/`
  - `T-M7-04` (M): Write `scripts/verify-arch.mjs` and `scripts/check-offline.mjs`. (`NFR-001`, `NFR-009`) -> `scripts/`
  - `T-M7-05` (M): Create `.github/workflows/ci-verify.yml` and `release-build.yml` with signing placeholders. (`NFR-008`, `NFR-013`) -> `.github/workflows/`
- **Risks**: Windows arm64 native build on x64 CI runner; `@electron/universal` merge errors.
- **DoD & Stop/Review Gate**: All 6 installers build in CI and pass `verify-arch` and `check-offline`.

### M8: Hardening, Cross-OS QA, and Release Candidate

- **Objective**: Execute full automated & manual QA across all OS/arch targets, audit offline/CSP security, benchmark performance, and tag RC.
- **Prerequisites**: M7.
- **Tasks**:
  - `T-M8-01` (L): Execute `32-QA-CHECKLISTS.md` across Win x64/arm64, macOS Intel/Apple Silicon/universal, Linux `.deb`. (`NFR-013`, `NFR-015`) -> `docs/35-PROGRESS-TRACKER.md`
  - `T-M8-02` (M): Run offline firewall/network audit and CSP/IPC security audit. (`NFR-001`, `NFR-002`) -> `tests/e2e/`
  - `T-M8-03` (M): Verify startup/search performance and `vi`/`zh-CN` layout overflow; finalize `CHANGELOG.md` & `v1.0.0-rc1`. (`NFR-010`, `NFR-014`) -> `CHANGELOG.md`
- **DoD & Stop/Review Gate**: Zero P0/P1 bugs; all `FR-*` and `NFR-*` signed off in `32-QA-CHECKLISTS.md`.
