# 13 — Testing Strategy

- **Purpose**: Define the test pyramid, required unit and integration test suites, per-OS manual verification checklists, and requirement acceptance criteria.
- **Audience**: Developers and QA engineers.
- **Prerequisites**: [02-REQUIREMENTS.md](02-REQUIREMENTS.md), [03-ARCHITECTURE.md](03-ARCHITECTURE.md)
- **Related Docs**: [32-QA-CHECKLISTS.md](32-QA-CHECKLISTS.md)

---

## 1. Test Pyramid

| Layer                                        | Tool                                         | Target                                                                                                                   | Speed        |
| :------------------------------------------- | :------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------- | :----------- |
| **Unit Tests** (`tests/unit/`)               | Vitest                                       | Pure `src/core/` logic, Week A/B math, IB 45-pt grades, pure reminder scheduler, i18n parity                             | < 3 seconds  |
| **Integration Tests** (`tests/integration/`) | Vitest + in-memory/temp SQLite               | `migrations/0001_initial.sql`, SQLite repositories, zod IPC validation, JSON export/import, backup & corrupt-DB recovery | < 10 seconds |
| **E2E / Smoke Tests** (`tests/e2e/`)         | Playwright (Electron) or launch smoke script | App boots offline, single-instance lock, renders Today screen, creates a task                                            | < 30 seconds |
| **Manual OS QA**                             | Human checklist (`32-QA-CHECKLISTS.md`)      | Installers (`.exe`, `.dmg`, `.deb`), tray, autostart, sleep/wake notifications, unsigned OS warnings                     | Per release  |

---

## 2. Required Unit & Integration Test Suites

1. **`timetable.test.ts`**:
   - Week A/B rotation across month boundaries, leap years, and **DST spring-forward / fall-back** dates.
   - `weekAbStartType = 'A'` vs `'B'` parity.
2. **`tasks.test.ts`**:
   - Task creation, subtask completion count (`2/5`), filtering by status/subject/priority/due range, and `ON DELETE SET NULL` when subject archived/deleted.
3. **`grades.test.ts`**:
   - Weighted average calculation, IB 1–7 clamping, EE/TOK bonus matrix (`A+A=3`, `B+C=2`, `D+D=0`, `E=failing/0`), predicted total with `0`, `4`, `6`, and `7` counted subjects (`countedSubjectsWarning`), `countsTowardTotal` filtering, and non-IB scales (`percentage`, `custom_max`, `showIbTotal: false`).
4. **`scheduler.test.ts`**:
   - Exact lead-time firing (`1440m`, `60m`), **no duplicate delivery** when `dedupe_key` exists in `notification_log`.
   - **Catch-up grouping**: 3 missed reminders during sleep produce 1 `catchup_summary` notification.
   - **Quiet hours**: overnight (`22:00`–`07:00`) and daytime ranges suppress delivery.
   - **DST fall-back**: repeated `01:30` local time does not fire daily summary or class reminder twice.
   - **Snooze**: snoozed reminder re-triggers only after `snoozed_until`.
5. **`migrations.test.ts`**:
   - Fresh DB applies `0001_initial.sql` and `0002_user_subjects.sql` cleanly; re-running migrator is idempotent; foreign keys enforced; upgrading an existing v1 DB preserves all linked tasks/grades/slots and maps legacy color tokens to hex.
6. **`backupRecovery.test.ts`**:
   - JSON export/import round-trip preserves all tables (including legacy v1 export bundle import); corrupt DB triggers quarantine + restore from valid backup.
7. **`i18nParity.test.ts`**:
   - 100% key and `{{placeholder}}` parity across `en`, `vi`, and `zh-CN`.
8. **`subjects.test.ts` & `seed.test.ts`**:
   - User-defined subject CRUD, duplicate active-name conflict check, `shortName <= 6` & hex color validation, Up/Down reorder, archive/restore, `getLinkedCounts`, `deletePermanent` confirmation cleanup, generic sample data generation from user subjects, and clean `removeSampleData()` preserving real user data.
