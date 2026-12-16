# DESIGN.md: Study Planner UI Design System

> **For the AI implementer.** This file is the single source of truth for the look, layout and behavior of the Study Planner UI. Apply it to `/src/renderer/ui`, `/src/renderer/features` and `/src/renderer/theme` ONLY.
> **Do not change** `/src/core`, `/src/main`, `/src/preload`, database migrations or IPC contracts. Keep every i18n key. Keep the app fully offline (no remote fonts, icons, images or scripts).

---

## 0. How to use this file

1. Read sections 1 to 4 first (principles, tokens, typography, layout).
2. Replace `/src/renderer/theme/tokens.css` with the tokens in section 2 (keep existing variable names if the code already uses them; map them to these values).
3. Rebuild the shared components (section 5), then the screens (section 6), then the extra surfaces (section 7).
4. Verify with the checklist in section 11.

If something in this file conflicts with the real app features, **the real app wins**: adapt the design, do not invent or remove features. Anything marked *(if it exists)* is optional.

---

## 1. Design principles

- **Calm and focused.** A study tool used daily for long sessions. Quiet colors, generous spacing, no decoration for its own sake.
- **Fast to scan.** Dates, deadlines, subjects and status must be readable at a glance. Use color only to carry meaning (subject, priority, status), never as decoration.
- **Desktop-native.** Mouse + keyboard first. Visible focus, hover and shortcut hints. No mobile layouts, no bottom tab bar, no responsive breakpoints below the minimum window size.
- **Subject-agnostic.** Subjects are **user-defined** (no fixed list anywhere). Never hardcode subject names, colors per subject name, or subject counts. A subject's color comes from its record.
- **Offline and light.** No web fonts, no CDN, no images required. Icons are inline SVG (a small bundled set).
- **Multilingual.** English, Vietnamese, Simplified Chinese. Layouts must survive 30 to 40 percent longer text and CJK glyphs. All strings come from i18n, never hardcoded.
- **Accessible.** WCAG AA contrast, full keyboard navigation, visible focus ring, no information by color alone.

---

## 2. Design tokens (copy into `tokens.css`)

Light is the default. Dark applies with `[data-theme="dark"]` on `<html>`. The "system" setting sets the attribute from `prefers-color-scheme`.

```css
:root {
  /* ---------- Neutral surfaces (LIGHT) ---------- */
  --bg:            #F8FAFC;  /* app background */
  --sidebar-bg:    #FFFFFF;
  --surface:       #FFFFFF;  /* cards, panels, modals */
  --surface-2:     #F1F5F9;  /* inputs, table headers, subtle blocks */
  --surface-hover: #EEF2F7;
  --border:        #E2E8F0;
  --border-strong: #CBD5E1;

  /* ---------- Text ---------- */
  --text:          #0F172A;
  --text-muted:    #64748B;
  --text-faint:    #94A3B8;
  --text-on-primary: #FFFFFF;

  /* ---------- Brand ---------- */
  --primary:       #4F46E5;
  --primary-hover: #4338CA;
  --primary-tint:  #EEF2FF;  /* active nav item, selected rows */
  --primary-text:  #4338CA;  /* text on primary-tint */

  /* ---------- Status ---------- */
  --success:       #16A34A;  --success-tint: #DCFCE7;
  --warning:       #B45309;  --warning-tint: #FEF3C7;
  --danger:        #DC2626;  --danger-tint:  #FEE2E2;
  --info:          #0369A1;  --info-tint:    #E0F2FE;

  /* ---------- Priority ---------- */
  --prio-high:     var(--danger);
  --prio-medium:   var(--warning);
  --prio-low:      var(--text-faint);

  /* ---------- Shape ---------- */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 18px;
  --radius-pill: 999px;

  /* ---------- Elevation (light: soft shadows) ---------- */
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);
  --shadow-lg: 0 12px 32px rgba(15, 23, 42, 0.14);  /* modals, popovers */

  /* ---------- Spacing (4px base) ---------- */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px; --space-12: 48px;

  /* ---------- Focus ring ---------- */
  --focus-ring: 0 0 0 3px rgba(79, 70, 229, 0.35);

  /* ---------- Motion ---------- */
  --ease: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 120ms;
  --dur-base: 180ms;

  color-scheme: light;
}

[data-theme="dark"] {
  --bg:            #0B1020;
  --sidebar-bg:    #080C18;
  --surface:       #151B2E;
  --surface-2:     #1C2440;
  --surface-hover: #222B4A;
  --border:        #26304A;
  --border-strong: #344063;

  --text:          #E5E7EB;
  --text-muted:    #94A3B8;
  --text-faint:    #64748B;
  --text-on-primary: #0B1020;

  --primary:       #818CF8;
  --primary-hover: #A5B4FC;
  --primary-tint:  #1E2347;
  --primary-text:  #C7D2FE;

  --success:       #4ADE80;  --success-tint: #12301F;
  --warning:       #FBBF24;  --warning-tint: #3A2E0E;
  --danger:        #F87171;  --danger-tint:  #3B1517;
  --info:          #38BDF8;  --info-tint:    #0F2A3D;

  /* Dark theme: prefer borders over shadows */
  --shadow-sm: none;
  --shadow-md: 0 0 0 1px var(--border);
  --shadow-lg: 0 16px 40px rgba(0, 0, 0, 0.5);

  --focus-ring: 0 0 0 3px rgba(129, 140, 248, 0.45);

  color-scheme: dark;
}
```

