# 06 — IPC API Contract

- **Purpose**: Define every IPC channel, TypeScript request/response signature, Zod validation rule, error envelope, and main-to-renderer event exposed via `window.studyPlanner`.
- **Audience**: Preload, main-process IPC, and renderer developers.
- **Prerequisites**: [03-ARCHITECTURE.md](03-ARCHITECTURE.md), [05-DATA-MODEL.md](05-DATA-MODEL.md)
- **Related Docs**: [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md) · [10-SETTINGS-SPEC.md](10-SETTINGS-SPEC.md) · [14-SECURITY-PRIVACY.md](14-SECURITY-PRIVACY.md)

---

## 1. IPC Envelope & Error Model

All `invoke` channels return `Promise<Result<T>>`:

```ts
export type AppErrorCode =
  'VALIDATION_ERROR' | 'NOT_FOUND' | 'CONFLICT' | 'DB_CORRUPTED' | 'DB_ERROR' | 'INTERNAL_ERROR';

export interface AppError {
  code: AppErrorCode;
  messageKey: string; // i18n key under errors.*
  params?: Record<string, string | number>;
  details?: string[];
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };
```

### Validation Rules

1. Every `ipcMain.handle(channel, ...)` handler MUST parse its argument with a `zod` schema from `src/shared/schemas/` before calling any core service.
2. Invalid payloads immediately return `{ ok: false, error: { code: 'VALIDATION_ERROR', messageKey: 'errors.validation.invalidInput', details: [...] } }` without throwing uncaught exceptions.
3. Unknown channels or raw `ipcRenderer` access are never exposed by `preload`.

---

## 2. Channel Inventory (`window.studyPlanner`)

### 2.1 App, Lifecycle & Recovery (`app:*`)

| Channel                  | Request Type                                                         | Response `T`     | Description                                                                                    |
| :----------------------- | :------------------------------------------------------------------- | :--------------- | :--------------------------------------------------------------------------------------------- |
| `app:getBootstrap`       | `void`                                                               | `BootstrapState` | Returns `appVersion`, `locale`, `osPlatform`, `dbHealth`, `hasTray`, `isFirstRun`, `settings`. |
| `app:completeOnboarding` | `OnboardingInput`                                                    | `void`           | Saves language, Week A/B, autostart, user subjects, IB Core toggles, and optional generic sample data. |
| `app:loadSeedData`       | `{ resetExisting: boolean }`                                         | `void`           | Generates sample data from user's subjects (or 3 generic subjects if empty), tagged `is_sample = 1`.   |
| `app:hasSampleData`      | `void`                                                               | `boolean`        | Returns `true` if any `is_sample = 1` record exists in the database.                                   |
| `app:removeSampleData`   | `void`                                                               | `void`           | Deletes all `is_sample = 1` rows across tables while leaving real user data intact.                    |
| `app:recoverDb`          | `{ action: 'restore_backup' \| 'reset_empty'; backupPath?: string }` | `void`           | Resolves DB corruption recovery mode.                                                          |

### 2.2 Subjects & Timetable (`subjects:*`, `timetable:*`)

| Channel                | Request Type                        | Response `T`       | Description                                            |
| :--------------------- | :---------------------------------- | :----------------- | :----------------------------------------------------- |
| `subjects:list`            | `{ includeArchived?: boolean }`     | `SubjectDto[]`           | List user subjects ordered by `sort_order`.                    |
| `subjects:upsert`          | `UpsertSubjectInput`                | `SubjectDto`             | Create or update a subject (duplicate active name -> CONFLICT).|
| `subjects:archive`         | `{ id: string; archived: boolean }` | `void`                   | Archive or restore a subject cleanly.                          |
| `subjects:reorder`         | `{ orderedIds: string[] }`          | `void`                   | Persist `sort_order` after Up/Down reordering.                 |
| `subjects:getLinkedCounts` | `{ id: string }`                    | `SubjectLinkedCountsDto` | Return exact counts of linked tasks, exams, grades, slots, IB, focus. |
| `subjects:deletePermanent` | `{ id: string }`                    | `void`                   | Permanently delete subject + linked tasks/exams/grades/slots/IB items. |
| `timetable:getWeek`    | `{ dateIso: string }`               | `WeekScheduleDto`  | Returns computed Week `A`/`B` and slots for that week. |
| `timetable:upsertSlot` | `UpsertTimetableSlotInput`          | `TimetableSlotDto` | Create or update a timetable slot.                     |
| `timetable:deleteSlot` | `{ id: string }`                    | `void`             | Delete a timetable slot.                               |

### 2.3 Homework / Tasks & Subtasks (`tasks:*`)

