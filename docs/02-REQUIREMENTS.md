# 02 — Requirements & Traceability Matrix

- **Purpose**: Enumerate every functional (`FR-xxx`) and non-functional (`NFR-xxx`) requirement with priority, testable acceptance criteria, and end-to-end traceability to docs, milestones, tasks, and tests.
- **Audience**: Architects, developers, QA engineers, and project leads.
- **Prerequisites**: [01-PRODUCT-SPEC.md](01-PRODUCT-SPEC.md)
- **Related Docs**: [03-ARCHITECTURE.md](03-ARCHITECTURE.md) · [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md) · [13-TESTING-STRATEGY.md](13-TESTING-STRATEGY.md) · [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md)

---

## 1. Functional Requirements (FR)

### 1.1 Core Platform, Offline, & Lifecycle

| ID         | Requirement                       | Priority | Acceptance Criteria                                                                                                                                                                                                              |
| :--------- | :-------------------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **FR-001** | Single-instance lock              | Must     | Launching a second instance focuses/restores the existing window and exits the new process immediately.                                                                                                                          |
| **FR-002** | First-run Subject Setup Wizard    | Must     | On empty DB (or when re-opened from Settings), user chooses IB Diploma preset (6 groups w/ suggestion chips + free text), Blank list, or Skip; configures review/order/colors, IB Core toggles (`EE`/`TOK`/`CAS`), and optional generic sample data. |
| **FR-003** | Generic sample data & cleanup     | Should   | Sample data is generated from the user's current subjects (or 3 generic sample subjects if none), tagged `is_sample = 1`, and removable in one click without touching real data. |
| **FR-004** | Close-to-tray behavior            | Must     | When enabled (default ON) and a system tray exists, closing the main window hides it to tray instead of quitting; "Quit" in tray menu exits cleanly.                                                                             |
| **FR-005** | Linux no-tray safe fallback       | Must     | When running on Linux without a status-notifier/tray host (e.g., stock GNOME without AppIndicator), closing the window quits or minimizes safely rather than stranding an unreachable background process, and informs the user.  |
| **FR-006** | Launch at login & start minimized | Must     | User can toggle launch at login (default OFF) and "start minimized to tray" (default ON when autostart enabled). Windows/macOS use `app.setLoginItemSettings`; Linux writes/removes `~/.config/autostart/study-planner.desktop`. |

### 1.2 Today Dashboard & Timetable

| ID         | Requirement                 | Priority | Acceptance Criteria                                                                                                                                                      |
| :--------- | :-------------------------- | :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **FR-007** | Today dashboard             | Must     | Displays today's date, active Week A/B badge, today's classes, tasks due today + overdue tasks, next upcoming exams, nearest IB milestones, and quick-add actions.       |
| **FR-008** | User-defined subject management | Must     | Create, edit, reorder, archive/restore, and permanently delete (with linked record counts confirmation) subjects with free-text name, optional short name (<= 6), level (`SL`/`HL`/`NONE`), IB group, hex color, teacher, room, and `countsTowardTotal`. |
| **FR-009** | Timetable Week A/B rotation | Must     | Given a configured `week_ab_start_date` and `week_ab_start_type` (`A` or `B`), pure core logic deterministically computes whether any calendar date is Week A or Week B. |
| **FR-010** | Timetable slot CRUD         | Must     | Add/edit/delete class slots assigned to Week `A`, `B`, or `BOTH`, school day (`1..7`), period index, `start_time`, `end_time`, and optional room override.               |

### 1.3 Homework / Tasks & Exams

| ID         | Requirement                        | Priority | Acceptance Criteria                                                                                                                                                                                  |
| :--------- | :--------------------------------- | :------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **FR-011** | Task CRUD & filtering              | Must     | Create/edit/complete/delete tasks with title, description, subject link, due date/time, priority (`low`/`medium`/`high`), and estimated minutes; filter by status, subject, priority, and due range. |
| **FR-012** | Subtasks                           | Must     | Tasks support ordered subtasks that can be added, renamed, reordered, toggled complete, and deleted; parent task displays completion count (e.g., `2/5`).                                            |
| **FR-013** | Exam tracking & revision checklist | Must     | Create/edit/delete exams with title, subject, date/time, duration, location, paper name, and per-exam revision checklist items with completion progress.                                             |

### 1.4 Grades & Focus

