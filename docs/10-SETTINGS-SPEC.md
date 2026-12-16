# 10 — Settings Specification

- **Purpose**: Define every application setting with its exact key, type, default, allowed values, side effects, restart requirement, and grouped Settings UI layout.
- **Audience**: Core, main, renderer, and QA engineers.
- **Prerequisites**: [02-REQUIREMENTS.md](02-REQUIREMENTS.md), [05-DATA-MODEL.md](05-DATA-MODEL.md), [08-SCHEDULER-NOTIFICATIONS.md](08-SCHEDULER-NOTIFICATIONS.md)
- **Related Docs**: [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md) · [09-I18N.md](09-I18N.md)

---

## 1. Settings Screen Layout

The Settings screen (`src/renderer/features/settings/`) uses a two-column layout:

- **Left Sidebar**: 9 grouped category tabs:
  1. General
  2. Startup & Background
  3. Notifications
  4. Timetable
  5. Focus
  6. Grades
  7. Data & Backup
  8. Shortcuts
  9. About
- **Right Pane**: Immediate-save controls (auto-persisted via `settings:update` on change or blur; numeric/time inputs debounced 300ms with inline validation).

---

## 2. Complete Settings Catalog

### Group 1: General (`general.*`)

| Key                      | Type     | Default            | Allowed Values                                                                           | Where Applied                                     | Restart Needed? |
| :----------------------- | :------- | :----------------- | :--------------------------------------------------------------------------------------- | :------------------------------------------------ | :-------------- |
| `general.language`       | `string` | OS detected (`en`) | `'en' \| 'vi' \| 'zh-CN'`                                                                | Main (`i18next`, Tray) + Renderer (`i18next`)     | No              |
| `general.theme`          | `string` | `'system'`         | `'light' \| 'dark' \| 'system'`                                                          | Renderer `data-theme` + `nativeTheme.themeSource` | No              |
| `general.firstDayOfWeek` | `number` | `1` (Monday)       | `1` (Mon) or `7` (Sun)                                                                   | Timetable grid & calendar pickers                 | No              |
| `general.timeFormat`     | `string` | `'24h'`            | `'12h' \| '24h'`                                                                         | `Intl.DateTimeFormat` across all screens          | No              |
| `general.dateFormat`     | `string` | `'auto'`           | `'auto' \| 'YYYY-MM-DD' \| 'DD/MM/YYYY' \| 'MM/DD/YYYY'`                                 | Date formatter helper                             | No              |
| `general.defaultScreen`  | `string` | `'today'`          | `'today' \| 'timetable' \| 'homework' \| 'exams' \| 'grades' \| 'focus' \| 'ib-tracker'` | Initial route on cold start                       | No              |

### Group 2: Subjects (UI Management Tab)

Displays `SubjectsManager` (in Settings right after General): add, edit, Up/Down reorder, pick 12-color palette or custom hex, toggle `countsTowardTotal`, archive/restore, permanently delete (showing linked counts), and re-open the 4-step Subject Setup Wizard anytime.

### Group 3: Startup & Background (`startup.*`)

| Key                      | Type      | Default | Allowed Values  | Where Applied                                                                 | Restart Needed? |
| :----------------------- | :-------- | :------ | :-------------- | :---------------------------------------------------------------------------- | :-------------- |
| `startup.launchAtLogin`  | `boolean` | `false` | `true \| false` | Main `autostartManager` (Win/macOS `loginItemSettings`, Linux `.desktop`)     | No              |
| `startup.startMinimized` | `boolean` | `true`  | `true \| false` | Main `lifecycle.ts` (`--minimized` flag at login)                             | Next login      |
| `startup.closeToTray`    | `boolean` | `true`  | `true \| false` | Main `window.on('close')` (overridden safely if `hasTray === false` on Linux) | No              |

### Group 3: Notifications (`notifications.*`)