| Channel               | Request Type                                       | Response `T`            | Description                                       |
| :-------------------- | :------------------------------------------------- | :---------------------- | :------------------------------------------------ |
| `tasks:list`          | `TaskFilterInput`                                  | `TaskWithSubtasksDto[]` | Filter by status, subjectId, priority, due range. |
| `tasks:upsert`        | `UpsertTaskInput`                                  | `TaskWithSubtasksDto`   | Create/update task and sync reminders.            |
| `tasks:toggleStatus`  | `{ id: string; status: 'pending' \| 'completed' }` | `TaskWithSubtasksDto`   | Toggle task completion and update reminders.      |
| `tasks:delete`        | `{ id: string }`                                   | `void`                  | Delete task and cascade subtasks/reminders.       |
| `tasks:upsertSubtask` | `UpsertSubtaskInput`                               | `SubtaskDto`            | Add, rename, reorder, or toggle a subtask.        |
| `tasks:deleteSubtask` | `{ id: string }`                                   | `void`                  | Delete a subtask.                                 |

### 2.4 Exams (`exams:*`)

| Channel                    | Request Type                     | Response `T`             | Description                                 |
| :------------------------- | :------------------------------- | :----------------------- | :------------------------------------------ |
| `exams:list`               | `{ includeCompleted?: boolean }` | `ExamWithChecklistDto[]` | List exams with revision progress.          |
| `exams:upsert`             | `UpsertExamInput`                | `ExamWithChecklistDto`   | Create/update exam and sync exam reminders. |
| `exams:delete`             | `{ id: string }`                 | `void`                   | Delete exam and its checklist/reminders.    |
| `exams:upsertRevisionItem` | `UpsertRevisionItemInput`        | `ExamRevisionItemDto`    | Add/toggle/delete revision checklist item.  |

### 2.5 Grades (`grades:*`)

| Channel               | Request Type                                      | Response `T`       | Description                                                                       |
| :-------------------- | :------------------------------------------------ | :----------------- | :-------------------------------------------------------------------------------- |
| `grades:getSummary`   | `void`                                            | `GradesSummaryDto` | Returns subject averages, predicted 1–7s, EE/TOK bonus (`0..3`), and total `/45`. |
| `grades:upsert`       | `UpsertGradeInput`                                | `GradeDto`         | Add or edit an assessment/predicted grade.                                        |
| `grades:delete`       | `{ id: string }`                                  | `void`             | Delete a grade entry.                                                             |
| `grades:setCoreBonus` | `{ eeGrade: IbCoreGrade; tokGrade: IbCoreGrade }` | `GradesSummaryDto` | Update EE/TOK letter grades (`A`–`E`) for bonus calculation.                      |

### 2.6 Focus (`focus:*`)

| Channel                | Request Type                                        | Response `T`        | Description                                          |
| :--------------------- | :-------------------------------------------------- | :------------------ | :--------------------------------------------------- |
| `focus:logSession`     | `LogFocusSessionInput`                              | `FocusSessionDto`   | Persist completed or cancelled Pomodoro session.     |
| `focus:listHistory`    | `{ limit?: number; subjectId?: string }`            | `FocusSessionDto[]` | List recent focus sessions + weekly minutes summary. |
| `focus:notifyComplete` | `{ mode: 'work' \| 'short_break' \| 'long_break' }` | `void`              | Trigger native focus-end notification if enabled.    |

### 2.7 IB Tracker & CAS (`ib:*`)

| Channel              | Request Type                                    | Response `T`                    | Description                                                                        |
| :------------------- | :---------------------------------------------- | :------------------------------ | :--------------------------------------------------------------------------------- |
| `ib:listCoreItems`   | `{ category?: 'IA' \| 'EE' \| 'TOK' \| 'CAS' }` | `IbCoreItemWithMilestonesDto[]` | List IA/EE/TOK/CAS items and milestones.                                           |
| `ib:upsertCoreItem`  | `UpsertIbCoreItemInput`                         | `IbCoreItemWithMilestonesDto`   | Create/update core item.                                                           |
| `ib:upsertMilestone` | `UpsertIbMilestoneInput`                        | `IbMilestoneDto`                | Create/toggle/update milestone and sync reminder.                                  |
| `ib:listCasLogs`     | `void`                                          | `CasSummaryDto`                 | Returns all CAS logs and strand hour totals (`creativity`, `activity`, `service`). |
| `ib:upsertCasLog`    | `UpsertCasLogInput`                             | `CasLogDto`                     | Create/update a CAS activity log.                                                  |
| `ib:deleteCasLog`    | `{ id: string }`                                | `void`                          | Delete a CAS log.                                                                  |