Rules: no pure black (`#000`) and no pure white text in dark mode. Never use a raw hex value in components; always use tokens.

### 2.1 Subject colors (user-defined subjects)

Each subject stores one color. Offer this curated 12-color palette as swatches, plus a custom hex input. Colors are the same in both themes; the chip derives readable text and background from them.

| # | Name | Hex |
|---|---|---|
| 1 | Blue | `#3B82F6` |
| 2 | Violet | `#8B5CF6` |
| 3 | Green | `#22C55E` |
| 4 | Orange | `#F97316` |
| 5 | Red | `#EF4444` |
| 6 | Teal | `#14B8A6` |
| 7 | Pink | `#EC4899` |
| 8 | Amber | `#F59E0B` |
| 9 | Cyan | `#06B6D4` |
| 10 | Lime | `#84CC16` |
| 11 | Indigo | `#6366F1` |
| 12 | Slate | `#64748B` |

Auto-assign the next unused color when a subject is created.

Subject chip and block styling (contrast-safe for any hex, both themes):

```css
.subject-chip {
  --c: var(--subject-color);                       /* set inline from the subject record */
  background: color-mix(in srgb, var(--c) 16%, var(--surface));
  color:      color-mix(in srgb, var(--c) 62%, var(--text));
  border: 1px solid color-mix(in srgb, var(--c) 30%, transparent);
  border-radius: var(--radius-pill);
  padding: 2px 10px;
  font-size: 12px; font-weight: 500; line-height: 20px;
}
.subject-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--subject-color); }
.subject-block {                                   /* timetable cells */
  background: color-mix(in srgb, var(--subject-color) 14%, var(--surface));
  border-left: 4px solid var(--subject-color);
  color: var(--text);
}
```

---

## 3. Typography

No web fonts. Use a local system stack that renders Latin, Vietnamese diacritics and CJK correctly:

```css
:root {
  --font-sans: system-ui, -apple-system, "Segoe UI", "Segoe UI Variable", Roboto,
               "Helvetica Neue", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC",
               "Noto Sans", Arial, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Consolas, "Liberation Mono", monospace;
}
body { font-family: var(--font-sans); font-size: 14px; line-height: 1.5; color: var(--text);
       -webkit-font-smoothing: antialiased; }
.num { font-variant-numeric: tabular-nums; }   /* dates, times, grades, timers, counts */
```

| Role | Size / weight / line-height | Use |
|---|---|---|
| Display | 48 / 600 / 1.1 | Focus timer digits (tabular nums) |
| Page title | 24 / 600 / 1.25 | Header page title |
| Section title | 16 / 600 / 1.4 | Card and panel titles |
| Body | 14 / 400 / 1.5 | Default text, list rows |
| Body strong | 14 / 600 | Row titles, labels |
| Caption | 12 / 400 / 1.4 | Meta text, chips, helper text |
| Overline | 11 / 600 / 1.3, uppercase (Latin only) | Group labels in settings and sidebar |

