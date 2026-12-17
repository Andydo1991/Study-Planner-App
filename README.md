<div align="center">
  <img src="build/icons/icon.png" width="96" height="96" alt="Study Planner Logo" />
  <h1>Study Planner</h1>
  <p>
    <strong>100% offline, privacy-first K–12+ multi-curriculum desktop study planner</strong><br />
    Built with Electron, React, TypeScript, local SQLite, and encrypted <code>.splanner</code> archives across 27 curricula and 7 languages.
  </p>

  <p>
    <img src="https://img.shields.io/badge/version-1.0.0--rc.1-4f46e5?style=flat-square" alt="Version 1.0.0-rc.1" />
    <img src="https://img.shields.io/badge/offline-100%25%20local-059669?style=flat-square" alt="100% Offline" />
    <img src="https://img.shields.io/badge/curricula-27%20presets-0284c7?style=flat-square" alt="27 Curricula" />
    <img src="https://img.shields.io/badge/languages-7%20bundled-d97706?style=flat-square" alt="7 Languages" />
    <img src="https://img.shields.io/badge/platforms-Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-1e1b16?style=flat-square" alt="Windows, macOS, Linux" />
    <img src="https://img.shields.io/badge/license-MIT-6b7280?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="#highlights">Highlights</a> ·
    <a href="#screenshots">Screenshots</a> ·
    <a href="#supported-education-programs">Curricula</a> ·
    <a href="#encrypted-splanner-archives--data-safety"><code>.splanner</code> Encryption</a> ·
    <a href="#downloads--platforms">Downloads</a> ·
    <a href="#architecture--tech-stack">Architecture</a> ·
    <a href="#development">Development</a>
  </p>

  <br />
  <img src="docs/screenshots/today-light.png" width="100%" alt="Study Planner — Today Dashboard (Light Theme)" />
</div>

---

## Light & Dark Themes

Designed around calm, distraction-free paper tones in **Light** mode and deep slate-indigo contrast in **Dark** mode, with a theme-matched custom window titlebar (`Win` / `macOS` / `Linux`).

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/today-light.png" alt="Today Dashboard — Light Theme" />
      <br /><sub><strong>Light Theme</strong> — Warm paper canvas with clear visual hierarchy</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/today-dark.png" alt="Today Dashboard — Dark Theme" />
      <br /><sub><strong>Dark Theme</strong> — Low-glare night palette with synced system theme</sub>
    </td>
  </tr>
</table>

---

<h2 id="screenshots">Module Screenshots</h2>

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/timetable.png" alt="Timetable with custom bell schedule and Week A/B" />
      <br /><sub><strong>Timetable</strong> — Custom bell periods, breaks, homeroom &amp; optional Week A/B</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/calendar.png" alt="Calendar view with deadlines, days off, and public holidays" />
      <br /><sub><strong>Calendar</strong> — Deadlines, exams, Days Off sync &amp; VN / CN / Intl holidays</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/grades.png" alt="Multi-curriculum Grades engine" />
      <br /><sub><strong>Multi-Curriculum Grades</strong> — Raw scores, averages, GPA, UCAS &amp; IB totals</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/focus-dark.png" alt="Focus Pomodoro Timer in Dark theme" />
      <br /><sub><strong>Focus Timer</strong> — Configurable Pomodoro rings linked to subjects &amp; tasks</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/settings-data.png" width="88%" alt="Settings — Data, Encrypted .splanner Export/Import, SQLite Backups, and Workspace Reset" />
  <br /><sub><strong>Data &amp; Backup</strong> — Encrypted <code>.splanner</code> export/import, rolling SQLite backups, and confirmation-guarded workspace reset</sub>
</p>

---

<h2 id="highlights">Highlights</h2>

- **100% Offline & Zero Telemetry**: No runtime network requests, no cloud accounts, no remote fonts, no CDNs, and no auto-updaters. Strictly enforced via `default-src 'self'` CSP and verified post-build (`pnpm check:offline`).
- **K–12+ Multi-Curriculum (Programs as Data)**: Ships **27 built-in education presets** from Primary (Grade 1) through High School / Pre-University, plus an editable **Custom Program**. Switch curricula anytime or run parallel programs without mixing grades.
- **Context-Aware Adaptive UI**: Modules, subject fields (e.g. IB SL/HL, GPA credits), bell schedules, Week A/B rotation, and grade calculators adapt dynamically to your chosen education stage.
- **7 Bundled Languages**: English (`en`), Vietnamese (`vi`), Simplified Chinese (`zh-CN`), Traditional Chinese (`zh-TW`), French (`fr`), German (`de`), and Spanish (`es`) with instant runtime switching, OS locale detection, `Intl` formatting, and 100% key parity.
- **Custom 4-Step Setup Wizard**: Pick language, filter programs by grade level (`Primary`, `Middle`, `High`, `All`) and region, toggle visible modules, configure timetable structure, add your own subjects freely, and optionally load removable sample data.
- **Background Scheduler, Tray & Autostart**: Persistent SQLite reminders and `notification_log` (no duplicates), grouped sleep/wake catch-up summary notifications, quiet hours, snooze, Linux no-tray safe fallback, and launch-at-login support.
- **Keyboard-First Workflow**: Quick search (`Ctrl/Cmd + K`), quick-add task (`Ctrl/Cmd + N` or global shortcut), instant module switching (`Ctrl/Cmd + 1..8`), and customizable animation levels (`Full`, `Reduced`, `Off`).

