# 01 — Product Specification

- **Purpose**: Define the product vision, target user, goals, non-goals, user stories per module, and concrete end-to-end usage scenarios for Study Planner.
- **Audience**: Product owners, software architects, developers, QA engineers, and UI/UX designers (including the future Google Stitch UI phase).
- **Prerequisites**: None.
- **Related Docs**: [00-README-INDEX.md](00-README-INDEX.md) · [02-REQUIREMENTS.md](02-REQUIREMENTS.md) · [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md) · [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md)

---

## 1. Product Vision

**Study Planner** is a distraction-free, 100% offline desktop application tailored to a single International Baccalaureate (IB) Diploma Programme student. It unifies daily scheduling (with Week A/B rotation), homework tracking, exam revision, IB 1–7 grade & 45-point predicted score calculation, Pomodoro focus sessions, and IB Core tracking (IA, EE, TOK, CAS) in one local-first workspace.

Because the final visual design will be produced later in **Google Stitch**, the product is engineered with a strict separation between core domain logic and the presentation layer so the entire UI can be replaced without altering business rules, database schemas, or background services.

---

## 2. Target User & Persona

| Attribute            | Description                                                                                                                                                                                   |
| :------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Persona**          | One IB Diploma Programme student (Grades 11–12 / DP1–DP2), ages 16–19.                                                                                                                        |
| **Device Context**   | Personal laptop (Windows 10/11, macOS Intel/Apple Silicon, or Linux x64) used at home, in classrooms, and in libraries without guaranteed Wi-Fi.                                              |
| **Language Context** | Multilingual student or family environment requiring instant switching between English (`en`), Vietnamese (`vi`), and Simplified Chinese (`zh-CN`).                                           |
| **Pain Points**      | Generic to-do apps lack Week A/B school timetables, IB 1–7 + EE/TOK bonus math, and IA/EE/TOK/CAS milestone & hours tracking; cloud apps require accounts, subscriptions, or internet access. |

---

## 3. Goals & Non-Goals

### Goals

1. **Complete Offline Independence**: Install, launch, schedule, notify, and back up data with zero internet connectivity.
2. **IB-Native Workflows**: First-class support for 6 IB subjects (SL/HL), Week A/B timetables, 1–7 grading with the 45-point predicted total, and IA/EE/TOK/CAS tracking.
3. **Reliable Background Reminders**: Persist reminders in SQLite, run a main-process scheduler even when the window is closed to tray, and catch up cleanly after laptop sleep/wake.
4. **Data Ownership & Resilience**: Local SQLite storage, one-click JSON export/import, automatic rolling DB backups, and safe recovery from corrupted database files.
5. **UI Replaceability**: Deliver a clean, functional minimal UI now, and swap in the Google Stitch UI later without touching `src/core/` or `src/main/`.

### Non-Goals

1. **Multi-user accounts, authentication, or cloud sync** (strictly single-user local app).
2. **Collaborative features** (sharing timetables, teacher portals, or peer messaging).
3. **Mobile apps (iOS/Android)** or web-hosted SaaS deployment.
4. **Built-in telemetry, crash reporting to remote servers, or auto-update checks**.
5. **Code signing / notarization** in the initial release (placeholders only; documented for future release).

---

## 4. User Stories by Module

| Module                   | ID    | User Story                                                                                                                                                                                          |
| :----------------------- | :---- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Today Dashboard**      | US-01 | As an IB student, I want to see today's Week A/B classes, due/overdue homework, upcoming exams, and nearest IB milestones on one screen so I can plan my day in seconds.                            |
| **Timetable**            | US-02 | As a student on a two-week schedule, I want to configure a Week A/B rotation start date and view/edit my classes per week so I always know which room and subject comes next.                       |
| **Homework & Tasks**     | US-03 | As a student, I want to create homework tasks linked to IB subjects with due dates, priority, estimated time, and subtasks so I can break large assignments into manageable steps.                  |
| **Exams**                | US-04 | As an exam candidate, I want to track exam dates, paper names, locations, and a per-exam revision checklist so I can measure readiness before exam week.                                            |
| **Grades**               | US-05 | As an IB student, I want to record assessments (1–7 IB grades or raw scores) and predicted grades per subject, and automatically see my predicted total out of 45 (including the 0–3 EE/TOK bonus). |
| **Focus (Pomodoro)**     | US-06 | As a student, I want a configurable Pomodoro timer linked to a specific task or subject that notifies me when a session ends and logs my focus minutes.                                             |
| **IB Tracker**           | US-07 | As a DP student, I want to track IA, EE, and TOK milestones plus log CAS hours across Creativity, Activity, and Service strands with reflections.                                                   |
| **Quick Search**         | US-08 | As a student, I want to press a shortcut (`Ctrl/Cmd+K`) to search across tasks, exams, subjects, and IB items and jump straight to them.                                                            |
| **Notifications & Tray** | US-09 | As a student, I want native OS notifications for upcoming classes, task deadlines, exams, IB milestones, and a daily summary—even when the app window is closed to the tray.                        |
| **Settings & Data**      | US-10 | As a user, I want to switch languages (`en`, `vi`, `zh-CN`), toggle themes, configure quiet hours, export/import JSON, and restore automatic DB backups without restarting.                         |

---

## 5. End-to-End Usage Scenarios

### Scenario A: A Typical School Day

1. The student opens their laptop at 07:30. Study Planner launched minimized to the system tray at login.
2. At 08:00 (configured Daily Summary time), a native notification summarizes: _"3 classes today (Week B), 2 tasks due, 1 exam in 5 days."_
3. Ten minutes before Period 1 (`HL Mathematics AA`), a class reminder fires. Clicking the notification opens the **Today** dashboard focused on the Timetable preview.
4. During a free period, the student opens the app, clicks **Focus**, selects the task _"TOK Essay Outline"_, and starts a 25-minute Pomodoro. When the timer finishes, a notification plays, the session is logged, and the student marks two subtasks complete.

### Scenario B: Exam Week Preparation

1. Two weeks before Mock Exams, the student opens **Exams** and adds _Chemistry HL Paper 2_ with a 6-topic revision checklist.
2. Configured exam lead-time reminders (e.g., 7 days, 1 day, 2 hours before) are persisted in `reminders`.
3. As the student checks off revision topics, the exam readiness progress bar updates on both **Exams** and **Today**.
4. After receiving the mock result (`6`), the student logs it in **Grades**, updating their subject average and recalculating their predicted IB total (e.g., `39/45`).

### Scenario C: Missed Deadlines While Laptop Slept

1. The student closes their laptop lid on Friday evening with Study Planner running in the tray.
2. Two task deadlines (Saturday 18:00 and Sunday 12:00) and one IB milestone reminder pass while the laptop is asleep.
3. On Monday morning at 07:45, the student opens the laptop. The main-process `powerMonitor` `resume` event triggers the scheduler catch-up pass.
4. Instead of spamming 3 separate popups, the scheduler groups the missed reminders into **one summary notification**: _"You missed 3 reminders while away (2 tasks, 1 IB milestone)"_ and marks all 3 in `notification_log` so none are sent twice. Clicking it opens **Today** filtered to overdue/upcoming items.