Rules: do not use `text-transform: uppercase` for Vietnamese or Chinese text. Letter-spacing 0 except overline (`0.04em`, Latin only). Minimum text size 12px. Allow wrapping everywhere except chips, timers and table numeric cells; truncate long names with ellipsis and a tooltip.

---

## 4. Layout and structure

### 4.1 Window
- Default 1280 x 800, minimum 1024 x 680. Design reference frame 1440 x 900. Desktop only.
- Native OS window frame and title bar (do not draw a custom title bar unless the app already does).

### 4.2 App shell

```
+-----------+--------------------------------------------------------------+
| Sidebar   | Header: [Page title]  [date] [Week A/B badge]  [search][+Add] |
| 240px     |--------------------------------------------------------------|
| (collapse | Main content: padding 24px, max content width 1280px,        |
|  to 64px) | scrolls vertically. Grid of cards with 16px gaps.            |
+-----------+--------------------------------------------------------------+
```

- **Sidebar** (`--sidebar-bg`, right border 1px): app logo + name at top (use the app icon, 28px), then nav items in this order: **Today, Timetable, Homework, Exams, Grades, Focus, IB Tracker** (IB Tracker only if the app shows it), a flexible spacer, then **Settings** at the bottom. Each item: 36px high, 12px horizontal padding, 20px line icon + label, shortcut hint on the right (`Ctrl+1` / `Cmd+1`, caption color, hidden when collapsed). Active item: `--primary-tint` background, `--primary-text` text, 3px left accent bar in `--primary`. Hover: `--surface-hover`. Collapsed mode (64px): icons only with tooltips. Sidebar width is remembered.
- **Header** (64px, bottom border): page title (24/600) on the left; on the right, in this order: current date (caption, localized with Intl), **Week A / Week B badge** (pill, `--primary-tint` background), search field (240px, placeholder with `Ctrl/Cmd+K` hint), primary button **+ Add task** (opens quick add). Only show the Week badge when week rotation is configured.
- **Content**: 12-column CSS grid inside the main area; cards use `--surface`, 1px `--border`, `--radius-lg`, padding 20px, `--shadow-sm`.

### 4.3 Spacing and density
- Card padding 20px; list row height 48px (comfortable). Optional compact density setting (row 36px) if the app has one.
- Section gaps 24px, card gaps 16px, form field gaps 16px, label to input 6px.

---

## 5. Component specifications

Build these once in `/src/renderer/ui` and reuse everywhere. Every interactive component needs: default, hover, active, focus-visible (focus ring), disabled, and loading (where relevant) states.

### 5.1 Buttons
- **Primary:** `--primary` bg, `--text-on-primary` text, 36px high, `--radius-md`, 14/600. Hover `--primary-hover`.
- **Secondary:** `--surface` bg, 1px `--border-strong`, `--text`. Hover `--surface-hover`.
- **Ghost:** transparent, `--text-muted`; hover `--surface-hover`.
- **Danger:** `--danger` bg (destructive confirmations only); secondary-danger variant: danger text on surface.
- **Icon button:** 32x32, ghost style, always has `aria-label` and tooltip.
- Large variant 44px for the Focus Start/Pause button. Disabled: 50% opacity, no hover.

### 5.2 Inputs
- Text input, textarea, select, number, date, time: 36px high (textarea min 88px), `--surface-2` fill or `--surface` with 1px `--border-strong`, `--radius-md`, 12px horizontal padding. Focus: border `--primary` + `--focus-ring`. Error: border `--danger` and an error message (caption, `--danger`) below with an icon; never color only.
- Labels above fields (13/500, `--text`), optional helper text (caption, `--text-muted`).
- Toggle switch (40x22), checkbox (18px, `--radius-sm`), radio, segmented control (for List/Kanban, Light/Dark/System), stepper for minutes.
- Date/time pickers use native inputs styled with tokens (keep it offline and simple) unless the app already has a picker.
- Search input with leading icon and clear button.

### 5.3 Chips, badges, labels
- **Subject chip** (section 2.1) with dot or without.
- **Priority label:** High = `--danger` text on `--danger-tint`; Medium = `--warning` on `--warning-tint`; Low = `--text-muted` on `--surface-2`. Always include the word (translated), not just color.
- **Status badges:** Overdue (danger), Due today (warning), Done (success), In progress (info), Sample data (neutral, dashed border). 12px, `--radius-pill`, 2px 8px.
- **Week A/B badge:** `--primary-tint` bg, `--primary-text`.
- **Countdown chip:** "5 days" (tabular nums); turns warning at 3 days or fewer, danger when overdue or today.

