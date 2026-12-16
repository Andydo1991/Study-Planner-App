# 08 — Scheduler, Background Mode, & Notifications

- **Purpose**: Specify the offline scheduler architecture, pure reminder-computation contract, catch-up grouping, quiet hours, DST/timezone rules, tray/autostart behavior, and OS-specific notification details.
- **Audience**: Core, main-process, and QA engineers.
- **Prerequisites**: [02-REQUIREMENTS.md](02-REQUIREMENTS.md), [03-ARCHITECTURE.md](03-ARCHITECTURE.md), [05-DATA-MODEL.md](05-DATA-MODEL.md)
- **Related Docs**: [10-SETTINGS-SPEC.md](10-SETTINGS-SPEC.md) · [12-BUILD-PACKAGING-CI.md](12-BUILD-PACKAGING-CI.md) · [26-TROUBLESHOOTING.md](26-TROUBLESHOOTING.md)

---

## 1. Architecture Overview

1. **Main-Process Ticker (`src/main/scheduler/schedulerRunner.ts`)**:
   - Runs a `setInterval` every **30 seconds** while the app is alive (even when the window is closed to tray).
   - Also triggers immediately on:
     - App startup (after DB & migrations complete)
     - `powerMonitor.on('resume')` (laptop wake from sleep)
     - Settings update (e.g., quiet hours or lead times changed)
2. **Persistence & Deduplication**:
   - All scheduled reminders live in SQLite `reminders`.
   - Every delivery attempt (or quiet-hours suppression) inserts a row into `notification_log` with a unique `dedupe_key` (e.g., `task:<id>:lead_1440:<due_at>` or `daily_summary:2026-12-14`).
   - Before firing, the scheduler checks `notification_log` so a reminder is **never sent twice**, even across restarts or clock ticks.

---

## 2. Reminder Types

| Type                | `entity_type`    | Trigger Source                                           | Config Key(s)                                                                            |
| :------------------ | :--------------- | :------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| **Task Deadlines**  | `task`           | `due_at - leadMinutes` and `due_at` (overdue)            | `notifications.types.tasks`, `notifications.taskLeadMinutes` (e.g. `[1440, 60]`)         |
| **Exams**           | `exam`           | `exam_at - leadMinutes`                                  | `notifications.types.exams`, `notifications.examLeadMinutes` (e.g. `[10080, 1440, 120]`) |
| **Class Reminders** | `timetable_slot` | Week A/B aware: `slot.start_time - classReminderMinutes` | `notifications.types.classes`, `notifications.classReminderMinutes` (default `10`)       |
| **IB Milestones**   | `ib_milestone`   | `due_at - leadMinutes`                                   | `notifications.types.ibMilestones`                                                       |
| **Daily Summary**   | `daily_summary`  | Once per local day at `dailySummaryTime` (`HH:mm`)       | `notifications.types.dailySummary`, `notifications.dailySummaryTime`                     |
| **Focus Timer End** | `focus_session`  | Triggered immediately when Pomodoro phase completes      | `notifications.types.focusEnd`                                                           |

---

## 3. Pure Reminder-Computation Contract (`src/core/scheduler/`)

### Inputs & Outputs

```ts
export interface ComputeRemindersInput {
  nowUtcIso: string;
  localTzOffsetMinutes: number;
  localDateStr: string; // 'YYYY-MM-DD' in user's local timezone
  localTimeStr: string; // 'HH:mm' in user's local timezone
  lastTickUtcIso: string | null; // Used to detect sleep/wake or cold-start gap
  catchUpWindowMinutes: number; // Default: 4320 (72 hours)
  pendingReminders: ReminderRecord[];
  sentDedupeKeys: Set<string>;
  settings: NotificationSettings;
}

export interface PlannedNotification {
  kind: 'single' | 'catchup_summary';
  reminderIds: string[];
  dedupeKey: string;
  titleKey: string;
  bodyKey: string;
  bodyParams: Record<string, string | number>;
  route: string;
  entityId?: string;
  supportsActions: boolean;
}

export interface ComputeRemindersOutput {
  toDeliver: PlannedNotification[];
  toSuppressQuietHours: { reminderId: string; dedupeKey: string }[];
  toExpireTooOld: string[]; // Missed beyond catchUpWindowMinutes
}
```

### Pure Computation Pseudocode

```text
FUNCTION computeDueNotifications(input):
  if NOT input.settings.masterEnabled:
    return empty output

  due = []
  expired = []
  for r in input.pendingReminders:
    effectiveTrigger = r.status == 'snoozed' ? r.snoozed_until : r.trigger_at
    if effectiveTrigger > input.nowUtcIso:
      continue
    if input.sentDedupeKeys.has(buildDedupeKey(r)):
      continue
    ageMinutes = diffMinutes(input.nowUtcIso, effectiveTrigger)
    if ageMinutes > input.catchUpWindowMinutes:
      expired.push(r.id)
      continue
    due.push(r)

  if isWithinQuietHours(input.localTimeStr, input.settings):
    return { toDeliver: [], toSuppressQuietHours: map(due), toExpireTooOld: expired }

  // Catch-up grouping: if > 1 reminder became due more than 5 minutes ago (e.g., sleep/closed)
  staleDue = due.filter(r => diffMinutes(input.nowUtcIso, effectiveTrigger(r)) > 5)
  freshDue = due.filter(r => diffMinutes(input.nowUtcIso, effectiveTrigger(r)) <= 5)

  toDeliver = []
  if staleDue.length > 1:
    toDeliver.push(buildCatchUpSummary(staleDue)) // ONE grouped notification
  else:
    toDeliver.push(...staleDue.map(buildSingle))

  toDeliver.push(...freshDue.map(buildSingle))
  return { toDeliver, toSuppressQuietHours: [], toExpireTooOld: expired }
```