| ID         | Requirement                 | Priority | Acceptance Criteria                                                                                                                                                               |
| :--------- | :-------------------------- | :------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **FR-014** | Assessment & grade entry    | Must     | Record assessments per subject with score/max_score or direct IB grade (`1..7`), assessment type (`ia`, `test`, `mock`, `predicted`, `other`), and weight.                        |
| **FR-015** | Flexible grading & IB total | Must     | Computes IB predicted total across any count of `countsTowardTotal` subjects (with a non-blocking warning if `!== 6`), plus non-IB `percentage` and `custom_max` grading scales and toggleable IB total display. |
| **FR-016** | Pomodoro focus timer        | Must     | Configurable work/short-break/long-break durations, optional link to a task or subject, start/pause/reset/skip controls, and automatic logging to `focus_sessions` on completion. |

### 1.5 IB Tracker & Quick Search

| ID         | Requirement              | Priority | Acceptance Criteria                                                                                                                                            |
| :--------- | :----------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **FR-017** | IA, EE, and TOK trackers | Must     | Track IA (per subject), EE, and TOK items with status (`not_started`, `in_progress`, `submitted`, `completed`), target date, and ordered milestones.           |
| **FR-018** | CAS hours log            | Must     | Log CAS activities with strand (`creativity`, `activity`, `service`), date, hours, reflection, and supervisor; display totals per strand and overall progress. |
| **FR-019** | Global quick search      | Must     | `Ctrl/Cmd+K` opens a search modal querying tasks, exams, subjects, and IB core items offline via SQLite and navigates directly to the selected item.           |

### 1.6 Scheduler & Native Notifications

| ID         | Requirement                              | Priority | Acceptance Criteria                                                                                                                                                                        |
| :--------- | :--------------------------------------- | :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **FR-020** | Persisted reminders & deduplication      | Must     | Reminders are persisted in `reminders`; every delivery attempt is recorded in `notification_log` with a unique `dedupe_key` so no reminder is lost on restart or sent twice.               |
| **FR-021** | Pure reminder-computation engine         | Must     | A pure function in `src/core/scheduler/` computes due reminders, quiet-hours suppression, and catch-up grouping given `(now, lastCheckAt, reminders, settings, log)`.                      |
| **FR-022** | Reminder types                           | Must     | Supports task deadlines (configurable lead times + overdue), exam reminders, Week A/B-aware class reminders, IB milestones, daily summary, and focus timer end.                            |
| **FR-023** | Sleep/wake & startup catch-up            | Must     | On app start and `powerMonitor.on('resume')`, missed reminders within the catch-up window are grouped into ONE summary notification instead of multiple popups.                            |
| **FR-024** | Quiet hours                              | Must     | During configured quiet hours (`quiet_hours_start` to `quiet_hours_end`), non-critical reminders are suppressed/deferred according to rule and logged as `suppressed_quiet_hours`.         |
| **FR-025** | Notification actions & click navigation  | Should   | Clicking a notification focuses/restores the window and navigates to the related item; snooze and "mark done" actions are exposed on supported OSes (macOS/Linux; Windows toast fallback). |
| **FR-026** | Test notification & OS permission status | Must     | Settings includes a "Send test notification" button and displays OS notification permission/availability status.                                                                           |

### 1.7 Localization, Settings, Shortcuts, Backup & Recovery

| ID         | Requirement                                | Priority | Acceptance Criteria                                                                                                                                                                                           |
| :--------- | :----------------------------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **FR-027** | Three-language UI & main-process i18n      | Must     | Supports `en`, `vi`, and `zh-CN` across renderer UI, tray menu, native notifications, dialogs, validation errors, and seed data; defaults to OS locale with `en` fallback.                                    |
| **FR-028** | Runtime language switching & extensibility | Must     | Changing language in Settings updates all renderer and tray strings immediately without restart; adding `zh-TW` requires only adding locale JSON files and registering the locale metadata.                   |
| **FR-029** | Complete grouped Settings                  | Must     | Settings screen implements all 9 groups (General, Startup & Background, Notifications, Timetable, Focus, Grades, Data & Backup, Shortcuts, About) and applies changes immediately unless OS requires restart. |
| **FR-030** | Keyboard shortcuts & global quick-add      | Should   | In-app shortcuts (`Ctrl/Cmd+K` search, `Ctrl/Cmd+N` new task, `Ctrl/Cmd+1..7` module navigation) plus optional configurable global quick-add shortcut.                                                        |
| **FR-031** | JSON export & import                       | Must     | Export entire planner database to a versioned JSON file; import validates schema via `zod` and restores atomically inside a SQLite transaction.                                                               |
| **FR-032** | Automatic DB backup & manual restore       | Must     | Automatically creates rolling backups of `study-planner.db` (configurable retention, default 7) on startup/daily; user can trigger manual backup or restore from a backup file.                               |
| **FR-033** | Corrupted-DB recovery                      | Must     | If SQLite `PRAGMA quick_check` fails on startup, app quarantines the corrupt file, offers restore from latest valid backup or clean reset, and never silently deletes user data.                              |