### 5.4 Task row
Checkbox (18px) + title (body strong, strikethrough and `--text-muted` when done) + subject chip + due date/time (caption, danger color when overdue, with "Overdue" badge) + priority label + subtask progress "2/5" + overflow menu (edit, delete). Row hover shows `--surface-hover`; selected row `--primary-tint`. Subtasks expand inline under the row, indented 32px. Checking a task animates a short fade (120ms) and moves it to Done according to the active filter.

### 5.5 Cards
`--surface`, 1px `--border`, `--radius-lg`, optional header (section title + action link/button on the right). Stat card: caption label, 28/600 number (tabular), optional delta/trend icon. Countdown card: subject dot, title, date, large "N days" figure.

### 5.6 Progress
- Linear progress: 8px high, `--surface-2` track, `--primary` fill, `--radius-pill`; success color at 100 percent. Always show the numeric value or percent next to it.
- Ring progress (weekly completion, CAS strands): 64 to 96px, 8px stroke, centered percent.

### 5.7 Tables and lists
Header row `--surface-2`, 12/600 `--text-muted`, 40px high; rows 48px with 1px bottom borders; numeric columns right-aligned with tabular nums; sortable headers show an arrow icon; empty table shows the empty state (5.12).

### 5.8 Tabs and segmented controls
Segmented control for 2 to 4 options (view switchers): `--surface-2` track, selected segment `--surface` with `--shadow-sm` (light) or `--primary-tint` (dark). Page-level tabs use an underline in `--primary`.

### 5.9 Modals, side panels, popovers
- Modal: centered, width 480 / 640 px, `--surface`, `--radius-xl`, `--shadow-lg`, backdrop `rgba(2,6,23,0.5)`. Header (title + close icon), body scrolls, footer right-aligned buttons (primary on the right). `Esc` closes, focus is trapped, first field autofocused, `Ctrl/Cmd+Enter` submits.
- Side panel (edit class, task details): 400px, slides in from the right, same surface rules, does not block the page behind it.
- Popover/menu: `--radius-md`, `--shadow-lg`, 8px padding, items 32px high.
- Destructive confirmation: modal with the consequence stated in numbers ("This will delete 12 tasks and 3 exams"), secondary Cancel, danger Delete.

### 5.10 Toasts
Bottom-right stack, 360px, `--surface`, 1px border, left status stripe, auto-dismiss after 5s, "Undo" action for delete and complete.

### 5.11 Tooltips
`--text` background / `--surface` text (inverted), 12px, 6px 8px padding, shows after 400ms.

### 5.12 Empty, loading and error states
- **Empty:** centered, 48px line illustration made from simple inline SVG shapes in `--text-faint`, a title (16/600), one line of help text, and a primary action (for example "Add your first task", "Set up your subjects"). Never show a blank page.
- **Loading:** skeleton rows (`--surface-2` shimmer, 1.2s) for lists; spinner (20px) only inside buttons.
- **Error:** inline banner with `--danger-tint` background, icon, message and a retry button.

### 5.13 Icons
Inline SVG, 20px, 1.75px stroke, rounded caps, `currentColor`. Required: today (sun/calendar-day), timetable (grid), homework (check-square), exams (clipboard/target), grades (bar-chart), focus (timer), ib-tracker (flag/milestone), settings (gear), search, plus, check, trash, edit, more, chevrons, bell, bell-off, play, pause, reset, download, upload, folder, warning, info, drag-handle, archive. Bundle locally; do not use an icon CDN.

---

## 6. Screens

Use the real fields and actions of the app. Data shown below is described by role; examples are illustrative placeholders, never fixed content. Every screen needs empty, loading and error states.