### Quiet Hours & DST Rules

- **Quiet Hours**: Supports overnight ranges (e.g., `22:00` to `07:00` means `time >= 22:00 OR time < 07:00`) as well as same-day ranges (`13:00` to `14:00`).
- **DST / Timezone Safety**:
  - Task/Exam `trigger_at` is computed in UTC from the stored UTC `due_at`/`exam_at`.
  - Class reminders & Daily Summary use `localDateStr` + `localTimeStr` evaluated on each tick, keyed by `dedupe_key = "daily_summary:2026-12-14"` or `"class:<slot_id>:2026-12-14"`. Even if DST shifts the clock back 1 hour (repeating `01:30`), the `dedupe_key` prevents sending twice.

---

## 4. Snooze & Actions

- **Snooze**: Supported snooze durations from Settings (default `[10, 30, 60]` minutes). Updates `reminders.status = 'snoozed'` and `snoozed_until = now + snoozeMinutes`.
- **Mark Done**: On supported platforms, clicking "Mark Done" updates `tasks.status = 'completed'` (or milestone `is_completed = 1`), logs `action_taken = 'marked_done'` in `notification_log`, and emits `event:dataChanged` to the renderer.
- **Click**: Focuses existing window (or creates it if closed to tray) and emits `event:navigate` with `{ route, entityId }`.

---

## 5. Per-OS Tray, Autostart, & Notification Behavior

| Feature            | Windows 10/11                                                                                                                                                                           | macOS (Intel & Apple Silicon)                                                                                                                                    | Linux (x64 `.deb`)                                                                                                                                                                                                                                         |
| :----------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Notifications**  | Electron `Notification` requires `app.setAppUserModelId('com.studyplanner.app')` set before `app.whenReady()`.                                                                          | Uses macOS Notification Center. `Notification.isSupported()` checked; if user denies in System Settings, Settings UI displays "Blocked by OS" with instructions. | Uses `libnotify` (`notify-send` / D-Bus `org.freedesktop.Notifications`). `.deb` declares `libnotify4` / `libnotify-bin` dependency.                                                                                                                       |
| **Action Buttons** | Action buttons (`Mark Done`, `Snooze`) have limited/inconsistent support on unpackaged/unsigned Win32 Electron `Notification`; fallback to click-to-open-app with in-app quick actions. | Supports `actions` and `closeButtonText` on `Notification` (when signed/bundled; unsigned may restrict some actions—verified in M8).                             | Action buttons depend on desktop environment daemon (GNOME/KDE); click-to-open always works.                                                                                                                                                               |
| **System Tray**    | Always available in notification area (bottom-right).                                                                                                                                   | Menu bar icon (top-right) using monochrome `Template` PNG (`tray-Template.png`).                                                                                 | Requires StatusNotifier/AppIndicator (`libayatana-appindicator3-1`). **No-Tray Fallback**: On stock GNOME without AppIndicator extension, detect missing tray host / user toggle and quit cleanly on window close instead of hiding an unreachable window. |
| **Autostart**      | `app.setLoginItemSettings({ openAtLogin, args: ['--minimized'] })`                                                                                                                      | `app.setLoginItemSettings({ openAtLogin, openAsHidden: true, args: ['--minimized'] })`                                                                           | Write/delete `~/.config/autostart/study-planner.desktop` with `Exec=/opt/Study Planner/study-planner --minimized`.                                                                                                                                         |

---

## 6. Scheduler & Notification Test Matrix

| Test Case                                        | Layer                      | Expected Outcome                                                         |
| :----------------------------------------------- | :------------------------- | :----------------------------------------------------------------------- |
| `computeDueNotifications` with 3 stale reminders | Unit (`scheduler.test.ts`) | Emits 1 `catchup_summary` covering all 3 IDs.                            |
| Duplicate tick with same `dedupe_key`            | Unit (`scheduler.test.ts`) | Emits 0 notifications; no duplicate.                                     |
| Quiet hours `22:00`–`07:00` at `23:15`           | Unit (`scheduler.test.ts`) | Suppresses delivery; records `suppressed_quiet_hours`.                   |
| DST fall-back repeating `01:30`                  | Unit (`scheduler.test.ts`) | `dedupe_key` blocks second delivery on same local date.                  |
| Linux missing tray host                          | Manual / Integration       | `hasTray === false`; closing window quits app cleanly with toast/notice. |
| "Send test notification" button                  | Manual per OS              | Native OS notification appears in current locale (`en`/`vi`/`zh-CN`).    |
