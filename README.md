# Study Planner

A **100% offline**, single-user, cross-platform **K–12+ multi-curriculum desktop study planner** for students from Grade 1 through Grade 12+ and university preparation. Built with Electron, React, TypeScript, and local SQLite.

---

## Core Principles

- **100% Offline & Private**: Zero runtime network requests, zero telemetry, zero remote fonts or CDNs, and no auto-update checks. Enforced by a strict Content Security Policy (`default-src 'self'`) and audited after every build (`pnpm check:offline`). All data lives in a single local SQLite database.
- **K–12+ Multi-Curriculum (Programs as Data)**: Supports **27 built-in education presets** spanning Primary (Grades 1–5/6), Middle School (Grades 6–9), High School (Grades 10–12), International curricula (IB PYP/MYP/DP, Cambridge IGCSE/IAL, Pearson Edexcel), and a fully editable **Custom Program**. Supports switching programs in one click or tracking two curricula in parallel without mixing aggregates or losing existing grades.
- **Context-Aware Adaptive UI**: Modules, subject fields (such as IB SL/HL, GPA credits), Week A/B rotation, and grade calculators adapt automatically to your chosen grade level and curriculum. Every module can also be toggled on or off anytime.
- **Multilingual (7 Languages)**: Bundled support for English (`en`), Vietnamese (`vi`), Simplified Chinese (`zh-CN`), Traditional Chinese (`zh-TW`), French (`fr`), German (`de`), and Spanish (`es`) with instant runtime switching, OS language detection, `Intl` date/number formatting, and 100% key parity across main and renderer.
- **Clean Architecture & Replaceable UI**: Pure domain logic in `src/core/` never imports Electron, React, or OS APIs (`pnpm check:boundaries`). UI components and CSS custom-property tokens (`src/renderer/theme/`, `src/renderer/ui/`) are strictly decoupled behind a Zod-validated `contextBridge` IPC boundary.

---

## Supported Education Programs (27 Built-in Presets)

> **Note**: Program calculations and grade bands are **estimates for planning**. Always verify official promotion, exam, and grading rules with your school or exam board. See [docs/41-PROGRAM-PRESETS.md](docs/41-PROGRAM-PRESETS.md) for preset details.

| Region / System | Primary (Grades 1–5/6) | Middle (Grades 6–9) | High School / Upper (Grades 10–12+) |
| :--- | :--- | :--- | :--- |
| **Vietnam** | Tiểu học (Grades 1–5, TT27) | THCS (Grades 6–9, TT22) | THPT (Grades 10–12, 1/2/3 weights, 3-subject combo) |
| **China** | 小学 Primary (Grades 1–6) | 初中 Junior High (Grades 7–9 / Zhongkao) | 高中 Senior High (Gaokao 750 estimator) |
| **International** | IB PYP (Grades 1–5) | IB MYP (Grades 6–10) | IB DP (1–7, EE/TOK /45), Cambridge IGCSE & IAL, Edexcel IGCSE & IAL |
| **United Kingdom** | UK Primary KS1–KS2 (Years 1–6) | UK KS3 (Years 7–9) | UK GCSE (9–1), A-Level (A*–E & UCAS Tariff), AQA / OCR |
| **United States** | US Elementary (Grades 1–5) | US Middle School (Grades 6–8) | US High School (Letter A–F, unweighted/weighted 4.0 GPA, AP & SAT/ACT) |
| **Europe & Asia-Pacific** | — | — | French Baccalauréat (/20), German Abitur (0–15 / 1.0–6.0), Singapore-Cambridge A-Level, HKDSE (5**–1), Australia Senior, Canada High School |
| **Custom** | Custom Program (Grades 1–12 & College) | Custom Program | Flexible %, 4.0 GPA, 10-pt, 20-pt, 5-pt, Letter A–F, and custom band/weight/term JSON editor |

---

## Key Features

- **Custom Setup Wizard (4 Steps)**: Choose language, filter programs by education level (`Primary`, `Middle`, `High`, `All`) and region, toggle visible modules, pick fixed weekly vs. alternating Week A/B timetable, customize academic terms, add subjects with level-appropriate quick suggestions (no hardcoded subjects), and optionally load removable sample data.
- **Today Dashboard**: At-a-glance daily classes, due & overdue homework with live completion progress, upcoming exams countdown, and nearest program milestones.
- **Timetable**: Customizable period bells, breaks, lunch, homeroom, and activity rows; optional Week A/B rotation; and Days Off / school holidays that sync automatically with the Calendar.
- **Calendar**: Month view combining homework deadlines, exams, program milestones, school days off, and toggleable built-in public holidays (**VN**, **CN**, **International**).
- **Homework & Exams**: Filterable tasks with subtasks, priorities, estimated durations, and exam revision checklists with readiness percentage tracking.
- **Multi-Curriculum Grades Engine**: Stores raw scores and calculates term averages, year roll-ups, weighted/unweighted GPA, UCAS Tariff points, IB predicted totals (out of 45), 3-subject university combination sums, and target score gaps cleanly per program.
- **Focus Timer (Pomodoro)**: Configurable work/short-break/long-break timer linked to tasks or subjects with session history logging.
- **Adaptive Program Tracker**: Tracks IB Core (`IA`, `EE`, `TOK`, `CAS`), Vietnam THPT / Grade 10 milestones, China Zhongkao / Gaokao mocks, UK NEA / Mocks, US AP / SAT-ACT dates, and custom milestone checklists.
- **Offline Scheduler, System Tray & Autostart**: Persistent SQLite reminders and `notification_log` (no duplicate alerts), grouped sleep/wake catch-up summary notifications, quiet hours, snooze, Linux no-tray safe fallback, and launch-at-login support.
- **Quick Search & Shortcuts**: Command-style search modal (`Ctrl/Cmd + K`), quick-add homework (`Ctrl/Cmd + N` or optional global shortcut), screen navigation (`Ctrl/Cmd + 1..8`), and Light/Dark/System themes with a theme-matched custom window titlebar.
- **Data Ownership & Recovery**: Full JSON export/import (backward-compatible with older schemas), automatic rolling SQLite backups, and corrupted-database quarantine & recovery screen.

