# 07 — Feature Specifications

- **Purpose**: Detail every module/screen: purpose, data sources, user flows, empty/loading/error states, validation rules, edge cases, shortcuts, requirement IDs, and i18n keys.
- **Audience**: Core, renderer, and QA engineers, plus future Google Stitch UI designers.
- **Prerequisites**: [01-PRODUCT-SPEC.md](01-PRODUCT-SPEC.md), [02-REQUIREMENTS.md](02-REQUIREMENTS.md), [05-DATA-MODEL.md](05-DATA-MODEL.md), [06-IPC-API-CONTRACT.md](06-IPC-API-CONTRACT.md)
- **Related Docs**: [09-I18N.md](09-I18N.md) · [10-SETTINGS-SPEC.md](10-SETTINGS-SPEC.md) · [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md)

---

## 1. Today Dashboard (`today`)

- **Requirements**: `FR-007`
- **Purpose**: Single-glance daily command center showing Week A/B status, today's classes, due/overdue tasks, upcoming exams, and nearest IB milestones.
- **Data**: `today:getDashboard` (`TodayDashboardDto`).
- **User Flows**:
  1. Open app -> see greeting with current date (`Intl.DateTimeFormat`), Week `A`/`B` badge, and 4 summary cards.
  2. Click task checkbox -> calls `tasks:toggleStatus` -> updates card immediately.
  3. Click "+ Quick Add Task" -> opens task modal pre-filled with today's date.
- **States**:
  - _Loading_: Skeleton placeholders for the 4 cards.
  - _Empty_: Each card shows a calm empty state (e.g., `modules.today.noClassesToday`, `modules.today.noTasksDue`).
  - _Error_: Inline retry banner with translated error message.
- **Edge Cases**: Non-school day (e.g., Sunday) shows "No classes scheduled today"; overdue tasks appear in a distinct warning section above today's tasks.
- **Shortcuts**: `Ctrl/Cmd+1` navigate here; `Ctrl/Cmd+N` quick-add task.
- **i18n Keys**: `modules.today.title`, `modules.today.weekBadge`, `modules.today.classesTitle`, `modules.today.overdueTasks`, `modules.today.dueToday`, `modules.today.upcomingExams`, `modules.today.ibMilestones`, `modules.today.noClassesToday`, `modules.today.noTasksDue`.

---

## 2. Timetable (`timetable`)

- **Requirements**: `FR-008`, `FR-009`, `FR-010`
- **Purpose**: Weekly schedule grid supporting IB Week A/B rotation and subject management.
- **Data**: `subjects:list`, `timetable:getWeek`, `timetable:upsertSlot`, `timetable:deleteSlot`.
- **User Flows**:
  1. Toggle between Current Week, Week A, Week B, or navigate Prev/Next week.
  2. Click empty cell or "+ Add Class" -> select Subject (from active user subjects), Week (`A`/`B`/`BOTH`), Day (`1..7`), Period, Start/End time (`HH:mm`), optional room override -> save.
  3. Open **Settings -> Subjects** ("Manage Subjects") to create, edit, Up/Down reorder, recolor (12 curated palette swatches + custom hex), archive/restore, or permanently delete subjects with linked-record confirmation (`SL`/`HL`/`NONE`, IB Group, `countsTowardTotal`, teacher, room).
  4. With 0 subjects, Timetable renders `ZeroSubjectsEmptyState` linking directly to the Setup Wizard.
- **Validation**: `end_time > start_time`; `short_code` 1–8 chars; `period_index >= 1`. Warn (do not block) on overlapping slot times in the same week/day.
- **Edge Cases**: Crossing DST boundary between `week_ab_start_date` and target date must still compute exact calendar week parity using local calendar days (UTC midnight date-diff, never raw 7×86400s epoch division).
- **Shortcuts**: `Ctrl/Cmd+2` navigate here; `Left`/`Right` arrow keys step weeks when grid is focused.
- **i18n Keys**: `modules.timetable.title`, `modules.timetable.weekA`, `modules.timetable.weekB`, `modules.timetable.bothWeeks`, `modules.timetable.addSlot`, `modules.timetable.manageSubjects`, `modules.timetable.noSlots`.

---

## 3. Homework & Tasks (`homework`)

- **Requirements**: `FR-011`, `FR-012`
- **Purpose**: Manage homework assignments with subjects, priorities, due dates, and subtasks.
- **Data**: `tasks:list`, `tasks:upsert`, `tasks:toggleStatus`, `tasks:delete`, `tasks:upsertSubtask`, `tasks:deleteSubtask`.
- **User Flows**:
  1. Filter by Status (`pending`/`completed`/`all`), Subject, Priority (`low`/`medium`/`high`), or Due Range (`overdue`, `today`, `this_week`).
  2. Create/Edit task -> Title, Subject (optional), Due Date/Time, Priority, Estimated Minutes, Description.
  3. Expand task detail -> add/check/reorder/delete subtasks; parent displays `completedCount/totalCount`.
