# 40 — Google Stitch UI Design Prompt

- **Purpose**: Provide a complete, codebase-verified Google Stitch (`https://stitch.google.com/`) prompt package to generate Study Planner's final desktop UI (Master Prompt, Split Prompts, Iteration Prompts, and Re-integration Guide).
- **Audience**: UI/UX designer or developer operating Google Stitch and applying the exported design back into `src/renderer/ui/` and `src/renderer/theme/`.
- **Prerequisites**: [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md), [09-I18N.md](09-I18N.md), [10-SETTINGS-SPEC.md](10-SETTINGS-SPEC.md), [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md)
- **Related Docs**: [23-MINIMAL-UI-GUIDE.md](23-MINIMAL-UI-GUIDE.md) · [35-PROGRESS-TRACKER.md](35-PROGRESS-TRACKER.md)

---

## PART A — ONE MASTER PROMPT

Paste the entire prompt block below into **Google Stitch** to generate every screen and surface cleanly from one shared design system.

~~~~text
1. PRODUCT SUMMARY
Design the complete desktop UI for "Study Planner", a 100% offline personal study planner built for an IB Diploma student (single user, local SQLite storage, no accounts, no cloud, no sync). It is a desktop-only Windows, macOS, and Linux application focused on calm clarity, daily academic organization, and low visual friction. Users define their own subjects (with an optional IB Diploma 6-group preset) and manage schedules, homework, exams, grades, Pomodoro focus sessions, IB Core tracking, notifications, and backups across English, Tiếng Việt (Vietnamese), and 简体中文 (Simplified Chinese).

2. GLOBAL INSTRUCTIONS
- Target canvas: Desktop application window at 1440×900 ONLY. Do NOT create mobile, tablet, or responsive phone layouts.
- Design ONE shared component library and token system across all screens.
- Generate EVERY screen twice — once in Light theme and once in Dark theme — keeping identical layout and hierarchy, changing only color tokens. Name artboards clearly (e.g., "Today - Light", "Today - Dark", "Homework - Light", "Homework - Dark").
- Do NOT add a theme toggle button in the top bar or sidebar; theme switching ("Light", "Dark", "System") lives inside Settings -> General.
- Do NOT add login screens, avatars, cloud sync badges, notifications bells, or SaaS marketing clutter — show a calm offline status indicator only inside Settings -> About ("100% Offline").

3. DESIGN SYSTEM
- Aesthetic: Clean, calm, modern minimal workspace inspired by focused academic notebooks and structured utilities. Generous breathing room, crisp 1px borders, subtle card elevation, zero decorative gradients or stock photos.
- Typography: System sans stack led by "Inter" with clean fallbacks for Vietnamese diacritics and Simplified Chinese ("Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Noto Sans, PingFang SC, Microsoft YaHei, sans-serif"). Monospace / numeric font with tabular-nums ("font-variant-numeric: tabular-nums") for Focus timer countdowns, dates, class times, and grades.
  - Scale: xs 12px, sm 14px, base 15px, lg 18px, xl 20px, 2xl 24px (headings weight 600–700).
- Light Theme Palette:
  - Canvas: #f8fafc | Surface: #ffffff | Elevated surface: #f1f5f9 | Hover: #e2e8f0
  - Text primary: #0f172a | Text secondary: #475569 | Text muted: #64748b | Text on accent: #ffffff
  - Borders: subtle #e2e8f0, strong #cbd5e1 | Focus ring: 2px solid #2563eb
  - Primary accent: #2563eb (hover #1d4ed8)
  - Status colors: Success #15803d, Warning #b45309, Danger #b91c1c, Info #0369a1
  - Shadows: sm "0 1px 2px rgba(15, 23, 42, 0.06)", md "0 4px 12px rgba(15, 23, 42, 0.08)", lg "0 12px 28px rgba(15, 23, 42, 0.14)"
- Dark Theme Palette:
  - Canvas: #0f172a | Surface: #1e293b | Elevated surface: #273449 | Hover: #334155
  - Text primary: #f8fafc | Text secondary: #cbd5e1 | Text muted: #94a3b8 | Text on accent: #ffffff
  - Borders: subtle #334155, strong #475569 | Focus ring: 2px solid #60a5fa
  - Primary accent: #3b82f6 (hover #2563eb)
  - Status colors: Success #22c55e, Warning #f59e0b, Danger #ef4444, Info #38bdf8
  - Shadows: sm "0 1px 2px rgba(0, 0, 0, 0.25)", md "0 4px 12px rgba(0, 0, 0, 0.35)", lg "0 12px 28px rgba(0, 0, 0, 0.45)"
- Spacing & Radii:
  - Spacing scale: 4px, 8px, 12px, 16px, 24px, 32px
  - Radii: sm 4px, md 8px, lg 12px, full 9999px (pills & color swatches)
