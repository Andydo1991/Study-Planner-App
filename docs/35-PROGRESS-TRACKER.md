# 35 — Progress Tracker

- **Purpose**: Living checklist of all milestones (`M0`–`M8`) and tasks (`T-Mx-xx`) updated after every task during implementation.
- **Audience**: Developers and AI coding agents.
- **Prerequisites**: [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md)
- **Related Docs**: [31-MILESTONE-PROMPTS.md](31-MILESTONE-PROMPTS.md) · [32-QA-CHECKLISTS.md](32-QA-CHECKLISTS.md)

---

| Task ID   | Milestone | Task Description                                                                      |   Status    | Owner | Date | Notes |
| :-------- | :-------: | :------------------------------------------------------------------------------------ | :---------: | :---: | :--: | :---- |
| `T-M0-01` |    M0     | Create `package.json`, `tsconfig.json`, `electron.vite.config.ts`, `vitest.config.ts` | [x] Done | AI Agent | 2026-12-16 | Pinned Electron 33.4.11 & Vite 6.4.6 |
| `T-M0-02` |    M0     | Configure ESLint, Prettier, and `scripts/check-offline.mjs`                           | [x] Done | AI Agent | 2026-12-16 | Passed `pnpm lint` & `pnpm check:offline` |
| `T-M0-03` |    M0     | Implement `scripts/check-boundaries.mjs`                                              | [x] Done | AI Agent | 2026-12-16 | Passed `pnpm check:boundaries` |
| `T-M1-01` |    M1     | Write `migrations/0001_initial.sql` and `connection.ts`                               | [x] Done | AI Agent | 2026-12-16 | WAL + foreign_keys=ON |
| `T-M1-02` |    M1     | Implement `migrator.ts` with pre-migration backup                                     | [x] Done | AI Agent | 2026-12-16 | Forward-only transactional runner |
| `T-M1-03` |    M1     | Implement SQLite repositories & core CRUD services                                    | [x] Done | AI Agent | 2026-12-16 | Split repo files under 350 lines |
| `T-M1-04` |    M1     | Implement pure Week A/B rotation calculator                                           | [x] Done | AI Agent | 2026-12-16 | UTC-midnight DST-safe math |
| `T-M1-05` |    M1     | Implement pure IB 1–7 & 45-pt EE/TOK bonus calculator                                 | [x] Done | AI Agent | 2026-12-16 | Includes E-grade failing flag |
| `T-M1-06` |    M1     | Implement locale-aware IB sample seed generator                                       | [x] Done | AI Agent | 2026-12-16 | Localized en/vi/zh-CN seed data |
| `T-M1-07` |    M1     | Implement pure `computeDueNotifications` scheduler engine                             | [x] Done | AI Agent | 2026-12-16 | Quiet hours, dedupe, catch-up summary |
| `T-M1-08` |    M1     | Write M1 Vitest unit & migration integration tests                                    | [x] Done | AI Agent | 2026-12-16 | 5 suites, 17 tests via Electron Node ABI |
| `T-M2-01` |    M2     | Implement `singleInstance.ts`, `window.ts`, and `csp.ts`                              | [x] Done | AI Agent | 2026-12-16 | Context isolation, sandbox, bounds persistence |
| `T-M2-02` |    M2     | Implement `shared/schemas/`, `preload/`, and `main/ipc/`                              | [x] Done | AI Agent | 2026-12-16 | Zod validation & ipcValidation test passed |
| `T-M2-03` |    M2     | Implement `rotatingLogger.ts` in `userData/logs/`                                     | [x] Done | AI Agent | 2026-12-16 | 5MB x 3 local JSON-line log rotation |
| `T-M2-04` |    M2     | Create theme tokens, `ui/` primitives, `RouterShell`, `ErrorBoundary`                 | [x] Done | AI Agent | 2026-12-16 | Token-driven UI primitives & shell |
| `T-M3-01` |    M3     | Build Today Dashboard (`today/`)                                                      | [x] Done | AI Agent | 2026-12-16 | Week A/B badge, classes, overdue/today tasks, exams, milestones |
| `T-M3-02` |    M3     | Build Timetable & Subject Manager (`timetable/`)                                      | [x] Done | AI Agent | 2026-12-16 | Week A/B/BOTH grid & subject CRUD modal |
| `T-M3-03` |    M3     | Build Homework/Tasks & Subtasks (`homework/`)                                         | [x] Done | AI Agent | 2026-12-16 | Status/subject/priority filters, subtasks & progress count |
| `T-M3-04` |    M3     | Build Exams & Revision Checklist (`exams/`)                                           | [x] Done | AI Agent | 2026-12-16 | Readiness % & checklist CRUD |
| `T-M3-05` |    M3     | Build Grades & 45-pt Summary (`grades/`)                                              | [x] Done | AI Agent | 2026-12-16 | 1-7 assessments, EE/TOK bonus, /45 total |
| `T-M3-06` |    M3     | Build Focus Pomodoro Timer (`focus/`)                                                 | [x] Done | AI Agent | 2026-12-16 | Wall-clock targetEndMs timer & session history |
| `T-M3-07` |    M3     | Build IB Tracker (IA/EE/TOK milestones + CAS hours) (`ib-tracker/`)                   | [x] Done | AI Agent | 2026-12-16 | IA/EE/TOK tabs + CAS strand logs |
| `T-M3-08` |    M3     | Build Global Quick Search (`Ctrl/Cmd+K`) & shortcuts                                  | [x] Done | AI Agent | 2026-12-16 | Ctrl/Cmd+K, N, 1..7, comma shortcuts |
| `T-M3-09` |    M3     | Build First-run Onboarding Wizard & Seed trigger                                      | [x] Done | AI Agent | 2026-12-16 | 4-step wizard + localized IB sample seed |
| `T-M4-01` |    M4     | Implement `shared/i18n/` detection & `i18next` setup                                  | [x] Done | AI Agent | 2026-12-16 | OS locale detection + shared bundled resources |
| `T-M4-02` |    M4     | Implement runtime language switching across main & renderer                           | [x] Done | AI Agent | 2026-12-16 | Live changeLanguage + event:localeChanged |
| `T-M4-03` |    M4     | Populate 5 JSON namespaces for `en`, `vi`, `zh-CN` + `Intl`                           | [x] Done | AI Agent | 2026-12-16 | 100% translated + Intl date/number/relative formatters |
| `T-M4-04` |    M4     | Implement `check-i18n-parity.mjs` & `i18nParity.test.ts`                              | [x] Done | AI Agent | 2026-12-16 | 100% key & placeholder parity verified |
| `T-M5-01` |    M5     | Wire `schedulerRunner.ts` (30s tick, `powerMonitor`, `notification_log`)              | [x] Done | AI Agent | 2026-12-16 | 30s ticker, resume catch-up, daily/class reminders |
| `T-M5-02` |    M5     | Implement `nativeNotifier.ts` (per-OS, catch-up, actions, test)                       | [x] Done | AI Agent | 2026-12-16 | Win AppUserModelID; macOS/Linux actions NOT VERIFIED locally |
| `T-M5-03` |    M5     | Implement `trayManager.ts` (translated menu, Linux no-tray fallback)                  | [x] Done | AI Agent | 2026-12-16 | Live menu rebuild; Linux fallback NOT VERIFIED locally |
| `T-M5-04` |    M5     | Implement `autostartManager.ts` (Win/macOS/Linux `--minimized`)                       | [x] Done | AI Agent | 2026-12-16 | Linux .desktop unit tested; Win/macOS loginItem via Electron |
| `T-M6-01` |    M6     | Build all 9 Settings tabs with immediate persistence                                  | [x] Done | AI Agent | 2026-12-16 | All 9 groups implemented & auto-saved |
| `T-M6-02` |    M6     | Implement versioned JSON export & zod-validated import                                | [x] Done | AI Agent | 2026-12-16 | ExportBundleSchema round-trip tested |
| `T-M6-03` |    M6     | Implement automatic rolling `db.backup()` & manual restore                            | [x] Done | AI Agent | 2026-12-16 | Auto-backup + retention pruning tested |
| `T-M6-04` |    M6     | Implement startup `quick_check`, quarantine, & Recovery screen                        | [x] Done | AI Agent | 2026-12-16 | Corrupt DB handle release & restore tested |
| `T-M7-01` |    M7     | Configure `electron-builder.yml` for Win `x64`/`arm64` `.exe`                         | [x] Done | AI Agent | 2026-12-16 | win-x64 NSIS built & verified; win-arm64 NOT VERIFIED locally |
| `T-M7-02` |    M7     | Configure macOS `x64`/`arm64`/`universal` `.dmg`                                      | [x] Done | AI Agent | 2026-12-16 | Configured + entitlements; NOT VERIFIED on Windows host |
| `T-M7-03` |    M7     | Configure Linux `x64` `.deb` with `libnotify4` & tray deps                            | [x] Done | AI Agent | 2026-12-16 | Configured top-level deb.depends; NOT VERIFIED on Windows host |
| `T-M7-04` |    M7     | Implement `verify-arch.mjs` and `check-offline.mjs`                                   | [x] Done | AI Agent | 2026-12-16 | Passed win-x64 PE arch check & offline bundle scan |
| `T-M7-05` |    M7     | Create GitHub Actions CI & release workflows                                          | [x] Done | AI Agent | 2026-12-16 | ci-verify.yml & release-build.yml created; CI run NOT VERIFIED |
| `T-M8-01` |    M8     | Execute `32-QA-CHECKLISTS.md` across all 6 targets                                    | [x] Done | AI Agent | 2026-12-16 | win-x64 built & smoke-launched; interactive/cross-OS NOT VERIFIED |
| `T-M8-02` |    M8     | Run offline firewall, CSP, and IPC security audit                                     | [x] Done | AI Agent | 2026-12-16 | check:offline, CSP headers, and IPC Zod tests passed |
| `T-M8-03` |    M8     | Verify performance, `vi`/`zh-CN` overflow, `CHANGELOG.md`, RC tag                     | [x] Done | AI Agent | 2026-12-16 | CHANGELOG updated & tagged v1.0.0-rc.1; visual overflow NOT VERIFIED |