- **Validation**: `title` required (1–200 chars); `estimated_minutes` positive integer if set.
- **Edge Cases**: Deleting a subject sets `subject_id = NULL` on linked tasks (`ON DELETE SET NULL`) rather than deleting homework.
- **Shortcuts**: `Ctrl/Cmd+3` navigate here; `Ctrl/Cmd+N` new task.
- **i18n Keys**: `modules.homework.title`, `modules.homework.addTask`, `modules.homework.subtasks`, `modules.homework.priority.low`, `modules.homework.priority.medium`, `modules.homework.priority.high`, `modules.homework.empty`.

---

## 4. Exams (`exams`)

- **Requirements**: `FR-013`
- **Purpose**: Track upcoming IB exams/mocks with countdowns and per-exam revision checklists.
- **Data**: `exams:list`, `exams:upsert`, `exams:delete`, `exams:upsertRevisionItem`.
- **User Flows**:
  1. View upcoming exams sorted by `exam_at` with relative countdown (`Intl.RelativeTimeFormat`).
  2. Add/Edit exam -> Subject, Title, Paper Name, Date/Time, Duration (minutes), Location, Syllabus Notes.
  3. Add revision checklist topics inside an exam card and check them off to update readiness `%`.
- **Validation**: `subject_id` required; `exam_at` valid ISO datetime; `duration_minutes >= 1`.
- **Edge Cases**: Past exams automatically show "Past / Mark Completed" action; deleting an exam cascades its revision items and cancels pending exam reminders.
- **Shortcuts**: `Ctrl/Cmd+4` navigate here.
- **i18n Keys**: `modules.exams.title`, `modules.exams.addExam`, `modules.exams.paper`, `modules.exams.location`, `modules.exams.revisionChecklist`, `modules.exams.readiness`, `modules.exams.empty`.

---

## 5. Grades (`grades`)

- **Requirements**: `FR-014`, `FR-015`
- **Purpose**: Track subject assessments and compute the IB 45-point predicted score.
- **Data**: `grades:getSummary`, `grades:upsert`, `grades:delete`, `grades:setCoreBonus`.
- **User Flows**:
  1. View top summary card: Subject Points (`/42`) + EE/TOK Bonus (`0..3`) = Predicted Total (`/45`).
  2. Select EE letter grade (`A`–`E`) and TOK letter grade (`A`–`E`); pure core matrix computes `0..3` bonus (or `0` / failing condition warning if `E` in either).
  3. Add assessment per subject: Title, Type (`ia`/`test`/`mock`/`predicted`/`other`), IB Grade (`1..7`) and/or raw Score/Max Score, Weight.
- **Validation**: `ib_grade` integer `1..7` if provided; `max_score > 0` if `score` provided; at least one of `ib_grade` or `score` required.
- **Edge Cases**: Any number of `countsTowardTotal` subjects is supported (warning shown when `showIbTotal` is true and counted subjects `!== 6`). Non-IB students can disable `showIbTotal` and switch `gradingScale` (`ib_1_7`, `percentage`, `custom_max`) in Settings -> Grades. Zero subjects renders `ZeroSubjectsEmptyState`.
- **Shortcuts**: `Ctrl/Cmd+5` navigate here.
- **i18n Keys**: `modules.grades.title`, `modules.grades.predictedTotal`, `modules.grades.coreBonus`, `modules.grades.addAssessment`, `modules.grades.eeGrade`, `modules.grades.tokGrade`, `modules.grades.empty`.

---

## 6. Focus / Pomodoro (`focus`)

- **Requirements**: `FR-016`
- **Purpose**: Distraction-free Pomodoro timer linked to tasks or subjects, logging study time locally.
- **Data**: `focus:logSession`, `focus:listHistory`, `focus:notifyComplete`.
- **User Flows**:
  1. Choose mode (`work`, `short_break`, `long_break`) using durations from Settings.
  2. Optionally link a pending Task or Subject.
  3. Start -> Pause/Resume -> Reset or Complete. On completion, timer calls `focus:logSession` and `focus:notifyComplete`, then auto-advances to break/work if configured.
- **Edge Cases**: Closing window to tray while timer is running keeps timer state accurate using wall-clock `targetEndTimestamp` rather than `setInterval` tick counting, preventing drift when throttled in background.
- **Shortcuts**: `Ctrl/Cmd+6` navigate here; `Space` start/pause when Focus view is active.
- **i18n Keys**: `modules.focus.title`, `modules.focus.work`, `modules.focus.shortBreak`, `modules.focus.longBreak`, `modules.focus.start`, `modules.focus.pause`, `modules.focus.reset`, `modules.focus.linkTask`, `modules.focus.history`.

---

## 7. IB Tracker (`ib-tracker`)