### 6.1 Today
Three-column grid (4/4/4 columns) with a full-width greeting row on top.
- **Greeting row:** "Good morning" (localized by time of day), full date, Week A/B badge, a weekly completion ring ("12 of 20 tasks done this week"), buttons **Start focus session** (primary) and **+ Add task**.
- **Today's classes** (card): vertical timeline, each item: time range (tabular), subject dot + name, room, teacher; the current class is highlighted with `--primary-tint` and a "Now" badge; past classes are muted. Empty: "No classes today".
- **Due soon** (card): tasks due within the next days, grouped Overdue / Today / Tomorrow / This week; each is a task row (5.4) with inline checkbox.
- **Upcoming exams** (card): countdown cards (5.5), nearest first, max 3, link "View all".
- Optional strip: notification summary ("3 reminders paused until 07:00").

### 6.2 Timetable
- Toolbar: Week A / Week B segmented control *(if rotation is enabled)*, "Today" button, **+ Add class**.
- Weekly grid: columns = school days, rows = time slots (or periods); 56px per period row; subject blocks (`.subject-block`) show name, room, time; a 2px `--danger` current-time line with a small dot on today's column; today's column header is highlighted.
- Click a block or empty slot: side panel (400px) with fields: subject (select), weekday, start, end, room, teacher, week type (All / A / B), repeat; actions Save, Delete.
- Empty: "No classes yet" + **Add your first class**.

### 6.3 Homework
- Toolbar: filter segmented control (**All, Today, This week, Overdue, Done**) with counts; group-by select (Subject / Due date / Priority); view switcher **List / Kanban** *(if implemented)*; **+ Add task**.
- **List view:** groups with sticky group headers (subject dot + name + count), task rows (5.4).
- **Kanban view:** three columns (To do, In progress, Done), cards with title, subject chip, due date, priority dot; drag to change status (fallback: status menu).
- **Add/Edit task modal (640px):** title (required), subject (select with color dots, optional), due date + time, priority (segmented), reminder override *(if exists)*, repeat rule, notes (textarea), subtasks list (add, check, reorder, delete). Footer: Cancel / Save.
- Bulk actions bar appears when 2 or more rows are selected (mark done, change subject, delete).

### 6.4 Exams
- Header actions: **+ Add exam**. Two sections: **Upcoming** (cards) and **Past** (table with result).
- **Exam card:** subject chip, title, date/time (tabular), large countdown ("12 days"), topics list, revision checklist with progress bar and percent, expandable checklist items with checkboxes, add item inline.
- *(If implemented)* a simple revision plan: topics with days left each.
- Add/Edit exam modal: title, subject, date, time, topics, notes, result (after the date passes).

### 6.5 Grades
- Top row stat cards: **Overall predicted total** (large number "out of N"), core bonus input (EE/TOK) *(if IB mode)*, count of counted subjects (with a warning chip if not the expected number), best and weakest subject.
- **Per-subject cards** (grid, 3 columns): subject chip, current grade (large), trend arrow, average of assessments, "counts toward total" toggle.
- **Line chart** of grades over time (SVG, no chart library unless already present; tokens for line colors, subject colors per line, subtle grid lines in `--border`, tooltips on hover, legend with checkboxes).
- **Assessments table:** name, subject chip, date, score / max, weight, IB grade (if used); sortable, filter by subject, **+ Add assessment**.
- **Predicted-grade calculator** card: choose subject, enter a hypothetical score, see the effect on grade and total.
- Respect the configured grading scale (IB 1-7, percentage or custom max).

### 6.6 Focus
- Centered layout, max width 560px.
- Large circular timer (280px ring, 10px stroke, `--primary` progress on `--surface-2`), digits in Display style with tabular nums, mode label (Focus / Short break / Long break) as a pill above.
- Controls: **Start / Pause** (large primary, 44px), **Reset** (secondary), **Skip** (ghost).
- Below: subject select (what are you studying), optional note input.
- Right or below: **Today's sessions** list (time, subject, duration) and a **weekly focus hours** bar chart (7 bars, subject-colored stacks optional, total hours label).
- When running and the window is hidden, the tray tooltip shows the remaining time.

### 6.7 IB Tracker *(show only if IB features are enabled in settings)*
- **Core components row:** cards for Extended Essay, TOK, CAS, each with progress, next deadline, status.
- **Internal Assessments:** one card per IA item linked to the user's own subject (subject chip, title, milestones list with checkboxes and dates, overall progress bar, next deadline countdown). Add IA item button.
- **CAS section:** hours total and goal, three strand rings (Creativity, Activity, Service) with hours, and a log table (date, strand, title, hours, reflection status) with **+ Add experience** (modal with strand, title, hours, date, reflection textarea).
- **Deadline timeline:** a horizontal or vertical timeline of all upcoming IB milestones, nearest first, color by urgency.