### 2.8 Search, Today & Notifications (`search:*`, `today:*`, `notifications:*`)

| Channel                   | Request Type                        | Response `T`                                                         | Description                                                          |
| :------------------------ | :---------------------------------- | :------------------------------------------------------------------- | :------------------------------------------------------------------- |
| `today:getDashboard`      | `{ dateIso: string }`               | `TodayDashboardDto`                                                  | Aggregated today classes, due/overdue tasks, next exams, milestones. |
| `search:query`            | `{ query: string; limit?: number }` | `SearchResultDto[]`                                                  | Offline SQLite search across tasks, exams, subjects, and IB items.   |
| `notifications:sendTest`  | `void`                              | `{ delivered: boolean; permissionStatus: string }`                   | Fires a translated test notification immediately.                    |
| `notifications:getStatus` | `void`                              | `{ supported: boolean; permissionStatus: string; hasTray: boolean }` | Returns OS notification & tray capability status.                    |

### 2.9 Settings, Backup & Export (`settings:*`, `data:*`)

| Channel              | Request Type           | Response `T`                                             | Description                                                                                 |
| :------------------- | :--------------------- | :------------------------------------------------------- | :------------------------------------------------------------------------------------------ |
| `settings:getAll`    | `void`                 | `AppSettings`                                            | Returns full typed settings object merged with defaults.                                    |
| `settings:update`    | `Partial<AppSettings>` | `AppSettings`                                            | Validates and persists settings; applies side effects (locale, tray, autostart, scheduler). |
| `data:exportJson`    | `void`                 | `{ canceled: boolean; filePath?: string }`               | Opens native Save dialog and writes versioned JSON export.                                  |
| `data:importJson`    | `void`                 | `{ canceled: boolean; counts?: Record<string, number> }` | Opens native Open dialog, validates JSON via `zod`, restores in transaction.                |
| `data:listBackups`   | `void`                 | `BackupFileInfo[]`                                       | Lists automatic & manual backups in `userData/backups/`.                                    |
| `data:createBackup`  | `void`                 | `BackupFileInfo`                                         | Triggers an immediate `db.backup()` snapshot.                                               |
| `data:restoreBackup` | `{ fileName: string }` | `void`                                                   | Restores selected backup file after verifying `PRAGMA quick_check`.                         |

---

## 3. Main-to-Renderer Events (`ipcRenderer.on`)

| Event Channel         | Payload Type                           | Trigger                                                                  |
| :-------------------- | :------------------------------------- | :----------------------------------------------------------------------- |
| `event:navigate`      | `{ route: string; entityId?: string }` | User clicked a native notification or tray menu item.                    |
| `event:openQuickAdd`  | `void`                                 | Global quick-add shortcut pressed.                                       |
| `event:dataChanged`   | `{ scopes: string[] }`                 | Main process mutated data (e.g., "Mark Done" clicked on a notification). |
| `event:localeChanged` | `{ locale: SupportedLocale }`          | Language changed via tray or settings.                                   |

---

## Multi-Curriculum IPC Channels (`CR-002`)

| Channel | Payload | Returns |
| :--- | :--- | :--- |
| `programs:listPresets` | none | `ProgramPreset[]` |
| `programs:listInstalled` | `{ enabledOnly?: boolean }` | `ProgramRecordDto[]` |
| `programs:enable` | `{ presetOrProgramId, stageId?, makePrimary? }` | `ProgramRecordDto` |
| `programs:disable` | `{ id }` | `void` (rejects primary program) |
| `programs:setPrimary` | `{ id }` | `ProgramRecordDto` |
| `programs:setStage` | `{ programId, stageId }` | `void` |
| `programs:duplicateAsCustom` | `{ sourceId, customName }` | `ProgramRecordDto` |
| `programs:saveCustom` | `{ programId, name, definition }` | `ProgramRecordDto` |
| `programs:resetToPreset` | `{ id }` | `ProgramRecordDto` |
| `programs:deleteCustom` | `{ id }` | `void` |
| `programs:exportCustomJson` | `{ id }` | JSON string |
| `programs:importCustomJson` | `{ jsonText }` | `ProgramRecordDto` |
| `programs:listTerms` / `upsertTerm` / `deleteTerm` | Term DTO / ID | `TermDto[]` / `TermDto` / `void` |
| `programs:listTargets` / `upsertTarget` / `deleteTarget` | Subject ID / Target input | `TargetDto[]` / `TargetDto` / `void` |
| `programs:listTrackerItems` / `upsertTrackerItem` / `deleteTrackerItem` | Program ID / Item input | `ProgramTrackerItemDto[]` / item / `void` |
| `grades:getMultiSummary` | none | `ProgramGradesSummaryDto[]` |
