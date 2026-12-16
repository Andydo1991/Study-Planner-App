# 40 — Google Stitch UI Design Prompt

- **Purpose**: Provide a complete, design-ready prompt for Google Stitch to generate Study Planner's final desktop UI without relying on any hardcoded school subjects, matching all contracts in [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md).
- **Audience**: UI/UX designer or Google Stitch operator.
- **Prerequisites**: [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md), [09-I18N.md](09-I18N.md), [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md)
- **Related Docs**: [23-MINIMAL-UI-GUIDE.md](23-MINIMAL-UI-GUIDE.md)

---

## Prompt for Google Stitch

Design a clean, calm, 100% offline desktop application UI called **Study Planner** (supporting Light and Dark themes via CSS custom properties, and responsive to English, Vietnamese diacritics, and Simplified Chinese text expansion without overflow).

### Visual System & Tokens
- Define CSS custom properties cleanly:
  - Surface tokens: `--bg-canvas`, `--bg-surface`, `--bg-surface-elevated`, `--bg-hover`
  - Text tokens: `--text-primary`, `--text-secondary`, `--text-muted`, `--text-on-accent`
  - Borders & semantic tokens: `--border-subtle`, `--border-strong`, `--focus-ring`, `--accent-primary`, `--status-success`, `--status-warning`, `--status-danger`, `--status-info`
  - Subject badges (`SubjectBadge`): dynamic hex background colors chosen by the student from a 12-color curated palette or custom hex, automatically paired with high-contrast light or dark foreground text (`#ffffff` or `#0f172a`).
- Typography: clean system sans-serif stack supporting Latin, Vietnamese, and CJK; tabular numbers (`font-variant-numeric: tabular-nums`) for timers, grades, and countdowns.

### Sample Placeholder Content Rule
**Never invent fixed school subjects like Maths AA, Biology, Psychology, Chemistry, or Economics.** Always use neutral placeholders such as:
- `Subject A` (`SUBA`, `#2563eb`, optional badge `HL`)
- `Subject B` (`SUBB`, `#7c3aed`, optional badge `SL`)
- `Subject C` (`SUBC`, `#0d9488`)
- `Sample Task 1 — Subject A`
- `Sample Exam — Subject B`

### Core Shell & Navigation
- Left sidebar: App title (`Study Planner`) + navigation items: Today, Timetable, Homework, Exams, Grades, Focus, IB Tracker, Settings.
- Top header bar: Localized current date, Week `A` / Week `B` badge pill, and Quick Search trigger (`Ctrl/Cmd+K`).

### Required Surfaces & Screens to Design
1. **First-Run Subject Setup Wizard (4-Step Card Flow)**:
   - _Step 1_: Language selector (`English`, `Tiếng Việt`, `简体中文`), Week A/B reference start date + toggle, and 3 clear start option cards: **IB Diploma Preset (6 groups)**, **Start from a Blank List**, **Skip for Now**.
   - _Step 2A (IB Preset)_: 6 group cards showing translated quick-pick suggestion chips alongside free-text Name, optional Short Name (max 6), Level (`HL` / `SL` / `None`), Teacher, and Room.
   - _Step 2B (Blank List)_: Clean inline form to add subjects one by one with live pill preview.
   - _Step 3 (Review & Colors)_: Ordered list with Up/Down reorder buttons, editable name/short name, 12-color swatch picker + custom hex input, and remove button.
   - _Step 4 (IB Core & Sample Data)_: Checkboxes for Extended Essay (EE), TOK, and CAS modules (optional for non-IB users), optional Launch at Login toggle, and optional "Generate generic sample data from your subjects".
2. **Subjects Management Screen (`Settings -> Subjects`)**:
   - Reorderable subject rows with Up/Down arrows, `SubjectBadge`, optional IB Group tag, "Counts toward IB total" indicator, linked records count (`3 tasks · 1 exam · 4 classes`), Edit, Archive/Restore, and Delete Permanently confirmation modal showing linked counts.
3. **Zero-Subject Empty States (`ZeroSubjectsEmptyState`)**:
   - Friendly centered empty-state cards on Today, Timetable, Homework, Exams, and Grades when 0 subjects exist, featuring a prominent **Set Up Your Subjects** button launching the wizard plus a secondary **Manage Subjects** button.
4. **Today Dashboard**: Week A/B badge, Today's Classes with subject color pills, Overdue + Due Today homework checklist, Upcoming Exams readiness badges, Nearest IB Milestones, and "+ Quick Add Task".
5. **Timetable**: Week `A` / `B` switcher, Prev/Next/This Week buttons, school-day columns with color-bordered slot cards.
6. **Homework & Tasks**: Filter bar (Status, Subject dropdown, Priority) + task cards with subtask checklists & progress chips (`2/4`).
7. **Exams**: Countdown cards with Paper Name, Location, Duration, Readiness `%`, and inline revision checklist.
8. **Grades**: Summary header supporting **IB 1–7 (`/45` with EE/TOK bonus matrix and non-blocking warning if counted subjects != 6)** as well as **Percentage (0–100%)** or **Custom Max Score** when IB total is disabled, plus per-subject assessment cards.
9. **Focus (Pomodoro)**: Large tabular countdown display (`25:00`), Work / Short Break / Long Break mode pills, Task & Subject selectors, Start / Pause / Reset controls, recent session history.
10. **IB Tracker**: Dynamic tabs (`IA` always + configurable `EE`, `TOK`, `CAS`), milestone lists, and CAS strand summary cards (Creativity / Activity / Service) with reflection log.
11. **Settings**: Grouped sidebar (`General`, `Subjects`, `Startup & Background`, `Notifications`, `Timetable`, `Focus`, `Grades`, `Data & Backup`, `Shortcuts`, `About`), including **Remove Sample Data** button alongside Export JSON, Import JSON, and Rolling Backups.