- Subject Color System (12 curated swatches + custom hex input):
  - Palette: Blue #2563eb, Purple #7c3aed, Teal #0d9488, Green #16a34a, Amber #d97706, Rose #e11d48, Sky #0284c7, Indigo #4f46e5, Emerald #059669, Orange #ea580c, Pink #db2777, Slate #475569.
  - Subject badges ("SubjectBadge") render the user-chosen hex fill with automatically computed high-contrast text (#ffffff on dark fills, #0f172a on bright fills).
  - Illustrative IB student subjects for mockups (user-configured): "Maths AI" (MAI, SL, #2563eb), "Psychology" (PSY, HL, #7c3aed), "Biology" (BIO, HL, #16a34a), "Chemistry" (CHEM, SL, #0d9488), "Vietnamese Lang & Lit" (VIE, HL, #e11d48), "English B" (ENGB, SL, #d97706).

4. APP SHELL (Shared Across All Main Screens)
- Left Fixed Sidebar (~220px wide, clean subtle right border):
  - Top brand title: "Study Planner"
  - Vertical navigation list in exact order with clean outline icons + active filled highlight state:
    1. "Today" (sun/calendar-day icon, active accent fill when selected) — shortcut Ctrl+1
    2. "Timetable" (calendar-grid icon) — shortcut Ctrl+2
    3. "Homework" (check-square icon) — shortcut Ctrl+3
    4. "Exams" (file-text/clock icon) — shortcut Ctrl+4
    5. "Grades" (bar-chart/award icon) — shortcut Ctrl+5
    6. "Focus" (timer/stopwatch icon) — shortcut Ctrl+6
    7. "IB Tracker" (compass/layers icon) — shortcut Ctrl+7
    8. "Settings" (sliders/gear icon) — shortcut Ctrl+,
- Top Header Bar (~56px high, full width to the right of sidebar):
  - Left side: Localized current date string (e.g., "Wednesday, 16 December 2026") + accent pill badge "Week A".
  - Right side: Secondary search button "Search (Ctrl+K)" with magnifying glass icon.
- Main Content Scroll Area: Comfortable 24px padding around clean max-width content.

5. CORE SCREENS (In Navigation Order — Light + Dark Variants for Each)

SCREEN 1: TODAY ("Today - Light", "Today - Dark")
- Purpose: Daily command center showing schedule, due work, exams, and IB milestones at a glance.
- Page header row: H1 "Today" + "Week A" accent badge on left; primary button "+ Quick Add Task" on right.
- Layout: 2-column balanced card grid (4 cards):
  1. Card "Today's Classes" (header action link "Timetable"):
     - List of class rows for the active Week A/B: colored compact SubjectBadge + full subject name on left, tabular time & room on right (e.g., "[BIO] Biology" · "08:30–09:20 (Lab 3)", "[MAI] Maths AI" · "09:30–10:20 (B204)"). Empty state: "No classes scheduled today."
  2. Card "Due Today" (header action link "Homework"):
     - Top highlighted danger section badge "Overdue Tasks" with checkbox items if any (e.g., "Chemistry LabTitration Analysis").
     - Checklist of tasks due today with interactive checkboxes (checked items strike through cleanly). Empty state: "No tasks due today."
  3. Card "Upcoming Exams" (header action link "Exams"):
     - List rows with exam title on left and warning pill badge on right ("67% ready"). Empty state: "No upcoming exams."
  4. Card "Nearest IB Milestones" (header action link "IB Tracker"):
     - List rows with category badge ("IA", "EE", "TOK") + milestone title on left, ISO short date ("2026-12-22") on right. Empty state: "No upcoming IB milestones."
- Optional banner (when user has 0 subjects): Clean Zero-Subject Empty State banner above cards.

SCREEN 2: TIMETABLE ("Timetable - Light", "Timetable - Dark")
- Purpose: Weekly Week A/B class schedule grid across configured school days.
- Page header row: H1 "Timetable" + "Week A" accent badge on left; action cluster on right: "Previous Week", "This Week", "Next Week", secondary button "Manage Subjects" (jumps to Settings -> Subjects), primary button "+ Add Class".
- Layout: 2-column grid of Day cards ("Monday" .. "Friday", or configured days 1..7).
  - Each Day card shows class slot items with a 3px left accent border in the subject's hex color, compact SubjectBadge + bold full subject name, metadata line "08:30–09:20 · A · Lab 3", and subtle "Delete" ghost button on hover/right. Empty day text: "No classes configured for this day."
- Modal overlay ("Add Class"):
  - Select "Subject" ("BIO — Biology"), 2-column grid: Select "Week" ("Both Weeks (A & B)" / "Week A" / "Week B"), Select "Day" ("Monday" .. "Sunday"), Time "Start Time", Time "End Time", Number "Period #", Text "Room Override". Footer: "Cancel", primary "Save".

SCREEN 3: HOMEWORK & TASKS ("Homework - Light", "Homework - Dark")
- Purpose: Track homework tasks, priorities, due dates, and subtasks.
- Page header row: H1 "Homework & Tasks" + primary button "+ New Task".
- Filter Card (horizontal row):
  - Select "Status" ("Pending" / "Completed" / "All"), Select "Subject" ("All" + live subjects), Select "Priority" ("All" / "Low" / "Medium" / "High").
  - *(Note: "Due Range" filter is planned backend functionality not yet exposed in UI.)*
- Task Stack (list of Cards, or EmptyState "No tasks match your current filters."):
  - Card top row: completion checkbox + bold title (line-through when completed) on left; compact SubjectBadge, Priority pill (High=danger, Medium=warning, Low=neutral), subtask count accent badge ("2/4"), "Edit", "Delete" on right.
  - Sub-row: muted localized due date & time ("18 Dec 2026, 23:59").
  - Indented Subtasks section: checkbox rows + inline "×" delete button + inline quick-add input ("Add subtask...") + "Add" button.
- Optional slim top hint when 0 subjects: prompt + "Set Up Your Subjects" button (tasks remain creatable without a subject).
- Modal ("New Task" / "Edit Task"): Title input, 2-column grid (Subject select w/ "None", Priority select, Due Date & Time, Estimated Minutes), Description textarea.

SCREEN 4: EXAMS ("Exams - Light", "Exams - Dark")
- Purpose: Exam countdowns and topic revision checklists.
- Page header row: H1 "Exams" + primary button "+ Add Exam".
- Exam Stack (Cards, or EmptyState "No exams scheduled yet."):
  - Card header: Exam title ("Biology HL Paper 2 Mock") + actions: compact SubjectBadge, readiness accent badge ("75% ready"), "Mark Completed" button (when status is upcoming), "Delete" button.
  - Card body: metadata line showing date/time + relative days ("18 Jan 2027 (in 33 days) · 120m · Paper 2 · Main Hall"), bold label "Revision Checklist", interactive checklist rows + inline "Add revision topic..." input & "Add" button.
  - *(Note: Syllabus notes field is planned in schema/locales, not shown in modal yet.)*
- Modal ("Add Exam"): Subject select, Exam Title, 2-column grid (Paper Name, Exam Date & Time, Duration (min), Location).

SCREEN 5: GRADES & IB PREDICTED SCORE ("Grades - Light", "Grades - Dark")
- Purpose: Track assessments and compute IB predicted score (/45) or custom grading scales.
- Page header row: H1 "Grades & IB Predicted Score" + primary button "+ Add Assessment".
- Top Summary Card (IB mode when showIbTotal is ON):
  - Header row: Large score "Predicted Total: 39/45" on left; pills on right: "Subject Points: 37 (6 subjects entered)" (accent) and "EE / TOK Bonus: +2" (success).
  - Non-blocking warning banner (amber, shown only when counted subjects != 6): "Note: 5 subjects are flagged to count toward the IB total (IB Diploma uses 6)."
  - 2-column selects: "Extended Essay (EE)" (A–E), "Theory of Knowledge (TOK)" (A–E).
  - Conditional red alert text (if EE or TOK is 'E'): "Warning: Grade E in EE or TOK is a failing condition for the IB Diploma."
- Alternate Top Summary Card (when showIbTotal is OFF for non-IB scale): "Grade Summary" title + scale badge ("Percentage (0–100%)" or "Out of 20").
- Subject Cards (2-column grid):
  - Card header: Subject name ("Maths AI") + SubjectBadge (with level pill e.g. "MAI · SL"), "Avg: 84%" badge, "Predicted: 6" accent badge (or converted custom score e.g., "17 / 20").
  - Assessment rows: Assessment title + type label ("Mock Exam") on left; score ("IB 6 (84/100)") + delete "×" button on right.
- Modal ("Add Assessment"): Subject select, Assessment Title, 2-column grid (Type select: Internal Assessment (IA) / Test / Mock Exam / Predicted / Other, IB Grade (1-7) number, Score number, Max Score number), checkbox "Use as Predicted Grade". *(Note: Assessment Weight input is planned in schema, not shown in modal yet.)*

SCREEN 6: FOCUS TIMER ("Focus - Light", "Focus - Dark")
- Purpose: Distraction-free Pomodoro timer linked to tasks or subjects.
- Page header row: H1 "Focus Timer".
- Primary Timer Card (centered layout):
  - Mode pill buttons: "Focus" (primary when active), "Short Break", "Long Break".
  - Hero monospace tabular-nums display: "25:00" (~56px bold).
  - Transport buttons: primary "Start" / "Pause", "Reset", "Complete Session".
  - Bottom 2-column linking selects: "Linked Task" ("None" + pending tasks), "Linked Subject" ("None" + active subjects).
- Bottom Card "Recent Focus Sessions":
  - Rows with mode badge ("Focus" accent / "Short Break" success), optional SubjectBadge, duration ("25 min"), localized completion timestamp on right. Empty state: "No focus sessions logged yet."

SCREEN 7: IB CORE TRACKER ("IB Tracker - Light", "IB Tracker - Dark")
- Purpose: Track IB Core IA, EE, TOK milestones and CAS hours across strands.
- Page header row: H1 "IB Core Tracker" + right CTA ("+ Add Item" on IA/EE/TOK tabs, "+ Log CAS Activity" on CAS tab).
- Dynamic Tabs bar (reflects Settings -> IB Core toggles; IA is always shown):
  - "Internal Assessments (IA)" | "Extended Essay (EE)" | "Theory of Knowledge (TOK)" | "CAS Hours"
- On IA / EE / TOK tabs:
  - Item Cards (e.g., "Psychology HL IA: Memory Recall Experiment", "EE: Urban Heat Islands in HCMC", "TOK Exhibition"): header shows item title + optional SubjectBadge (enabled on both IA and EE) + Status select ("Not Started" / "In Progress" / "Submitted" / "Completed").
  - Body shows milestone checkboxes with optional due date ("(2026-12-20)") + inline "Milestone title..." input & "Add Milestone" button.
- On CAS Hours tab:
  - 3 summary cards (2-column grid wrapping neatly): "Creativity", "Activity", "Service" — each showing "18 / 50 hrs" and "% badge" (e.g. "36%").
  - Log list Card "Total CAS Hours: 42": rows with strand badge, activity title, "(2026-12-12 · 2.5h)", optional reflection subtext, and "Delete" ghost button.
- Modals: "Add Item" (Item Title, Subject select on IA/EE tabs, Target Date) and "Log CAS Activity" (Strand select, Title, Date, Hours numeric step 0.5, Supervisor, Reflection textarea).

6. FULL SETTINGS SCREEN ("Settings - Light", "Settings - Dark")
- Layout: 2-column split — left sub-navigation menu (200px wide, 10 group buttons in exact order) + right panel showing active Group Card.
- Groups & Exact Controls:
  1. "General": 2-column grid of Selects: "Language" (English / Tiếng Việt / 简体中文), "Theme" (Light / Dark / System), "First Day of Week" (Monday / Sunday), "Time Format" (24h / 12h), "Date Format" (Auto (Intl) / YYYY-MM-DD / DD/MM/YYYY / MM/DD/YYYY), "Default Screen" (7 main screens).
  2. "Subjects": Full Subject Management panel:
     - Card header buttons: "Run Setup Wizard", primary "+ Add Subject". Checkbox: "Show archived subjects".
     - Ordered rows for active subjects: SubjectBadge with level, Short Name badge, optional Group badge ("Group 4"), muted "Counted in total" label, muted subtitle ("Dr. Nguyen · Lab 2 · 3 tasks · 1 exam · 4 classes"), row actions: Up arrow "↑", Down arrow "↓", "Edit", "Archive", danger "Delete".
     - Expandable "Archived Subjects" section with "Restore" and "Delete".
     - Add/Edit Subject Modal: 2-column grid (Subject Name, Short Name max 6, Level None/HL/SL, IB Group None/1..6/Other, Teacher, Default Room), Color Swatch Picker (12 circles + native color picker + custom hex input #rrggbb), checkbox "Counts toward IB Diploma total (out of 45)".
     - Delete Confirmation Modal ("Delete Subject Permanently?"): exact linked counts breakdown ("3 tasks, 1 exams, 2 grades, 4 classes, 1 IB items will be deleted; 2 focus sessions will be unlinked."), Archive suggestion tip, "Cancel", "Archive", danger "Delete Permanently".
  3. "Startup & Background": Conditional warning badge when desktop has no tray host; Checkboxes: "Launch at login", "Start minimized to tray (takes effect on next login)", "Close button minimizes to system tray".
  4. "Notifications": Header shows "OS Notification Status: granted" badge + "Send Test Notification" button. Bold toggle: "Enable notifications". 2-column toggle grid: "Task deadline reminders", "Exam reminders", "Class reminders (Week A/B)", "IB Core milestone reminders", "Daily summary", "Focus timer completion". Inputs: "Task lead times (minutes, comma-separated)", "Exam lead times (minutes, comma-separated)", "Class reminder lead time (minutes)" (number), "Daily summary time" (time), "Snooze options (minutes, comma-separated)". Quiet hours: toggle "Enable quiet hours" + "Quiet hours start" & "Quiet hours end" time inputs + toggle "Play notification sound".
  5. "Timetable": "Week A/B Reference Start Date" (date), "Reference Week Type" (Week A / Week B), "Default period duration (minutes)" (number), "School Days (1=Mon .. 7=Sun)" multi-select pill buttons 1..7.
  6. "Focus": Numbers "Focus duration (minutes)", "Short break (minutes)", "Long break (minutes)", "Sessions before long break", Checkbox "Auto-start next session".
  7. "Grades": Selects "Grading Scale" (IB 1–7 Scale / Percentage (0–100%) / Custom Max Score), conditional Number "Custom Maximum Grade", Extended Essay (EE), Theory of Knowledge (TOK), Number "Target IB Total (1-45)", Checkbox "Show IB Diploma Predicted Total (out of 45)"; "IB Core Modules" section with 3 checkboxes (Extended Essay, Theory of Knowledge, CAS Hours).
  8. "Data & Backup": Checkbox "Enable automatic daily SQLite backup", Numbers "Backups to keep", "CAS visual guide hours per strand"; Action buttons: "Export JSON", "Import JSON", primary "Create Backup Now", "Load Sample Data", danger "Remove Sample Data" (visible when sample rows exist); monospace path "Local Data Folder"; "Available Backups" list with file size & "Restore" buttons.
  9. "Shortcuts": Text input "Global Quick-Add Shortcut (e.g. CommandOrControl+Shift+Space)" + bullet list of "In-App Keyboard Shortcuts" (Ctrl/Cmd+K, Ctrl/Cmd+N, Ctrl/Cmd+1..7, Ctrl/Cmd+,).
  10. "About": App Name + green badge "100% Offline", Version, Runtime ("Electron · Node"), Offline Mode statement, License MIT, button "View User Manual" (opens clean modal).

7. EXTRA SURFACES (Small Standalone Frames — Light & Dark)
- First-Run "Subject Setup (Step 1 of 4 .. 4 of 4)" Wizard (centered 680px card):
  - Step 1: Language selector, Week A/B start date + type, and 3 start cards: primary "IB Diploma Preset (6 groups)", secondary "Start from a Blank List", ghost "Skip for Now".
  - Step 2 (IB Preset): 6 Group cards ("Group 1: Studies in Language & Literature" .. "Group 6: The Arts / Elective") with clickable quick-pick suggestion chips + free-text Subject Name, Short Name, Level, Teacher, Room inputs. *(Also show small Step 2 Blank single-add variant, Step 3 Review with Up/Down + 12 colors, and Step 4 IB Core toggles + Launch at login + generic Sample Data checkbox.)*
- Zero-Subject Empty State Card: Calm centered prompt "No subjects set up yet", explanatory copy, primary "Set Up Your Subjects" + secondary "Manage Subjects".
- Quick Search Modal ("Quick Search" Ctrl+K, 560px): Auto-focused search box ("Search tasks, exams, subjects, or IB items..."), hint "Press Enter to jump, Esc to close.", matching rows with type/subtitle badges on right.
- Quick Add Task Modal ("New Task" Ctrl+N): Clean compact form modal matching Homework's TaskFormModal.
- Toast Feedback Banner: Fixed bottom-right card with 4px left semantic border (Success/Danger/Info), message text, and close button.
- Native Desktop System Tray Menu Popup (compact OS context menu): "Open Study Planner", "Quick Add Task", "Go to Today", separator, "Quit".
- Native OS Notification Toast Cards (2 compact examples):
  1. Single reminder: "Class Starting Soon" — "Biology starts at 08:30 (Lab 3)." with subtle "Mark Done" / "Snooze 10m" chips.
  2. Sleep/Wake Catch-Up Summary: "Missed Reminders Summary" — "You missed 4 reminders while away."
- Corrupted-Database Recovery Dialog ("Database Recovery", centered 600px card): Alert message, quarantined file path, primary "Restore Latest Valid Backup" + danger "Start Fresh (Empty Database)".

8. QUALITY & LOCALIZATION RULES
- Maintain WCAG AA contrast across Light and Dark modes on every button, badge, border, and disabled state.
- Layouts MUST tolerate 30–40% text expansion for Vietnamese (e.g., "Khởi động & Chạy nền", "Đánh giá Nội bộ (IA)", "Tự động sao lưu SQLite hằng ngày") and tall glyphs for Simplified Chinese ("课程表", "IB 核心追踪", "清除示例数据") using wrap-safe flex rows and non-truncating button padding.
- Keep tabular numbers across timers, dates, periods, and grades. Zero stock photography or playful clutter.
~~~~

---

## PART B — SPLIT VERSION (Use One Prompt at a Time if Master Prompt Exceeds Context)

Paste the **Foundation Prompt** first, then paste any screen prompt one by one into the same Google Stitch project/thread.

### 1. Foundation Prompt (Paste First)

```text
Design the foundation design system and desktop app shell for "Study Planner", a 100% offline desktop study planner for an IB Diploma student (Windows/macOS/Linux, 1440×900 desktop window ONLY, no mobile/tablet views).

Generate Light and Dark theme foundation frames sharing one layout:
- Typography: Inter with Vietnamese & Simplified Chinese fallback ("Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Noto Sans, PingFang SC, Microsoft YaHei, sans-serif") + monospace tabular numbers. Scale: 12 / 14 / 15 / 18 / 20 / 24px.
- Light palette: Canvas #f8fafc, Surface #ffffff, Elevated #f1f5f9, Hover #e2e8f0, Text #0f172a / #475569 / #64748b, Border #e2e8f0 / #cbd5e1, Accent #2563eb, Success #15803d, Warning #b45309, Danger #b91c1c, Info #0369a1.
- Dark palette: Canvas #0f172a, Surface #1e293b, Elevated #273449, Hover #334155, Text #f8fafc / #cbd5e1 / #94a3b8, Border #334155 / #475569, Accent #3b82f6, Success #22c55e, Warning #f59e0b, Danger #ef4444, Info #38bdf8.
- Radii: 4px / 8px / 12px / 9999px. Spacing: 4 / 8 / 12 / 16 / 24 / 32px.
- 12 Subject colors (#2563eb, #7c3aed, #0d9488, #16a34a, #d97706, #e11d48, #0284c7, #4f46e5, #059669, #ea580c, #db2777, #475569) rendered as high-contrast pill badges ("SubjectBadge") with #ffffff or #0f172a text.
- App Shell (no top-bar theme toggle; theme is in Settings):
  - Left Sidebar (220px): "Study Planner" brand header + nav items in order: Today (Ctrl+1), Timetable (Ctrl+2), Homework (Ctrl+3), Exams (Ctrl+4), Grades (Ctrl+5), Focus (Ctrl+6), IB Tracker (Ctrl+7), Settings (Ctrl+,).
  - Top Header Bar (56px): Localized date ("Wednesday, 16 December 2026") + "Week A" accent badge on left; "Search (Ctrl+K)" button on right.
- Must accommodate 30–40% text expansion (Vietnamese) and CJK characters cleanly.
```

### 2. Screen Follow-Up Prompts

#### Today
```text
Using the same design system, design the Today screen ("Today - Light" and "Today - Dark") at 1440×900:
- Header row: H1 "Today" + "Week A" accent badge on left, primary "+ Quick Add Task" button on right.
- 2x2 grid of equal-width Cards:
  1. "Today's Classes" (ghost link "Timetable"): rows with compact SubjectBadge + subject name ("BIO" Biology HL, "MAI" Maths AI SL) and tabular time/room ("08:30–09:20 (Lab 3)").
  2. "Due Today" (ghost link "Homework"): red "Overdue Tasks" badge + checkbox items above today's due tasks checkboxes.
  3. "Upcoming Exams" (ghost link "Exams"): exam title + warning readiness badge ("67% ready").
  4. "Nearest IB Milestones" (ghost link "IB Tracker"): category badge ("IA"/"EE"/"TOK") + title + short date ("2026-12-22").
- Also show a compact Zero-Subject empty state variant above the grid with "No subjects set up yet" and "Set Up Your Subjects" CTA.
```

#### Timetable
```text
Using the same design system, design the Timetable screen ("Timetable - Light" and "Timetable - Dark") at 1440×900:
- Header row: H1 "Timetable" + "Week A" accent badge; controls: "Previous Week", "This Week", "Next Week", secondary "Manage Subjects", primary "+ Add Class".
- 2-column grid of Weekday Cards ("Monday" through "Friday"): each slot item has a 3px left border in the subject's hex color, compact SubjectBadge + bold subject name, subline "08:30–09:20 · A · Lab 3", and subtle "Delete" ghost button.
- Include the "Add Class" modal frame: Subject select, Week ("Both Weeks (A & B)" / "Week A" / "Week B"), Day, Start Time, End Time, Period #, Room Override.
```

#### Homework & Tasks
```text
Using the same design system, design the Homework screen ("Homework - Light" and "Homework - Dark") at 1440×900:
- Header row: H1 "Homework & Tasks" + primary "+ New Task" button.
- Filter bar card: Selects for "Status" (Pending/Completed/All), "Subject" (All + subjects), and "Priority" (All/Low/Medium/High).
- Vertical stack of Task Cards: checkbox + bold title (line-through when done), compact SubjectBadge ("CHEM"), Priority badge ("High" red / "Medium" amber / "Low" neutral), subtask progress accent badge ("2/4"), "Edit", "Delete"; due timestamp subline; indented subtasks checklist with checkboxes, delete "×", inline "Add subtask..." input + "Add" button.
- Include the "New Task" modal frame: Task Title, Subject ("None" optional), Priority, Due Date & Time, Estimated Minutes, Description textarea.
```

#### Exams
```text
Using the same design system, design the Exams screen ("Exams - Light" and "Exams - Dark") at 1440×900:
- Header row: H1 "Exams" + primary "+ Add Exam" button.
- Exam Cards stack: Card title ("Biology HL Paper 2 Mock") + actions (SubjectBadge "BIO", "75% ready" accent badge, "Mark Completed" button, "Delete"); metadata line ("18 Jan 2027 (in 33 days) · 120m · Paper 2 · Lab 3"); bold "Revision Checklist" with topic checkboxes + "×" delete + inline "Add revision topic..." input and "Add" button.
- Include the "Add Exam" modal frame: Subject select, Exam Title, Paper Name, Exam Date & Time, Duration (min), Location.
```

#### Grades
```text
Using the same design system, design the Grades screen ("Grades - Light" and "Grades - Dark") at 1440×900:
- Header row: H1 "Grades & IB Predicted Score" + primary "+ Add Assessment".
- Top Summary Card: "Predicted Total: 39/45" (20px bold) + badges "Subject Points: 37 (6 subjects entered)" and "EE / TOK Bonus: +2"; optional amber note banner when counted subjects != 6 ("Note: 5 subjects are flagged to count toward the IB total (IB Diploma uses 6)."); 2-column selects for "Extended Essay (EE)" and "Theory of Knowledge (TOK)" (A–E); red failing condition text if Grade E selected.
- Below: 2-column grid of per-subject Cards (e.g., Maths AI SL, Psychology HL, Biology HL, Chemistry SL, Vietnamese Lang & Lit HL, English B SL) with SubjectBadge + level, "Avg: 84%", "Predicted: 6", assessment rows ("Mock 1 (Mock Exam)" — "IB 6 (84/100)" + "×").
- Include an alternate non-IB "Grade Summary" header card variant ("Percentage (0–100%)" / "Out of 20") and the "Add Assessment" modal frame.
```

#### Focus Timer
```text
Using the same design system, design the Focus screen ("Focus - Light" and "Focus - Dark") at 1440×900:
- Header row: H1 "Focus Timer".
- Centered Timer Card: mode buttons ("Focus", "Short Break", "Long Break"), large 56px monospace tabular countdown ("25:00"), control buttons ("Start"/"Pause", "Reset", "Complete Session"), and 2-column linking selects ("Linked Task", "Linked Subject").
- Bottom Card "Recent Focus Sessions": list rows with mode badge ("Focus" accent / "Short Break" success), optional SubjectBadge, minutes ("25 min"), and localized end timestamp.
```

#### IB Core Tracker
```text
Using the same design system, design the IB Tracker screen ("IB Tracker - Light" and "IB Tracker - Dark") at 1440×900:
- Header row: H1 "IB Core Tracker" + "+ Add Item" (or "+ Log CAS Activity" on CAS tab).
- Tabs: "Internal Assessments (IA)" | "Extended Essay (EE)" | "Theory of Knowledge (TOK)" | "CAS Hours".
- On IA/EE/TOK tab: Cards with title, optional SubjectBadge (on both IA and EE), status dropdown ("Not Started" / "In Progress" / "Submitted" / "Completed"), dated milestone checkboxes + inline "Milestone title..." input & "Add Milestone".
- On CAS Hours tab: 3 strand progress cards ("Creativity", "Activity", "Service") showing "18 / 50 hrs" + "% badge", and "Total CAS Hours: 42" log card with strand badges, dates, hours, reflections, and Delete buttons. Show both "Add Item" and "Log CAS Activity" modal frames.
```

#### Settings & Subject Management
```text
Using the same design system, design the Settings screen ("Settings - Light" and "Settings - Dark") at 1440×900:
- Left settings sub-nav (200px, 10 buttons): General, Subjects, Startup & Background, Notifications, Timetable, Focus, Grades, Data & Backup, Shortcuts, About.
- Design the "Subjects" tab in full: "Run Setup Wizard" + "+ Add Subject", "Show archived subjects" toggle, ordered active subject rows (SubjectBadge w/ level, Short Name, IB Group badge, "Counted in total", teacher/room & linked counts subtitle, ↑/↓ reorder buttons, Edit, Archive, Delete), Archived section, Add/Edit Subject modal (12-color swatch picker + custom hex), and "Delete Subject Permanently?" modal showing exact linked counts.
- Show clean layouts for the other 9 real tabs matching every control: General (6 selects), Startup & Background (no-tray warning badge + 3 toggles), Notifications (status badge + Send Test Notification, master + 6 type toggles, lead times/quiet hours/sound inputs), Timetable (Week A/B start, type, duration, school days 1..7 pills), Focus (4 numbers + auto-start toggle), Grades (Grading Scale select, Custom Max, EE/TOK, Target Total, Show IB Total toggle, EE/TOK/CAS module toggles), Data & Backup (auto-backup, retention, CAS target, Export/Import JSON, Create Backup, Load/Remove Sample Data, backups list), Shortcuts (global input + in-app list), About (100% Offline badge + View User Manual).
```

#### Extra Surfaces (Wizards, Tray, Notifications, Search, Recovery)
```text
Using the same design system, design small standalone frames (Light & Dark) for Study Planner's extra surfaces:
1. 4-Step First-Run "Subject Setup (Step 1 of 4 .. 4 of 4)" Wizard (680px centered card): Language + Week A/B + 3 start choices ("IB Diploma Preset (6 groups)" / "Start from a Blank List" / "Skip for Now"); Step 2 (6 IB group cards with quick-pick suggestion chips + free-text inputs); Step 3 (Review, ↑/↓ reorder, 12 color swatches + hex); Step 4 (EE/TOK/CAS toggles, Launch at login, Load generic sample data).
2. "Quick Search" modal (Ctrl+K) with auto-focused input, "Press Enter to jump, Esc to close." hint, and result rows with badges.
3. Bottom-right Toast banner (success/danger/info left accent border).
4. Desktop System Tray menu ("Open Study Planner", "Quick Add Task", "Go to Today", separator, "Quit") + 2 Native OS Notification cards ("Class Starting Soon" and "Missed Reminders Summary" catch-up).
5. "Database Recovery" screen (600px centered card): quarantined file note + "Restore Latest Valid Backup" + danger "Start Fresh (Empty Database)".
```

---

## PART C — REUSABLE ITERATION PROMPTS (10 Follow-Ups)

1. **Collapsible Sidebar**: `"Refine the App Shell so the 220px left sidebar can collapse to a 64px icon-only rail with tooltips preserving the exact 8 items in order (Today through Settings), gaining horizontal breathing room on 1440×900."`
2. **Higher Task Density**: `"Increase information density on the Homework screen slightly so more tasks and subtasks fit above the fold at 1440×900 without hiding due dates, SubjectBadge, Priority pills, or subtask progress."`
3. **Calmer Accent Color**: `"Shift the primary accent color across both Light and Dark themes from electric blue to a calm academic indigo/teal while maintaining WCAG AA contrast (>= 4.5:1) on all buttons, focus rings, and Week A/B badges."`
4. **Empty State Warmth**: `"Redesign all Zero-Subject Empty State and empty module cards to feel calm and inviting with subtle vector icons and clear 'Set Up Your Subjects' CTA hierarchy without adding decorative clutter."`
5. **Dark Theme Contrast Audit**: `"Audit and refine Dark theme surfaces (#0f172a / #1e293b / #273449) and border contrast so cards, inputs, SubjectBadge pills, and amber/red warnings separate cleanly without harsh white glare."`
6. **Grades & CAS Visual Clarity**: `"Improve the visual hierarchy of the Grades IB Predicted Total card and CAS 3-strand progress cards using clean tabular typography and subtle progress bars without inventing extra metrics."`
7. **Focus Timer Calm View**: `"Redesign the Focus Timer card so the 25:00 tabular countdown, Focus/Short Break/Long Break selector, and Start/Pause controls feel serene and distraction-free while keeping Linked Task and Linked Subject selectors accessible below."`
8. **Vietnamese & CJK Stress Test**: `"Stress-test the Settings sub-nav, IB Tracker tabs, and Homework filter bar with long Vietnamese labels ('Khởi động & Chạy nền', 'Đánh giá Nội bộ (IA)', 'Tự động sao lưu SQLite hằng ngày') and Simplified Chinese ('IB 核心追踪', '清除示例数据') to ensure zero truncation or awkward wrapping."`
9. **Timetable Visual Grid**: `"Present the Timetable Monday–Friday slots in a cleaner time-aligned column layout where each class block uses its 3px subject color bar, compact SubjectBadge, Week A/B tag, and room cleanly."`
10. **Settings Tab Scanability**: `"Polish Settings right-hand panels with clearer section dividers, aligned helper descriptions, and cleaner grouping between toggles, numeric inputs, and destructive actions like 'Remove Sample Data' and 'Delete Permanently'."`

---

## PART D — HOW TO APPLY THE STITCH DESIGN BACK INTO THE APP

1. **Exports to Take from Stitch**:
   - Export Light & Dark screenshots (`.png`) of every screen as visual reference.
   - Export generated CSS tokens and HTML/JSX markup from Stitch (or Figma frame if synced).
2. **Repo Files to Hand to the Coding AI**:
   - [docs/11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md) (token & component contracts)
   - `src/renderer/theme/tokens.css`, `src/renderer/theme/light.css`, `src/renderer/theme/dark.css`, `src/renderer/theme/global.css`
   - `src/renderer/ui/*` (`Button.tsx`, `Card.tsx`, `Input.tsx`, `Select.tsx`, `Modal.tsx`, `Feedback.tsx`, `SubjectBadge.tsx`)
   - `src/renderer/app/RouterShell.tsx` and `src/renderer/features/*`
3. **Exact Implementation Prompt to Paste**:

```text
Follow AGENTS.md strictly. Apply the attached Google Stitch designs by updating ONLY src/renderer/theme/ (tokens.css, light.css, dark.css, global.css), src/renderer/ui/, src/renderer/app/RouterShell.tsx, and the JSX/layout inside src/renderer/features/.

Hard rules:
- Do NOT modify src/core/, src/main/, src/preload/, src/shared/, or src/renderer/store/.
- Keep every existing prop interface in src/renderer/ui/, every window.studyPlanner IPC call, and every i18next translation key (en, vi, zh-CN).
- Keep SubjectBadge hex colors dynamic from the database with getContrastTextColor().
- Zero network calls or external fonts/CDNs. Preserve CSP (default-src 'self').
- After applying, run: pnpm check:i18n && pnpm check:boundaries && pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm check:offline.
```

---

## Multi-Curriculum Surfaces Added (`CR-002`)

Include these additional surfaces in Stitch iterations using the same `DESIGN.md` v2 tokens and ruled-sheet cards:

- **Program Picker (Wizard Step 1)**: Search bar, region filter pills (`All`, `VN`, `CN`, `Intl`, `UK`, `US`, `Custom`), 2-column selectable curriculum cards with region & verified badges, stage dropdown, and optional second-program dropdown.
- **Settings -> Program & Grading**: Estimate disclaimer banner, primary program selector, active program cards with `verified` / `lastReviewed` metadata, term weights table, and **Custom Program Editor** modal (scale bounds, rounding, band table, assessment category weights, live preview badge).
- **Multi-Program Grades View**: Stacked per-program summary cards (strictly separated; never mixed), adaptive score modal (scale-aware input + category + term), term average badges, target gap badge, and Vietnam 3-subject combination selector.
- **Program Tracker**: Adapts sidebar label/icon to the primary curriculum (IB keeps IA/EE/TOK/CAS; Vietnam/UK/US/China display template milestone checklists).
