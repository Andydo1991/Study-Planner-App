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

## 2. First-Run Setup

When you open Study Planner for the first time, a 4-step setup wizard helps you:

1. Choose your language: **English (`en`)**, **Tiếng Việt (`vi`)**, or **简体中文 (`zh-CN`)**.
2. Set your school's **Week A/B start date** and whether that week is Week A or Week B.
3. Choose whether to **Launch at login** (off by default).
4. Optionally load **IB Sample Data** so you can explore the app right away.

---

## 3. Using Each Module

- **Today**: See today's Week A/B badge, scheduled classes, overdue & due-today homework, upcoming exams, and nearest IB milestones.
- **Timetable**: Manage your IB subjects (`SL`/`HL`) and assign classes to Week A, Week B, or Both weeks.
- **Homework**: Track assignments with due dates, priority, estimated time, and subtasks.
- **Exams**: Track exam dates, locations, paper names, and per-exam revision checklists.
- **Grades**: Record test/mock/IA scores or IB 1–7 grades, set EE & TOK letter grades (`A`–`E`), and see your predicted total out of **45**.
- **Focus**: Run a Pomodoro timer (25m work / 5m break by default) linked to any task or subject.
- **IB Tracker**: Manage **IA**, **EE**, and **TOK** milestones and log **CAS** hours across Creativity, Activity, and Service.
- **Quick Search**: Press `Ctrl+K` (`Cmd+K` on Mac) anytime to jump to any task, exam, subject, or IB item.

---

## 4. Background Mode & Notifications

- **Close to Tray**: By default, closing the window keeps Study Planner running in your system tray (or macOS menu bar) so reminders still fire. Right-click the tray icon and choose **Quit** to exit completely. _(On Linux desktops without a system tray, closing the window exits cleanly.)_
- **Quiet Hours & Sleep Catch-Up**: Configure quiet hours in **Settings -> Notifications**. If your laptop was asleep when reminders were due, Study Planner groups them into **one summary notification** when you wake up.

---

## 5. Language, Backups, & Uninstalling

- **Change Language**: Go to **Settings -> General -> Language** to switch between English, Tiếng Việt, and 简体中文 immediately without restarting.
- **Backup & Export**: Study Planner automatically backs up your database daily. You can also export/import a `.json` file anytime in **Settings -> Data & Backup**.
- **Where Your Data Lives**:
  - Windows: `%APPDATA%\Study Planner\`
  - macOS: `~/Library/Application Support/Study Planner/`
  - Linux: `~/.config/Study Planner/`
- **Uninstalling**: Use your OS app uninstaller (`Add or Remove Programs`, move to Trash on Mac, or `sudo apt remove study-planner` on Linux). Your data folder is preserved unless you delete it manually.