| Key                                  | Type       | Default              | Allowed Values          | Where Applied                             | Restart Needed? |
| :----------------------------------- | :--------- | :------------------- | :---------------------- | :---------------------------------------- | :-------------- |
| `notifications.masterEnabled`        | `boolean`  | `true`               | `true \| false`         | Pure scheduler + Main notifier            | No              |
| `notifications.types.tasks`          | `boolean`  | `true`               | `true \| false`         | Task deadline & overdue reminders         | No              |
| `notifications.types.exams`          | `boolean`  | `true`               | `true \| false`         | Exam reminders                            | No              |
| `notifications.types.classes`        | `boolean`  | `true`               | `true \| false`         | Week A/B class reminders                  | No              |
| `notifications.types.ibMilestones`   | `boolean`  | `true`               | `true \| false`         | IB Core milestone reminders               | No              |
| `notifications.types.dailySummary`   | `boolean`  | `true`               | `true \| false`         | Daily morning/evening summary             | No              |
| `notifications.types.focusEnd`       | `boolean`  | `true`               | `true \| false`         | Pomodoro phase completion                 | No              |
| `notifications.taskLeadMinutes`      | `number[]` | `[1440, 60]`         | Array of positive ints  | Reminder generation on task upsert        | No              |
| `notifications.examLeadMinutes`      | `number[]` | `[10080, 1440, 120]` | Array of positive ints  | Reminder generation on exam upsert        | No              |
| `notifications.classReminderMinutes` | `number`   | `10`                 | `0..60`                 | Scheduler class reminder offset           | No              |
| `notifications.dailySummaryTime`     | `string`   | `'08:00'`            | `'HH:mm'` 24h           | Scheduler daily summary trigger           | No              |
| `notifications.quietHoursEnabled`    | `boolean`  | `false`              | `true \| false`         | Pure scheduler quiet-hours check          | No              |
| `notifications.quietHoursStart`      | `string`   | `'22:00'`            | `'HH:mm'`               | Pure scheduler                            | No              |
| `notifications.quietHoursEnd`        | `string`   | `'07:00'`            | `'HH:mm'`               | Pure scheduler                            | No              |
| `notifications.soundEnabled`         | `boolean`  | `true`               | `true \| false`         | `Notification({ silent: !soundEnabled })` | No              |
| `notifications.snoozeDurations`      | `number[]` | `[10, 30, 60]`       | Positive ints (minutes) | Snooze options on notifications           | No              |

_Action Controls in Group 3_: **"Send Test Notification"** button (`notifications:sendTest`) and read-only **OS Permission Status** badge (`notifications:getStatus`).

### Group 4: Timetable (`timetable.*`)

| Key                              | Type       | Default                     | Allowed Values     | Where Applied                     | Restart Needed? |
| :------------------------------- | :--------- | :-------------------------- | :----------------- | :-------------------------------- | :-------------- |
| `timetable.weekAbStartDate`      | `string`   | Current Monday `YYYY-MM-DD` | Valid `YYYY-MM-DD` | Core `weekAbCalculator`           | No              |
| `timetable.weekAbStartType`      | `string`   | `'A'`                       | `'A' \| 'B'`       | Core `weekAbCalculator`           | No              |
| `timetable.schoolDays`           | `number[]` | `[1, 2, 3, 4, 5]`           | Subset of `[1..7]` | Timetable grid columns            | No              |
| `timetable.defaultPeriodMinutes` | `number`   | `50`                        | `15..180`          | Default duration when adding slot | No              |

### Group 5: Focus (`focus.*`)

| Key                       | Type      | Default | Allowed Values  | Where Applied                    | Restart Needed? |
| :------------------------ | :-------- | :------ | :-------------- | :------------------------------- | :-------------- |
| `focus.workMinutes`       | `number`  | `25`    | `5..120`        | Pomodoro timer store             | No              |
| `focus.shortBreakMinutes` | `number`  | `5`     | `1..30`         | Pomodoro timer store             | No              |
| `focus.longBreakMinutes`  | `number`  | `15`    | `5..60`         | Pomodoro timer store             | No              |
| `focus.longBreakInterval` | `number`  | `4`     | `2..8`          | Work sessions before long break  | No              |
| `focus.autoStartNext`     | `boolean` | `false` | `true \| false` | Auto-start break/work transition | No              |

### Group 7: Grades & IB Core (`grades.*`, `ibCore.*`)