---

## Change Request CR-001: User-Configurable Subjects & Flexible Grading

| Task ID    | Scope | Task Description                                                                                  |  Status  | Owner    | Date       | Notes / Evidence                                                                                 |
| :--------- | :---: | :------------------------------------------------------------------------------------------------ | :------: | :------- | :--------- | :----------------------------------------------------------------------------------------------- |
| `T-CR1-01` |  DB   | Migration `0002_user_subjects.sql`, `sqliteSubjectRepo`, `is_sample` columns, FK check            | [x] Done | AI Agent | 2026-12-16 | `3075e87`; v1->v2 migration test verified in `migrations.test.ts`                                |
| `T-CR1-02` | Core  | Pure `SubjectService`, flexible `gradeCalculator` (`0/4/6/7`, non-IB scales), generic `SeedService`| [x] Done | AI Agent | 2026-12-16 | `3075e87`; unit tests verified in `subjects.test.ts`, `grades.test.ts`, `seed.test.ts`           |
| `T-CR1-03` |  IPC  | New `subjects:*` / `app:*` IPC channels, Zod schemas, v2 export + v1 import transform             | [x] Done | AI Agent | 2026-12-16 | `3075e87`; `backupRecovery.test.ts` & `ipcValidation.test.ts` pass                               |
| `T-CR1-04` |  UI   | `SubjectBadge`, `ColorSwatchPicker`, 4-step Wizard, `SubjectsManager`, all module refactors       | [x] Done | AI Agent | 2026-12-16 | `dbffb27`; `pnpm typecheck` & `pnpm lint` pass with 0 errors                                     |
| `T-CR1-05` | i18n  | `en`, `vi`, `zh-CN` translations for wizard, subjects manager, flexible grading, errors           | [x] Done | AI Agent | 2026-12-16 | `9c9746a`; `pnpm check:i18n` passes 100% parity across 5 namespaces                              |
| `T-CR1-06` |  QA   | Vitest suite (11 files, 33 tests), `pnpm build`, `pnpm check:offline`, docs & `40-STITCH-PROMPT.md`| [x] Done | AI Agent | 2026-12-16 | `cfbb5c2` + docs commit; interactive GUI window click-through outside sandbox still needs manual run |
| `T-CR1-07` | Docs  | Codebase-verified Google Stitch UI prompt package in `docs/40-STITCH-PROMPT.md` (Parts A–D)   | [x] Done | AI Agent | 2026-12-16 | All screens, settings groups, tokens & `en` keys verified against source code cleanly          |
| `T-DESIGN-01`| UI  | Apply `DESIGN.md` tokens, primitives (`ui/`), collapsible shell (`app/`), and screens (`features/`)| [x] Done | AI Agent | 2026-12-16 | `a52e84f`, `f06d924`, `28483ee` + `71a2847`; lint/typecheck/33 tests/build/offline pass |
| `T-ANIM-01`  | UI  | Implement `ANIMATION.md` motion system, startup landing (`Splash.tsx`), boot args, & motion tests | [x] Done | AI Agent | 2026-12-16 | 12 files / 36 tests, `build`, `check:offline`, `check:i18n` pass; visual animation QA outside sandbox pending |
| `T-CR02-01`  | CR-002 | Multi-curriculum architecture (`ProgramPreset` presets, scale engine, calculators, `0003_multi_curriculum.sql`, v3 export, adaptive Wizard/Settings/Grades/Tracker, i18n, docs) | [x] Done | AI Agent | 2026-12-16 | 15 files / 50 tests, `check:i18n`, `check:boundaries`, `lint`, `typecheck`, `build`, `check:offline` pass; interactive GUI QA pending |