---

<h2 id="supported-education-programs">Supported Education Programs (27 Built-in Presets)</h2>

> **Estimate Notice**: Curriculum formulas, grade bands, and points tables are **planning estimates**. Always verify official promotion, exam, and grading rules with your school or exam board. See [docs/41-PROGRAM-PRESETS.md](docs/41-PROGRAM-PRESETS.md) for rule details and review status.

| Region / System | Primary (Grades 1–5/6) | Middle (Grades 6–9) | High School / Upper (Grades 10–12+) |
| :--- | :--- | :--- | :--- |
| **Vietnam** | Tiểu học (Grades 1–5, TT27) | THCS (Grades 6–9, TT22) | THPT (Grades 10–12, 1/2/3 weights, 3-subject combo) |
| **China** | 小学 Primary (Grades 1–6) | 初中 Junior High (Zhongkao) | 高中 Senior High (Gaokao 750 estimator) |
| **International** | IB PYP (Grades 1–5) | IB MYP (Grades 6–10) | IB DP (1–7, EE/TOK /45), Cambridge IGCSE &amp; IAL, Edexcel IGCSE &amp; IAL |
| **United Kingdom** | UK Primary KS1–KS2 (Years 1–6) | UK KS3 (Years 7–9) | UK GCSE (9–1), A-Level (A*–E &amp; UCAS Tariff), AQA / OCR |
| **United States** | US Elementary (Grades 1–5) | US Middle School (Grades 6–8) | US High School (A–F, unweighted/weighted 4.0 GPA, AP &amp; SAT/ACT) |
| **Europe &amp; APAC** | — | — | French Baccalauréat (/20), German Abitur (0–15 / 1.0–6.0), Singapore-Cambridge A-Level, HKDSE (5**–1), Australia Senior, Canada High School |
| **Custom** | Custom Program (Grades 1–12+) | Custom Program | Flexible %, 4.0 GPA, 10-pt, 20-pt, 5-pt, Letter A–F &amp; custom band/term JSON editor |

---

<h2 id="encrypted-splanner-archives--data-safety">Encrypted <code>.splanner</code> Archives &amp; Data Safety</h2>

All live app data is stored locally in SQLite (`study-planner.db`) for fast relational queries and integrity. When exporting or moving your data across machines, Study Planner uses a custom compressed &amp; encrypted **`.splanner`** binary archive (`src/core/backup/splannerCodec.ts`):

- **Custom Binary Container (`SPLNR001`)**: `8-byte Magic` + `Version` + `Flags` + `16-byte random Salt` + `12-byte random IV` + `16-byte GCM Auth Tag` + `gzip` + **`AES-256-GCM`** ciphertext (with AAD header authentication to reject tampering).
- **Two Encryption Modes**:
  - **Automatic App Encryption** *(leave password blank)*: Binary encrypted archive—unreadable as plain text, yet imports with one click on any Study Planner installation.
  - **Password-Protected Encryption** *(optional password)*: Derives a 256-bit key with **`scrypt`** (`N=16384, r=8, p=1`); importing prompts for the decryption password.
- **Backward Compatible**: Still imports legacy `.json` Study Planner exports seamlessly.
- **Built-in Data Safeguards**: Rolling automatic daily SQLite backups, corrupted-DB quarantine &amp; recovery screen, and a confirmation-guarded **Delete All Data** action to wipe everything back to a clean empty workspace (with optional Setup Wizard reset) without deleting existing backups.

---

<h2 id="downloads--platforms">Downloads &amp; Platforms</h2>