| Key                      | Type      | Default     | Allowed Values                         | Where Applied                     | Restart Needed? |
| :----------------------- | :-------- | :---------- | :------------------------------------- | :-------------------------------- | :-------------- |
| `grades.gradingScale`    | `string`  | `'ib_1_7'`  | `'ib_1_7' \| 'percentage' \| 'custom_max'` | Core grade summary calculator     | No              |
| `grades.customMaxGrade`  | `number`  | `100`       | `1..1000`                              | Custom scale conversion           | No              |
| `grades.showIbTotal`     | `boolean` | `true`      | `true \| false`                        | Show/hide `/45` & EE/TOK summary  | No              |
| `grades.eeGrade`         | `string`  | `'B'`       | `'A' \| 'B' \| 'C' \| 'D' \| 'E'`      | Core IB 45-pt bonus matrix        | No              |
| `grades.tokGrade`        | `string`  | `'B'`       | `'A' \| 'B' \| 'C' \| 'D' \| 'E'`      | Core IB 45-pt bonus matrix        | No              |
| `grades.targetTotal`     | `number`  | `38`        | `1..45`                                | Grades dashboard target indicator | No              |
| `ibCore.eeEnabled`       | `boolean` | `true`      | `true \| false`                        | IB Tracker EE tab visibility      | No              |
| `ibCore.tokEnabled`      | `boolean` | `true`      | `true \| false`                        | IB Tracker TOK tab visibility     | No              |
| `ibCore.casEnabled`      | `boolean` | `true`      | `true \| false`                        | IB Tracker CAS tab visibility     | No              |

### Group 7: Data & Backup (`data.*`)

| Key                         | Type      | Default | Allowed Values  | Where Applied                  | Restart Needed? |
| :-------------------------- | :-------- | :------ | :-------------- | :----------------------------- | :-------------- |
| `data.autoBackupEnabled`    | `boolean` | `true`  | `true \| false` | Main DB startup backup routine | No              |
| `data.backupRetentionCount` | `number`  | `7`     | `1..30`         | Main backup pruning            | No              |

_Action Controls_: **Export JSON** (`data:exportJson`), **Import JSON** (`data:importJson`), **Create Backup Now** (`data:createBackup`), **Restore from Backup** (`data:restoreBackup`), **Load Sample Data** (`app:loadSeedData`), **Remove Sample Data** (`app:removeSampleData`, shown when `is_sample` rows exist), and **Open Data Folder** (read-only path display).

### Group 8: Shortcuts (`shortcuts.*`)

| Key                        | Type             | Default           | Allowed Values                        | Where Applied                  | Restart Needed? |
| :------------------------- | :--------------- | :---------------- | :------------------------------------ | :----------------------------- | :-------------- |
| `shortcuts.globalQuickAdd` | `string \| null` | `null` (Disabled) | Electron accelerator string or `null` | Main `globalShortcut.register` | No              |

_Display Table in Group 8_: Read-only reference of in-app shortcuts (`Ctrl/Cmd+K`, `Ctrl/Cmd+N`, `Ctrl/Cmd+1..7`, `Ctrl/Cmd+,`).

### Group 9: About

Displays: App Name, Version (`app.getVersion()`), Electron/Node/SQLite versions, Offline Mode status badge (`100% Local`), License (`MIT`), and a button to open the built-in **User Manual** (`docs/25-USER-MANUAL.md` rendered offline).

---

## Program & Grading (`profile` Settings Group — `CR-002`)

| Key | Type | Default | Applied Where | Restart |
| :--- | :--- | :--- | :--- | :---: |
| `profile.primaryProgramId` | `string` | `'ib-dp'` (or chosen in wizard) | Grades summary, Program Tracker sidebar, Subject defaults | No |
| `profile.enabledProgramIds` | `string[]` | `['ib-dp']` | Multi-program summaries, Subject pickers | No |
| `profile.stageByProgram` | `Record<string, string>` | `{}` | Settings -> Program & Grading | No |
| `profile.academicYearStart` | `YYYY-MM-DD` | `<year>-09-01` | Term generation & roll-up | No |

Includes: Primary/additional program management, verified badge + `lastReviewed` + estimate disclaimer, **Duplicate as Custom Program**, **Edit Custom Program** (scales, bands, rounding, pass mark, assessment categories/coefficients, term roll-up, live preview), JSON import/export, reset to preset, and academic term editor.
