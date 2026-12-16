# 25 — Study Planner User Manual

- **Purpose**: End-user guide covering installation (including unsigned-app steps), first-run setup, daily usage of all modules, background notifications, language switching, backup/restore, and uninstalling.
- **Audience**: IB Diploma students using Study Planner (written so it can be embedded offline in the app).
- **Prerequisites**: None.
- **Related Docs**: [01-PRODUCT-SPEC.md](01-PRODUCT-SPEC.md) · [14-SECURITY-PRIVACY.md](14-SECURITY-PRIVACY.md)

---

## 1. Installing Study Planner

Study Planner runs **100% offline**—no account or internet connection is required after downloading the installer.

> [!NOTE]
> The initial release is **unsigned** (no paid developer certificate). Your operating system may show a security warning on first launch. Follow the steps below for your OS.

### Windows 10 & Windows 11

1. Download `Study-Planner-<version>-win-x64.exe` (most PCs) or `win-arm64.exe` (Snapdragon/ARM PCs).
2. Double-click the `.exe`. If **Windows Defender SmartScreen** says _"Windows protected your PC"_:
   - Click **More info** -> click **Run anyway**.
3. Follow the installer wizard and launch Study Planner.

### macOS (Intel & Apple Silicon)

1. Download `mac-arm64.dmg` (M1/M2/M3/M4), `mac-x64.dmg` (Intel), or `mac-universal.dmg`.
2. Open the `.dmg` and drag **Study Planner** to **Applications**.
3. On first launch, macOS Gatekeeper may say _"Study Planner cannot be opened because it is from an unidentified developer"_:
   - Open **System Settings -> Privacy & Security**, scroll down to the Security section, and click **Open Anyway** next to Study Planner (or Right-click the app in Applications -> **Open** -> **Open**).

### Linux (Ubuntu / Debian x64)

1. Download `study-planner_<version>_amd64.deb`.
2. Install via terminal:
   ```bash
   sudo apt install ./study-planner_<version>_amd64.deb
   ```
3. Launch **Study Planner** from your application menu.

---

## 2. First-Run Setup & Subject Configuration

When you open Study Planner for the first time (or click **Run Setup Wizard** in **Settings -> Subjects**), a 4-step wizard guides you through setup:

1. **Start Choice, Language & Week A/B**: Pick **English (`en`)**, **Tiếng Việt (`vi`)**, or **简体中文 (`zh-CN`)**, set your **Week A/B start date**, and choose:
   - **IB Diploma Preset (6 groups)**: Quick-pick suggestion chips for each IB group or type any custom subject name, level (`HL`/`SL`), teacher, and room.
   - **Start from a Blank List**: Add any subjects one by one (ideal for non-IB students).
   - **Skip for Now**: Start with zero subjects and add them later (every screen stays usable with a "Set Up Your Subjects" button).
2. **Review & Colors**: Reorder subjects with Up/Down arrows and pick from 12 high-contrast colors or enter a custom hex color.
3. **IB Core & Sample Data**: Toggle **EE**, **TOK**, and **CAS** tabs on/off, optionally enable **Launch at login**, and optionally generate generic sample data using your own subjects (removable in one click from **Settings -> Data & Backup**).

---

## 3. Using Each Module

- **Subjects Management (Settings -> Subjects)**: Add, edit, Up/Down reorder, recolor, **Archive** (hide from pickers while preserving history), **Restore**, or **Delete Permanently** (displays exact counts of linked tasks, exams, grades, classes, and IB items before deleting).
- **Today**: See today's Week A/B badge, scheduled classes, overdue & due-today homework, upcoming exams, and nearest IB milestones.
- **Timetable**: Build weekly schedules using your subjects across Week A, Week B, or Both weeks.
- **Homework**: Track assignments with optional subject links, due dates, priority, estimated time, and subtasks.
- **Exams**: Track exam dates, locations, paper names, and per-exam revision checklists.
- **Grades**: Record assessments per subject. Supports **IB 1–7 (out of 45)** across any number of counted subjects (shows a helpful note if counted subjects `!== 6`), **Percentage (0–100%)**, or **Custom Max Score** (toggleable in **Settings -> Grades**).
- **Focus**: Run a Pomodoro timer (25m work / 5m break by default) linked to any task or subject.
- **IB Tracker**: Track **IA** (linked to any subject) plus configurable **EE**, **TOK**, and **CAS** sections.
- **Quick Search**: Press `Ctrl+K` (`Cmd+K` on Mac) anytime to jump to any task, exam, subject, or IB item.

---

## 4. Background Mode & Notifications

- **Close to Tray**: By default, closing the window keeps Study Planner running in your system tray (or macOS menu bar) so reminders still fire. Right-click the tray icon and choose **Quit** to exit completely. _(On Linux desktops without a system tray, closing the window exits cleanly.)_
- **Quiet Hours & Sleep Catch-Up**: Configure quiet hours in **Settings -> Notifications**. If your laptop was asleep when reminders were due, Study Planner groups them into **one summary notification** when you wake up.

---

## 5. Language, Backups, & Uninstalling

- **Change Language**: Go to **Settings -> General -> Language** to switch between English, Tiếng Việt, and 简体中文 immediately without restarting.
- **Backup, Export & Sample Cleanup**: Study Planner automatically backs up your database daily. Export/import a `.json` file or click **Remove Sample Data** anytime in **Settings -> Data & Backup** to remove sample records without touching your real coursework.
- **Where Your Data Lives**:
  - Windows: `%APPDATA%\Study Planner\`
  - macOS: `~/Library/Application Support/Study Planner/`
  - Linux: `~/.config/Study Planner/`
- **Uninstalling**: Use your OS app uninstaller (`Add or Remove Programs`, move to Trash on Mac, or `sudo apt remove study-planner` on Linux). Your data folder is preserved unless you delete it manually.

---

## Multi-Curriculum Guide

- **Choosing or Adding Programs**: During first-run setup (or anytime in **Settings -> Program & Grading**), pick your primary curriculum (e.g., Vietnam National THPT, China Gaozhong, IB DP, UK GCSE/A-Level, Cambridge IGCSE/IAL, Edexcel, US High School, or Custom). You can add a second program at any time and assign each subject to its curriculum in **Settings -> Subjects**.
- **How Grades Are Calculated**: Study Planner stores your raw scores and computes averages, GPAs, point totals, and classification bands locally using the active scale of each subject's program. Two enabled programs are never mixed in averages or point totals. Switching primary programs never deletes or alters existing subjects or grades.
- **Customizing Rules**: Click **Duplicate as Custom Program** on any preset in **Settings -> Program & Grading** to customize scale min/max, rounding, pass mark, grade bands, assessment coefficients, or term weights, or share definitions via JSON export/import.
- **Estimate Disclaimer**: All calculations are *estimates for personal planning* — always check your school, province, or exam board for official rules.