Installers are published under [GitHub Releases](https://github.com/Andydo1991/Study-Planner-App/releases):

| OS | Architecture | Installers &amp; Packages |
| :--- | :--- | :--- |
| **Windows 10 / 11** | `x64`, `arm64` | NSIS Installer/Uninstaller `.exe` + Portable `.zip` |
| **macOS** | `x64` (Intel), `arm64` (Apple Silicon), `universal` | `.dmg` Disk Image + `.pkg` Installer |
| **Linux** | `x64`, `arm64` | `.deb` (Debian / Ubuntu) + `.rpm` (Fedora / RHEL) |

> Apps are currently distributed **unsigned**. See the [User Manual](docs/25-USER-MANUAL.md) for OS-specific first-launch instructions (Windows SmartScreen / macOS Gatekeeper).

---

<h2 id="architecture--tech-stack">Architecture &amp; Tech Stack</h2>

```mermaid
flowchart LR
  UI["Renderer UI\nReact 18 + CSS Tokens\nGSAP / Anime.js / Lenis"] -->|Typed API calls| Preload["Preload Bridge\ncontextBridge + Zod IPC"]
  Preload -->|Validated IPC| Main["Electron Main\nTray, Scheduler, Dialogs"]
  Main --> Core["Pure src/core/\nCalculators, Scale Engine,\n.splanner Codec, Services"]
  Main --> DB["Local SQLite\nbetter-sqlite3 + Migrations"]
```

- **Strict Layer Boundaries**: `src/core/` never imports `electron`, `react`, or `better-sqlite3` (`pnpm check:boundaries`).
- **UI Replaceability**: `src/renderer/ui/` and `src/renderer/theme/` communicate exclusively through CSS custom properties and `window.studyPlanner`.

| Layer | Technologies |
| :--- | :--- |
| **Runtime &amp; Bundling** | Electron 33, `electron-vite`, `electron-builder`, Node.js 20+ LTS, `pnpm` |
| **Renderer** | React 18, TypeScript (`strict`), Zustand, CSS Design Tokens, GSAP, Anime.js, Lenis, bundled `@fontsource-variable` (Inter, Fraunces, JetBrains Mono) |
| **Main &amp; Storage** | Node.js, `better-sqlite3` with SQL migrations (`migrations/`), AES-256-GCM `.splanner` codec, rotating local logger |
| **Security** | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `zod` IPC validation, strict offline CSP |
| **i18n &amp; QA** | `i18next` + `react-i18next` (7 locales × 5 namespaces), Vitest, ESLint, Prettier |

---

<h2 id="development">Development &amp; Packaging</h2>

Requires **Node.js 20+ LTS**, **pnpm**, and C++ build tools for compiling `better-sqlite3` (see [docs/20-DEV-ENVIRONMENT-SETUP.md](docs/20-DEV-ENVIRONMENT-SETUP.md)).

### Setup &amp; Local Dev

```bash
pnpm install             # Install dependencies and rebuild better-sqlite3 for Electron
pnpm dev                 # Launch Electron + Vite in dev mode
```

### Verification &amp; Tests

```bash
pnpm lint                # ESLint across repository
pnpm format:check        # Prettier formatting check
pnpm typecheck           # Strict TypeScript check (node & web configs)
pnpm check:boundaries    # Ensure src/core/ has zero Electron/React/OS imports
pnpm check:i18n          # Ensure 100% key and {{param}} parity across 7 locales
pnpm test                # Run Vitest unit & SQLite integration suite
pnpm build               # Build production main/preload/renderer bundles to out/
pnpm check:offline       # Audit out/ for zero runtime network URLs or auto-updaters
```

### Packaging Installers

```bash
pnpm pack:win            # Windows x64 NSIS (.exe) & portable (.zip)
pnpm pack:win:all        # Windows x64 + arm64 (.exe & .zip)
pnpm pack:mac            # macOS x64 / arm64 / universal (.dmg & .pkg) [macOS host]
pnpm pack:linux          # Linux x64 (.deb & .rpm) [Linux host]
pnpm pack:linux:arm64    # Linux arm64 (.deb & .rpm) [Linux arm64 host]
pnpm verify:arch         # Verify native binary & better_sqlite3.node architectures
```

### Repository Structure

- `src/core/` — Pure domain logic, scale engine, multi-curriculum calculators, scheduler, and `.splanner` codec
- `src/main/` — Electron main process, SQLite repositories, migrations, backups, tray, autostart, notifications, IPC
- `src/preload/` — Sandboxed `contextBridge` API (`window.studyPlanner`)
- `src/shared/` — Shared TypeScript DTOs, Zod schemas, i18n setup &amp; formatters, public holidays
- `src/renderer/` — React app shell, custom titlebar, design tokens, UI primitives, and feature views
- `src/locales/` — Bundled translations (`en`, `vi`, `zh-CN`, `zh-TW`, `fr`, `de`, `es`)
- `migrations/` — Versioned SQLite DDL migrations
- `tests/` — Vitest unit and integration tests
- `scripts/` — Architecture, i18n parity, offline audit, Windows PE resource hook, and arch verification scripts
- `docs/` — Architecture, specs, implementation guides, presets reference, screenshots, and user manual

---

## Documentation &amp; License

- [Documentation Index](docs/00-README-INDEX.md) — Architecture, data model, IPC contract, and execution docs
- [Program Presets Reference](docs/41-PROGRAM-PRESETS.md) — Curriculum rules, formulas, and verification status
- [User Manual](docs/25-USER-MANUAL.md) — Setup, modules, backups, and OS install guide
- [Agent Rules](AGENTS.md) — Mandatory coding, offline, IPC, and architecture rules
- [Changelog](CHANGELOG.md) · [License (MIT)](LICENSE)