### 6.8 Subjects (user-defined; in Settings and reachable from empty states)
- List of subjects, each row: drag handle (or up/down buttons), color swatch, name, short name, level chip (SL / HL if set), teacher, room, counts (tasks, exams, classes), "counts toward total" toggle, overflow menu (edit, archive, delete). Archived subjects in a collapsible section with **Restore**.
- **Add/Edit subject modal:** name (required, any language), short name (max 6 chars), color (12 swatches + custom hex), level (None / SL / HL), IB group (optional select), teacher, default room, counts-toward-total toggle.
- Delete flow: states the exact consequence in numbers; offers **Archive** (recommended) or **Delete permanently**.

### 6.9 Settings
Two-column layout: left list of groups (200px, same style as sidebar items), right scrolling form in a card (max width 720px). Each setting row: label + helper text on the left, control on the right, 1px separator. Changes apply immediately (no Save button), with a subtle "Saved" confirmation. Settings requiring a restart show a banner with a **Restart now** button.

Groups (use only those that exist in the app):
1. **General:** language (English / Tiếng Việt / 中文), theme (Light / Dark / System), first day of week, 12h/24h, date format, default screen on launch.
2. **Subjects:** opens the subject management screen (6.8); "Run setup wizard again".
3. **Startup and background:** launch at login, start minimized to tray, close window to tray, show tray icon and badge count.
4. **Notifications:** master switch; per-type toggles (task deadlines, exams, classes, IB milestones, daily summary, focus timer); lead times (multi-select chips such as 1 day, 1 hour, at due time); class reminder minutes (stepper); daily summary time (time input); quiet hours (two time inputs + toggle); sound; snooze durations; **Send test notification** button; OS permission status badge (Allowed / Blocked, with help text).
5. **Timetable:** week rotation toggle, start date, "this week is A/B", school days (checkbox row), period times (editable table).
6. **Focus:** focus, short break, long break minutes (steppers), long break interval, auto-start next, sound.
7. **Grades:** grading scale (IB 1-7 / percentage / custom max), predicted-total settings, EE/TOK bonus.
8. **Data and backup:** export JSON, import JSON (with a confirm step and a summary of what will change), automatic backups (on/off, how many to keep), open backup folder, open data folder, load or remove sample data, **Reset all data** (danger zone card with red border and typed confirmation).
9. **Shortcuts:** table of shortcuts with keycap-style chips; global quick-add enable toggle and key recorder.
10. **About:** logo, version, Electron/Node versions, data folder path (copy button), license notices, a statement "Works fully offline. Your data stays on this device."

---

## 7. Extra surfaces

Design and build these small frames with the same tokens:

1. **First-run setup wizard** (modal, 720px, step indicator at the top "Step 2 of 4"): choose start (IB Diploma preset / Blank list / Skip) -> add subjects (IB groups with quick-pick suggestion chips and free-text input per group, or a blank list builder with color swatches) -> review and reorder -> optional core toggles (EE, TOK, CAS) and optional sample data -> Finish. Back / Next buttons, keyboard friendly.
2. **Quick add dialog** (also global shortcut): compact 520px modal with a single title field, subject select, due date and priority, Enter to save.
3. **Quick search overlay** (`Ctrl/Cmd+K`): top-center 640px palette, grouped results (Tasks, Exams, Subjects), keyboard up/down, Enter opens, `Esc` closes.
4. **Native-style notification preview** (reference only, rendered by the OS): title = item name, body = "Due in 1 hour - <subject>", actions Snooze and Mark done where supported. Provide the in-app toast equivalent.
5. **Tray menu** (OS-rendered; list the items): Open Study Planner, Today's summary, Pause notifications (30 min / 1 h / until tomorrow), Settings, Quit. Tray icon uses the app icon; a count badge for overdue + due today where supported.
6. **Backup and restore dialogs**: import preview, success summary, failure with details.
7. **Corrupted database recovery dialog**: explains the problem calmly, lists available backups (date, size), buttons **Restore this backup**, **Open data folder**, **Start fresh** (danger, typed confirmation).
8. **Empty database welcome state** on Today with the primary action "Set up your subjects".
9. **Close-to-tray first-time hint**: one-time toast "Study Planner keeps running in the tray to send reminders."