| **FR-034** | Zero-subject empty states         | Must     | Every subject-dependent module remains functional with 0 subjects and renders a clear empty state with a 1-click "Set Up Your Subjects" action launching the wizard.                                                                         |
| **FR-035** | Legacy v1 export/DB migration     | Must     | Migration `0002_user_subjects.sql` upgrades v1 DBs preserving all linked rows and mapping legacy color tokens to hex; v2 JSON importer upgrades legacy v1 bundles seamlessly.                                                               |

---

## 2. Non-Functional Requirements (NFR)

| ID          | Requirement                           | Priority | Acceptance Criteria                                                                                                                                                                                           |
| :---------- | :------------------------------------ | :------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **NFR-001** | 100% Offline operation                | Must     | Zero outbound network requests at runtime (verified with network disabled and DevTools/OS firewall audit); no CDN, no remote fonts, no telemetry, no auto-updater.                                            |
| **NFR-002** | Strict Content Security Policy        | Must     | Renderer enforces `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none';`.                                                      |
| **NFR-003** | Electron security hardening           | Must     | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` on main renderer; all IPC payloads validated with `zod` in main process.                                                                  |
| **NFR-004** | Core / UI / Electron decoupling       | Must     | `src/core/` has zero imports from `electron`, `react`, `react-dom`, or `src/renderer/`; verified by automated lint/dependency-check script.                                                                   |
| **NFR-005** | UI replaceability via design tokens   | Must     | Minimal UI uses only CSS custom properties in `src/renderer/theme/` and primitive wrappers in `src/renderer/ui/`, allowing full replacement by Google Stitch UI without modifying `src/core/` or `src/main/`. |
| **NFR-006** | SQLite ACID & versioned migrations    | Must     | `better-sqlite3` runs in WAL mode with `foreign_keys = ON`; schema changes occur only via forward-only numbered SQL files in `migrations/`.                                                                   |
| **NFR-007** | Timezone & DST safety                 | Must     | All timestamps stored in SQLite as ISO-8601 UTC strings; local display and Week A/B / reminder calculations handle DST transitions without duplicate or skipped day events.                                   |
| **NFR-008** | Cross-platform targets                | Must     | Produces Windows x64 `.exe` (NSIS), Windows arm64 `.exe` (NSIS), macOS x64 `.dmg`, macOS arm64 `.dmg`, macOS universal `.dmg`, and Linux x64 `.deb` only.                                                     |
| **NFR-009** | Native module ABI & arch verification | Must     | `better-sqlite3` is unpacked (`asarUnpack`), built for each target arch, merged cleanly for macOS universal (`@electron/universal` / `lipo`), and verified post-build by an automated arch check script.      |
| **NFR-010** | System font stack & text expansion    | Must     | Uses local system font stacks supporting Latin, Vietnamese diacritics, and Simplified Chinese CJK; layouts tolerate 30–40% text expansion without clipping or overflow.                                       |
| **NFR-011** | i18n key parity                       | Must     | Automated CI check verifies 100% key parity across `en`, `vi`, and `zh-CN` locale files.                                                                                                                      |
| **NFR-012** | Local-only logging                    | Must     | Rotating log files stored locally in `userData/logs/` with max size/retention; zero external log shipping.                                                                                                    |
| **NFR-013** | Unsigned distribution readiness       | Must     | Installers build without code-signing certificates; signing/notarization hooks exist as documented placeholders; user manual documents SmartScreen/Gatekeeper bypass steps.                                   |
| **NFR-014** | Performance & startup time            | Should   | Cold start to interactive Today screen < 2.5s on mid-range SSD; search query response < 100ms for 1,000+ records.                                                                                             |
| **NFR-015** | Automated test coverage               | Must     | Vitest unit tests cover Week A/B rotation, task filtering, IB grade/45-pt math, pure reminder scheduler (incl. DST & deduplication), migrations, and i18n parity.                                             |

---

## 3. Traceability Matrix

Every requirement maps to specification docs, a milestone, tasks, and verification tests.

| Req ID  | Doc Section               | Milestone | Task ID(s)                | Verification / Test                     |
| :------ | :------------------------ | :-------- | :------------------------ | :-------------------------------------- |
| FR-001  | 03-ARCH §2, 08-SCHED §5   | M2        | T-M2-01                   | E2E single-instance test; Manual QA     |
| FR-002  | 07-FEAT §10               | M3        | T-M3-09                   | Integration test; Manual first-run QA   |
| FR-003  | 05-DATA §6, 07-FEAT §10   | M1, M3    | T-M1-06, T-M3-09          | Unit seed test; Manual QA               |
| FR-004  | 08-SCHED §5               | M5        | T-M5-03                   | Manual tray QA on Win/macOS/Linux       |
| FR-005  | 08-SCHED §5.3             | M5        | T-M5-03                   | Linux no-tray fallback test             |
| FR-006  | 08-SCHED §6               | M5        | T-M5-04                   | Autostart unit/manual QA per OS         |
| FR-007  | 07-FEAT §1                | M3        | T-M3-01                   | Component/integration test              |
| FR-008  | 05-DATA §2, 07-FEAT §2    | M1, M3    | T-M1-03, T-M3-02          | Core service unit test                  |
| FR-009  | 07-FEAT §2                | M1        | T-M1-04                   | `timetable.test.ts` (Week A/B & DST)    |
| FR-010  | 05-DATA §2, 07-FEAT §2    | M1, M3    | T-M1-03, T-M3-02          | Integration CRUD test                   |
| FR-011  | 05-DATA §2, 07-FEAT §3    | M1, M3    | T-M1-03, T-M3-03          | `tasks.test.ts` filtering & CRUD        |
| FR-012  | 05-DATA §2, 07-FEAT §3    | M1, M3    | T-M1-03, T-M3-03          | Subtask cascade & count unit test       |
| FR-013  | 05-DATA §2, 07-FEAT §4    | M1, M3    | T-M1-03, T-M3-04          | Exam revision progress unit test        |
| FR-014  | 05-DATA §2, 07-FEAT §5    | M1, M3    | T-M1-03, T-M3-05          | Grade validation & CRUD test            |
| FR-015  | 07-FEAT §5                | M1        | T-M1-05                   | `grades.test.ts` (1–7 & 45-pt bonus)    |
| FR-016  | 05-DATA §2, 07-FEAT §6    | M3, M5    | T-M3-06, T-M5-02          | Timer state & session log test          |
| FR-017  | 05-DATA §2, 07-FEAT §7    | M1, M3    | T-M1-03, T-M3-07          | IB milestone CRUD unit test             |
| FR-018  | 05-DATA §2, 07-FEAT §7    | M1, M3    | T-M1-03, T-M3-07          | CAS strand hours aggregation test       |
| FR-019  | 06-IPC §3.8, 07-FEAT §8   | M3        | T-M3-08                   | Search query integration test           |
| FR-020  | 05-DATA §2, 08-SCHED §2   | M1, M5    | T-M1-07, T-M5-01          | `scheduler.test.ts` deduplication test  |
| FR-021  | 08-SCHED §3               | M1        | T-M1-07                   | `scheduler.test.ts` pure function suite |
| FR-022  | 08-SCHED §2               | M5        | T-M5-01, T-M5-02          | Scheduler type coverage tests           |
| FR-023  | 08-SCHED §4               | M5        | T-M5-02                   | Sleep/wake catch-up grouping test       |
| FR-024  | 08-SCHED §3.3             | M1, M5    | T-M1-07, T-M5-02          | Quiet hours unit test                   |
| FR-025  | 08-SCHED §5               | M5        | T-M5-02                   | Manual OS notification action QA        |
| FR-026  | 08-SCHED §5, 10-SETT §3   | M5, M6    | T-M5-02, T-M6-01          | Test notification manual QA             |
| FR-027  | 09-I18N §1-4              | M4        | T-M4-01, T-M4-02, T-M4-03 | `i18n-parity.test.ts`; Manual UI QA     |
| FR-028  | 09-I18N §5-7              | M4        | T-M4-02, T-M4-04          | Runtime switch test; `zh-TW` dry-run    |
| FR-029  | 10-SETT §2-3              | M6        | T-M6-01                   | Settings persistence integration test   |
| FR-030  | 07-FEAT §11, 10-SETT §2   | M3, M6    | T-M3-08, T-M6-01          | Shortcut handler manual QA              |
| FR-031  | 05-DATA §6, 10-SETT §2    | M6        | T-M6-02                   | JSON export/import round-trip test      |
| FR-032  | 05-DATA §5                | M6        | T-M6-03                   | Auto-backup & restore integration test  |
| FR-033  | 05-DATA §5                | M6        | T-M6-04                   | Corrupt DB recovery integration test    |
| NFR-001 | 14-SEC §2                 | M0, M8    | T-M0-02, T-M8-02          | Offline check script & firewall audit   |
| NFR-002 | 14-SEC §3                 | M2, M8    | T-M2-01, T-M8-02          | CSP header inspection                   |
| NFR-003 | 03-ARCH §2, 14-SEC §4     | M2        | T-M2-01, T-M2-02          | Preload/IPC zod rejection tests         |
| NFR-004 | 03-ARCH §3                | M0, M1    | T-M0-03                   | ESLint/dependency boundary script       |
| NFR-005 | 11-UI §1-4                | M2, M3    | T-M2-04, T-M3-01          | Token-only CSS review                   |
| NFR-006 | 05-DATA §3                | M1        | T-M1-01, T-M1-02          | `migrations.test.ts`                    |
| NFR-007 | 05-DATA §4, 08-SCHED §3.5 | M1        | T-M1-04, T-M1-07          | DST transition unit tests               |
| NFR-008 | 12-BUILD §1-2             | M7        | T-M7-01, T-M7-02, T-M7-03 | CI build artifacts check                |
| NFR-009 | 12-BUILD §3-4             | M7        | T-M7-04                   | `verify-arch` post-build script         |
| NFR-010 | 09-I18N §6                | M4, M8    | T-M4-03, T-M8-03          | Visual overflow QA in `vi` & `zh-CN`    |
| NFR-011 | 09-I18N §7                | M4, M7    | T-M4-04                   | `check-i18n-parity` CI script           |
| NFR-012 | 03-ARCH §6                | M2        | T-M2-03                   | Log rotation unit test                  |
| NFR-013 | 12-BUILD §7, 25-USER §2   | M7, M8    | T-M7-05, T-M8-01          | Unsigned install QA on Win/macOS        |
| NFR-014 | 13-TEST §4                | M8        | T-M8-03                   | Startup & search timing benchmark       |
| NFR-015 | 13-TEST §1-2              | M1..M8    | T-M1-08, T-M8-01          | Full Vitest suite in CI                 |
| FR-050  | 41-PRESETS §1             | CR-002    | programPresets.test.ts    | Bundled JSON presets validated with Zod + `extends` resolution |
| FR-051  | 07-FEATURES / 41-PRESETS  | CR-002    | programCalculators.test   | Pure scale engine & 5 calculators (weighted avg, GPA, ordinal/UCAS/IB, total estimator, target gap) |
| FR-052  | 07-FEATURES               | CR-002    | backupRecovery.test.ts    | Multi-program support (primary + additional), strict per-program non-mixing |
| FR-053  | 05-DATA-MODEL             | CR-002    | migrations.test.ts        | Migration `0003_multi_curriculum.sql` attaches legacy IB installs to `ib-dp` |
| FR-054  | 10-SETTINGS               | CR-002    | programPresets.test.ts    | Custom program duplication, band/weight/rollup editing, JSON import/export |
| FR-055  | 07-FEATURES               | CR-002    | check-i18n-parity.mjs     | Adaptive Program Tracker (`IB Tracker` preserved for IB; templates for VN/UK/CN/US) |
| FR-056  | 05-DATA-MODEL             | CR-002    | backupRecovery.test.ts    | Export schema v3 round-trip + automatic v1/v2 IB legacy import |
| FR-057  | 41-PRESETS §1             | CR-002    | App manual QA             | Visible estimate disclaimer + `verified` / `lastReviewed` metadata per preset |