---

## Tech Stack

- **Desktop & Build**: Electron 33, `electron-vite`, `electron-builder`, Node.js 20+ LTS, `pnpm`
- **Renderer**: React 18, TypeScript (`strict`), Zustand, CSS custom properties (design tokens), GSAP, Anime.js, Lenis, bundled `@fontsource-variable` fonts (Inter, Fraunces, JetBrains Mono)
- **Main & Persistence**: Node.js, `better-sqlite3` with versioned SQL migrations (`migrations/`), rotating local file logger
- **Security & IPC**: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, typed `contextBridge` API (`window.studyPlanner`) with `zod` schema validation
- **Localization & Testing**: `i18next` + `react-i18next` (7 locales, 5 namespaces), Vitest, ESLint, Prettier

---

## Target Installers

- **Windows 10 / 11**: NSIS installer/uninstaller `.exe` & portable `.zip` (`x64` and `arm64`)
- **macOS**: `.dmg` & `.pkg` (`x64` Intel, `arm64` Apple Silicon, and `universal`)
- **Linux**: `.deb` & `.rpm` (`x64` and `arm64`)

> Apps are currently distributed unsigned (see [docs/25-USER-MANUAL.md](docs/25-USER-MANUAL.md) for OS-specific first-launch notes).

---

## Quick Commands

Requires **Node.js 20+ LTS**, **pnpm**, and C++ build tools for compiling `better-sqlite3` (see [docs/20-DEV-ENVIRONMENT-SETUP.md](docs/20-DEV-ENVIRONMENT-SETUP.md)).

```bash
pnpm install             # Install dependencies and rebuild better-sqlite3 for Electron
pnpm dev                 # Launch Electron + Vite in dev mode
pnpm lint                # Run ESLint across the repository
pnpm format:check        # Check code formatting with Prettier
pnpm typecheck           # Run strict TypeScript checks (tsconfig.node.json & tsconfig.web.json)
pnpm check:boundaries    # Verify src/core/ has zero Electron, React, or OS imports
pnpm check:i18n          # Verify 100% key and {{placeholder}} parity across all 7 locales
pnpm test                # Run Vitest unit & integration suite under Electron Node ABI
pnpm build               # Build main, preload, and renderer production bundles into out/
pnpm check:offline       # Audit out/ to ensure zero external URLs or auto-updaters
pnpm verify:arch         # Verify native module / packaged binary architectures
pnpm pack:win            # Build Windows x64 NSIS (.exe) & portable (.zip)
pnpm pack:win:all        # Build Windows x64 + arm64 (.exe & .zip)
pnpm pack:mac            # Build macOS x64/arm64/universal (.dmg & .pkg) (macOS host)
pnpm pack:linux          # Build Linux x64 (.deb & .rpm) (Linux host)
pnpm pack:linux:arm64    # Build Linux arm64 (.deb & .rpm) (Linux arm64 host)
```

---

## Repository Layout

- `src/core/` — Pure domain logic, calculators, scale engine, reminder scheduler, and 27 curriculum presets (framework-agnostic)
- `src/main/` — Electron main process, SQLite repositories, migrations, backup/recovery, tray, autostart, notifications, IPC handlers
- `src/preload/` — Sandboxed `contextBridge` API surface (`window.studyPlanner`)
- `src/shared/` — Shared TypeScript DTOs, Zod IPC/preset schemas, i18n setup & formatters, public holidays, defaults
- `src/renderer/` — React app shell, custom titlebar, replaceable UI primitives, CSS design tokens, and feature views
- `src/locales/` — Bundled translations (`en`, `vi`, `zh-CN`, `zh-TW`, `fr`, `de`, `es`) across 5 namespaces
- `migrations/` — Versioned SQLite DDL migrations
- `tests/` — Vitest unit and SQLite/IPC integration tests
- `scripts/` — Architecture, i18n parity, offline audit, Electron Vitest runner, and packaging verification scripts
- `docs/` — Full specification, architecture, implementation guides, presets reference, and user manual

---

## Documentation & Governance

- [Documentation Index](docs/00-README-INDEX.md) — Navigation across architecture, data model, IPC contract, and execution docs
- [Program Presets Reference](docs/41-PROGRAM-PRESETS.md) — Formulas, scales, verification status, and regional notes
- [User Manual](docs/25-USER-MANUAL.md) — End-user setup, modules, backups, and OS install guide
- [Agent Rules](AGENTS.md) — Mandatory coding, offline, IPC, and architecture rules
- [Changelog](CHANGELOG.md) | [License](LICENSE)