---

## 8. Interaction and motion

- Transitions 120 to 180ms with `--ease`; animate opacity, transform and background only. No bouncing, no parallax.
- Respect `prefers-reduced-motion`: disable all transitions and the skeleton shimmer.
- Hover feedback on every clickable element; pointer cursor only on real controls.
- Keyboard: Tab order follows the visual order; `Ctrl/Cmd+N` new task; `Ctrl/Cmd+K` search; `Ctrl/Cmd+1..8` switch screens; `Esc` closes overlays; arrow keys in lists and menus; shortcut hints visible in sidebar and tooltips. Show `Cmd` symbols on macOS and `Ctrl` on Windows/Linux.
- Drag and drop (reorder subjects, kanban) always has a keyboard/menu alternative.
- Theme switch applies instantly with no page flash; set `data-theme` before first paint.

---

## 9. Internationalization rules for layout

- Every visible string uses an i18n key. Do not concatenate translated fragments; use ICU-style placeholders and plural rules.
- Allow 40 percent text expansion: no fixed-width buttons or labels (use min-width + padding), no clipped text in sidebar items (tooltip on truncation), settings labels may wrap to two lines.
- Dates, times, numbers, relative time and week names come from `Intl` in the active locale. First day of week follows the setting.
- CJK: never apply uppercase, avoid italics, keep line-height 1.5 or more, avoid letter-spacing.
- Subject names are user data: never translated, never transformed, always rendered with `dir="auto"` and ellipsis truncation.

---

## 10. Accessibility

- Contrast: text 4.5:1 minimum (3:1 for 18px+ and UI icons) in both themes. The subject chip formula in 2.1 keeps this for any chosen color; clamp custom hex colors that fail by darkening the text mix.
- Focus: every focusable element shows `--focus-ring`; never remove outlines without replacement.
- Semantics: real `button`, `nav`, `main`, `header`, `table`, `dialog` elements; `aria-current="page"` on the active nav item; `aria-live="polite"` for toasts and the timer end; progress elements expose `aria-valuenow`.
- Information is never color-only: priority, overdue and status always include text or an icon.
- Hit targets at least 32x32 px.

---

## 11. Acceptance checklist

The UI is done when all of these are true:

- [ ] All colors, radii, spacing, fonts and shadows come from tokens; light and dark both complete, no raw hex in components.
- [ ] Sidebar, header and every real screen from section 6 are implemented with the shared components from section 5.
- [ ] Subjects are fully user-driven: no hardcoded subject names or colors anywhere; empty states link to subject setup.
- [ ] Every list/table/screen has empty, loading and error states.
- [ ] Setup wizard, quick add, quick search, backup/restore and recovery dialogs exist and match this design.
- [ ] Language switch (en / vi / zh-CN) works instantly; no clipped or overlapping text in Vietnamese or Chinese at the minimum window size 1024 x 680.
- [ ] Keyboard-only use works for all main flows; focus ring is always visible.
- [ ] No network requests, no remote fonts or icons (run the offline check script).
- [ ] `/src/core`, `/src/main`, `/src/preload`, migrations and IPC contracts are unchanged; all existing tests, lint and typecheck pass.
- [ ] Screenshots of every screen in light and dark (English and one other language) saved to `docs/design-screenshots/`.

---

## 12. Instructions to the implementing AI (copy-paste task)

```
Read DESIGN.md completely. Apply it to /src/renderer/ui, /src/renderer/features and /src/renderer/theme only.
Do NOT modify /src/core, /src/main, /src/preload, migrations or IPC contracts. Keep all i18n keys (add new ones to en, vi and zh-CN if you need new labels, and keep the key-parity check passing).
Work in this order: tokens.css and theme switching, shared components, app shell (sidebar + header), then each screen (Today, Timetable, Homework, Exams, Grades, Focus, IB Tracker, Subjects, Settings), then the extra surfaces.
After each step run lint, typecheck, tests and the dev app, fix all issues, and commit.
Use the real fields and actions the app already has; if DESIGN.md mentions something that does not exist, skip it and list it in your report. Finish by running the acceptance checklist in section 11 and reporting what passed, what did not, and what you could not verify.
```