- **Requirements**: `FR-017`, `FR-018`
- **Purpose**: Dedicated tracker for IB Core requirements: Internal Assessments (IA), Extended Essay (EE), Theory of Knowledge (TOK), and Creativity, Activity, Service (CAS).
- **Data**: `ib:listCoreItems`, `ib:upsertCoreItem`, `ib:upsertMilestone`, `ib:listCasLogs`, `ib:upsertCasLog`, `ib:deleteCasLog`.
- **User Flows**:
  1. Tabs: `IA` (always shown) plus configurable Core tabs (`EE`, `TOK`, `CAS` toggled via `settings.ibCore`). Both `IA` and `EE` allow linking to any user subject from the live subjects table.
  2. In `IA`/`EE`/`TOK`: create items, set status (`not_started`, `in_progress`, `submitted`, `completed`), add dated milestones (which generate reminders).
  3. In `CAS`: log activities with Strand (`creativity`/`activity`/`service`), Date, Hours (`> 0`), Supervisor, Reflection; view strand hour totals.
  4. No prebuilt subject-specific IA items are hardcoded.
- **Validation**: `hours > 0` (max `24` per single entry warning); `activity_date` valid `YYYY-MM-DD`.
- **Shortcuts**: `Ctrl/Cmd+7` navigate here.
- **i18n Keys**: `modules.ibTracker.title`, `modules.ibTracker.tabs.ia`, `modules.ibTracker.tabs.ee`, `modules.ibTracker.tabs.tok`, `modules.ibTracker.tabs.cas`, `modules.ibTracker.cas.creativity`, `modules.ibTracker.cas.activity`, `modules.ibTracker.cas.service`, `modules.ibTracker.addMilestone`, `modules.ibTracker.logCas`.

---

## 8. Quick Search (`search`)

- **Requirements**: `FR-019`
- **Purpose**: Instant offline search across tasks, exams, subjects, and IB items.
- **Data**: `search:query`.
- **User Flows**: Press `Ctrl/Cmd+K` anywhere -> type query -> arrow keys select result -> `Enter` navigates to target module and highlights item -> `Esc` closes modal.
- **Edge Cases**: Empty query shows recent/suggested items; query < 2 chars waits or matches prefix cleanly.
- **i18n Keys**: `modules.search.placeholder`, `modules.search.noResults`, `modules.search.hint`.

---

## 9. Settings (`settings`)

- **Requirements**: `FR-029`, `FR-031`, `FR-032`
- **Purpose**: Grouped configuration for all app behaviors, notifications, timetable, focus, grades, and data management.
- **Full Specification**: See [10-SETTINGS-SPEC.md](10-SETTINGS-SPEC.md).

---

## 10. Onboarding & Recovery (`onboarding`)

- **Requirements**: `FR-002`, `FR-003`, `FR-033`
- **Purpose**: First-run setup wizard and DB corruption recovery screen.
- **User Flows**:
  - _First Run / Re-openable Setup Wizard_: Step 1 Language, Week A/B Start Date & Type, and start choice (**IB Diploma Preset** / **Start from Blank List** / **Skip for Now**) -> Step 2 (6 IB groups with translated quick-pick chips + free text, OR blank 1-by-1 add) -> Step 3 Review, Up/Down reorder, 12-color palette + custom hex -> Step 4 IB Core toggles (`EE`/`TOK`/`CAS`), Launch at Login opt-in, and optional generic sample data generated from the user's own subjects.
  - _Corrupted DB_: Displays quarantined file path, lists available valid backups with timestamps, plus "Import JSON" and "Start Fresh" options.
- **i18n Keys**: `modules.onboarding.welcome`, `modules.onboarding.stepLanguage`, `modules.onboarding.stepTimetable`, `modules.onboarding.stepStartup`, `modules.onboarding.stepSeed`, `modules.recovery.title`, `modules.recovery.restoreBackup`, `modules.recovery.startFresh`.

---

## 11. Keyboard Shortcuts

- **Requirements**: `FR-030`
- **Defaults**:
  - `Ctrl/Cmd+K`: Open Quick Search
  - `Ctrl/Cmd+N`: New Task modal
  - `Ctrl/Cmd+1`..`7`: Switch primary modules (Today, Timetable, Homework, Exams, Grades, Focus, IB Tracker)
  - `Ctrl/Cmd+,`: Open Settings
  - Optional Global Shortcut (default `Disabled`, user-configurable e.g. `CommandOrControl+Shift+Space`): Focus window and open Quick-Add Task modal.

---

## 11. Multi-Curriculum Adaptation (`CR-002`)

- **Onboarding Wizard**: Step 1 presents searchable, region-filtered `ProgramPreset` cards (Vietnam, China, IB, UK, Cambridge, Edexcel, US, Custom, plus Tier 2), a stage picker, and an optional second program selector. Step 2 provides program-specific subject suggestion chips (free text always allowed; IB retains its 6-group preset flow). Step 3 allows editing terms pre-filled from the preset.
- **Grades Screen**: Renders strictly separated per-program summary cards for enabled programs (never mixing scores between programs), shows the visible *"Estimate. Check your school or exam board for official rules."* banner, adapts score entry controls to the selected subject's scale (numeric range/decimals, band picker, or IB 1–7), displays term averages + year roll-up + target gap, and provides Vietnam's interactive 3-subject combination helper.
- **Program Tracker**: Adapts the sidebar label and icon to the active primary program (`IB Tracker` with IA/EE/TOK/CAS for IB; template-based milestone tracker for Vietnam/UK/China/US; hidden when the active program has no templates and no user items).
