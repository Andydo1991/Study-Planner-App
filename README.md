<div align="center">
  <img src="build/icons/icon.png" width="88" height="88" alt="Study Planner logo" />
  <h1>Study Planner</h1>
  <p>Offline desktop study planner for K-12+ students.</p>

  <p>
    <img src="https://img.shields.io/badge/version-1.4.0-4f46e5?style=flat-square" alt="Version 1.4.0" />
    <img src="https://img.shields.io/badge/offline-100%25%20local-059669?style=flat-square" alt="100% offline" />
    <img src="https://img.shields.io/badge/curricula-27%20presets-0284c7?style=flat-square" alt="27 curriculum presets" />
    <img src="https://img.shields.io/badge/languages-7%20bundled-d97706?style=flat-square" alt="7 bundled languages" />
    <img src="https://img.shields.io/badge/platforms-Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-1e1b16?style=flat-square" alt="Windows, macOS, and Linux" />
    <img src="https://img.shields.io/badge/license-MIT-6b7280?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="#light-and-dark-themes">Themes</a> ·
    <a href="#daily-planning-and-grades">Planning</a> ·
    <a href="#library-and-built-in-document-editors">Library</a> ·
    <a href="#focus-timer-and-distraction-blocker">Focus Shield</a> ·
    <a href="#curricula-and-languages">Curricula</a> ·
    <a href="#desktop-integration">Desktop</a> ·
    <a href="#updates">Updates</a> ·
    <a href="#local-storage-and-encrypted-backups">Backups</a> ·
    <a href="#downloads">Downloads</a> ·
    <a href="#building-from-source">Build</a>
  </p>
</div>

Study Planner keeps all study data 100% locally for a single user, with no accounts, no cloud sync, and no telemetry. All fonts, translations, and assets ship inside the installer, and the renderer enforces a strict `default-src 'self'; connect-src 'none'` Content Security Policy. The sole optional network feature is the toggleable GitHub Releases update checker and downloader running in the main process ([ADR-016](docs/33-RISKS-AND-DECISIONS.md)).

## Light and dark themes

Both themes use a matching custom window titlebar on Windows, macOS, and Linux, and the app can also follow your OS appearance setting.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/today-light.png" alt="Today dashboard in light theme" />
      <br /><sub>Light theme</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/today-dark.png" alt="Today dashboard in dark theme" />
      <br /><sub>Dark theme</sub>
    </td>
  </tr>
</table>

## Daily planning and grades

The Today dashboard puts current classes, overdue and due-today tasks, and upcoming exams on one screen. Timetable lets you configure your bell schedule (periods, homeroom, breaks, lunch), mark days off, and toggle Week A/B rotation. Calendar syncs those days off alongside tasks, exams, tracker milestones, and bundled public holidays for Vietnam, China, and international dates.

Tasks supports subtasks, priority and subject filters, overdue tracking, and full descriptions shown in-place and in the detail modal. Exams tracks countdowns and revision checklists with completion percentages. Grades stores raw scores, categories, and terms separately from derived values, so averages, GPA, UCAS tariff points, and IB totals out of 45 update cleanly when you change entries or switch programs.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/timetable.png" alt="Timetable with custom bell schedule and Week A/B" />
      <br /><sub>Timetable</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/calendar.png" alt="Calendar showing deadlines, exams, and public holidays" />
      <br /><sub>Calendar</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/tasks.png" alt="Tasks view showing descriptions and subtasks" />
      <br /><sub>Tasks</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/grades.png" alt="Grades view showing subject averages and IB predicted total" />
      <br /><sub>Grades</sub>
    </td>
  </tr>
</table>

## Library and built-in document editors

Library organizes study files on disk into folders per subject. You can create nested subfolders, drag and drop files from your file manager, rename or move items, and change the root storage folder in Settings.

PDF files open inline, and Office files open in built-in offline editors with auto-save and an unsaved-changes confirmation prompt before closing:

- `.docx` documents open in a rich-text editor with headings, formatting, custom color picker, preserved image dimensions, tables, checklists, an outline sidebar, and word count.
- `.xlsx` spreadsheets support multiple sheets, theme/indexed color resolution, formatting, merged cells, custom row heights, cached results, sorting, frozen rows and columns, and an expanded formula engine (`AVERAGE`, `SUM`, `MIN`, `MAX`, and more).
- `.pptx` presentations open in a three-pane slide studio with thumbnails, text boxes, shapes, gradient fills, padding/line-height/flip transforms, tables with per-cell backgrounds, images, speaker notes, and presenter mode.

Legacy `.doc`, `.xls` (read-only preview), and `.ppt` files can also be opened directly in your system default app from the toolbar.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/library.png" alt="Library showing subject folders, subfolders, and Office files" />
      <br /><sub>Library</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/office-docs.png" alt="Built-in Docs editor editing a .docx file" />
      <br /><sub>Docs (.docx)</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/office-sheets.png" alt="Built-in Sheets editor with live formulas" />
      <br /><sub>Sheets (.xlsx)</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/office-slides.png" alt="Built-in Slides three-pane editor" />
      <br /><sub>Slides (.pptx)</sub>
    </td>
  </tr>
</table>

## Focus timer and distraction blocker

The Focus screen runs a Pomodoro timer (Focus, Short Break, Long Break) with rolling odometer digits, links sessions to tasks and subjects, logs history to SQLite, and sends an offline notification when a session ends.

Focus Shield connects to the work timer. When you click Start, it monitors the foreground window and deflects disallowed apps or websites by minimizing them and bringing Study Planner back to the front. Blocked apps stay running in the background and are never closed. Rules are configured independently as Allowlist, Blocklist, or Off for desktop apps (chosen from currently running processes or added manually) and for websites (matched by domain, subdomain, or URL path prefix). Blocking stays active while paused by default (configurable in Settings) and unlocks when you click Stop, complete the session, start a break, or exit the app.

On Windows, Focus Shield works offline without administrator rights or a browser extension, using Win32 window checks and `.NET UIAutomationClient` to read active browser URLs (Chrome, Edge, Brave, Firefox, Opera, Vivaldi, and Arc), while exempting Study Planner, Task Manager, Explorer shell windows (including Windows 10 and 11 Alt+Tab), and Vietnamese/CJK IMEs. On macOS, Focus Shield supports app detection, active browser URL blocking, and window deflection via AppleScript / System Events (requires macOS Automation permission). Linux (`xdotool`) support is best-effort and has not been verified on Linux.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/focus-dark.png" alt="Focus Pomodoro timer in dark theme" />
      <br /><sub>Focus timer</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/focus-shield.png" alt="Focus Shield modal configuring allowed apps and blocked websites" />
      <br /><sub>Focus Shield rules</sub>
    </td>
  </tr>
</table>

## Curricula and languages

Each education program is stored as a validated JSON preset. Study Planner ships 27 built-in presets spanning primary school through pre-university, plus an editable Custom Program. A 4-step setup wizard walks through language, program, grade level, visible modules, timetable mode, and custom subjects. Formulas, grade bands, and points tables are planning estimates; check your school or exam board for official rules. Preset details live in [docs/41-PROGRAM-PRESETS.md](docs/41-PROGRAM-PRESETS.md).

| Region or system | Primary (Grades 1-5/6) | Middle (Grades 6-9) | High school / Upper (Grades 10-12+) |
| :--- | :--- | :--- | :--- |
| Vietnam | Tiểu học (Grades 1-5, TT27) | THCS (Grades 6-9, TT22) | THPT (Grades 10-12, 1/2/3 weights, 3-subject combo) |
| China | Primary (Grades 1-6) | Junior High (Zhongkao) | Senior High (Gaokao 750 estimator) |
| International | IB PYP (Grades 1-5) | IB MYP (Grades 6-10) | IB DP (1-7, EE/TOK /45), Cambridge IGCSE & IAL, Edexcel IGCSE & IAL |
| United Kingdom | KS1-KS2 (Years 1-6) | KS3 (Years 7-9) | GCSE (9-1), A-Level (A*-E and UCAS tariff), AQA / OCR |
| United States | Elementary (Grades 1-5) | Middle School (Grades 6-8) | High School (A-F, unweighted/weighted 4.0 GPA, AP, SAT/ACT) |
| Europe and APAC | - | - | French Baccalaureate (/20), German Abitur (0-15 / 1.0-6.0), Singapore-Cambridge A-Level, HKDSE (5**-1), Australia Senior, Canada High School |
| Custom | All grades | Custom scales and terms | Editable percentage, 4.0 GPA, 10-pt, 20-pt, 5-pt, A-F, and custom bands |

Seven languages are bundled with instant runtime switching: English (`en`), Vietnamese (`vi`), Simplified Chinese (`zh-CN`), Traditional Chinese (`zh-TW`), French (`fr`), German (`de`), and Spanish (`es`). Dates, numbers, and weekdays follow `Intl` formatting.

## Desktop integration

Study Planner includes a localized system tray with Retina template menu bar icons on macOS (and a safe exit fallback when no tray host exists on Linux), optional close-to-tray, launch at login with start-minimized, single-instance locking, and persisted offline reminders with quiet hours, snooze, and grouped catch-up summaries after sleep/wake.

Interface motion is powered by `motion` (`motion/react`) with spring physics and shared-element `layoutId` transitions: rolling odometer digits, animated SVG checkboxes with sweeping strikethroughs, tactile toggle switches, gliding navigation/calendar/command-palette highlights, and directional view slides. Animation intensity can be switched between **Full**, **Reduced**, and **Off** in Settings (following the OS reduced-motion preference by default).

Built-in keyboard shortcuts: `Ctrl/Cmd+K` for quick search, `Ctrl/Cmd+N` for adding a task, `Ctrl/Cmd+1..9` for switching modules, and `Ctrl/Cmd+,` for Settings.

## Updates

Study Planner includes a toggleable, main-process-only update checker and installer downloader backed by [GitHub Releases](https://github.com/Andydo1991/Study-Planner-App/releases) ([ADR-016](docs/33-RISKS-AND-DECISIONS.md)):

- **Controls**: Toggle background update checks on or off (defaults to on: 15s after launch and every 6 hours) and opt into pre-release (Beta / RC) builds from **Settings → About**. Stable releases are tracked by default.
- **Notifications**: When a newer SemVer release is found, you receive a native OS notification and a dismissible in-app banner with release notes.
- **Verified in-app download**: Downloads the matching installer for your OS and architecture (`win-x64`/`arm64` `.exe`, `mac-x64`/`arm64`/`universal` `.dmg`/`.pkg`, `linux-x64`/`arm64` `.deb`/`.rpm`) with a live progress bar, cancel support, and automatic `SHA256SUMS.txt` verification before launch.
- **Clean launch**: Opens the downloaded installer and exits cleanly so locked files and SQLite WAL handles are released safely (no Apple Developer ID required on macOS).

## Local storage and encrypted backups

Live data stays in a local SQLite database (`study-planner.db`). Exports use a custom binary container (`.splanner`, header `SPLNR001`) compressed with `gzip` and encrypted with `AES-256-GCM` plus authenticated header data (`AAD`). Leave the password blank to export with the built-in app key for one-click re-import, or enter a password to derive a 256-bit key with `scrypt` (`N=16384, r=8, p=1`). Older `.json` exports still import cleanly.

The app keeps rolling daily SQLite backups, quarantines corrupted databases with a recovery screen instead of crashing silently, and offers a confirmation-guarded reset action to clear workspace records back to empty while leaving existing backups intact.

<p align="center">
  <img src="docs/screenshots/settings-data.png" width="88%" alt="Settings Data and Backup tab with .splanner export/import, SQLite backups, and workspace reset" />
  <br /><sub>Settings: Data and Backup</sub>
</p>

## Downloads

Prebuilt installers are published on [GitHub Releases](https://github.com/Andydo1991/Study-Planner-App/releases):

| OS | Architecture | Packages |
| :--- | :--- | :--- |
| Windows 10 / 11 | `x64`, `arm64` | NSIS installer/uninstaller (`.exe`) and portable (`.zip`) |
| macOS | `x64` (Intel), `arm64` (Apple Silicon), `universal` | `.dmg` disk image and `.pkg` installer |
| Linux | `x64`, `arm64` | `.deb` (Debian / Ubuntu) and `.rpm` (Fedora / RHEL) |

Each release also includes a `SHA256SUMS.txt` checksum file verified automatically by the built-in updater. Windows CI supports conditional Authenticode code signing when `CSC_LINK` and `CSC_KEY_PASSWORD` secrets are configured (building cleanly unsigned otherwise). macOS builds remain unsigned; first-launch steps for Windows SmartScreen and macOS Gatekeeper are in [docs/25-USER-MANUAL.md](docs/25-USER-MANUAL.md).

## Architecture

```mermaid
flowchart LR
  UI["Renderer UI\nReact 18 + CSS Tokens\nMotion / Tiptap / pdfjs"] -->|Typed API| Preload["Preload Bridge\ncontextBridge + Zod IPC"]
  Preload -->|Validated IPC| Main["Electron Main\nScheduler, Tray, Focus Guard,\nUpdater (ADR-016), Library Storage"]
  Main --> Core["Pure src/core/\nCalculators, Office Codecs,\nRelease Selector, .splanner Codec"]
  Main --> DB["Local SQLite\nbetter-sqlite3 + Migrations"]
```

UI components stay in `src/renderer/ui/` and `src/renderer/theme/` using CSS custom properties so the visual layer can be swapped without modifying core or main-process code.

| Layer | Libraries and tools |
| :--- | :--- |
| Runtime and packaging | Electron 33, `electron-vite`, `electron-builder`, Node.js 20+ LTS, `pnpm` |
| Renderer | React 18, TypeScript (strict), Zustand, CSS tokens, Motion (`motion/react`), GSAP, Anime.js, Lenis, bundled `@fontsource-variable` (Inter, Fraunces, JetBrains Mono) |
| Documents and Library | `pdfjs-dist`, Tiptap, `mammoth`, `docx`, `exceljs`, `pptxgenjs`, `jszip` |
| Main process and data | Node.js, `better-sqlite3`, versioned SQL migrations, `AES-256-GCM` `.splanner` codec, rotating local logger, Windows/macOS Focus Guard, allowlisted GitHub Releases updater (ADR-016) |
| Security | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `zod` IPC validation, strict Renderer `connect-src 'none'` CSP, `SHA256SUMS.txt` update verification |
| Localization and checks | `i18next`, `react-i18next` (7 locales x 5 namespaces), Vitest, ESLint, Prettier |

## Building from source

Install Node.js 20+ LTS, `pnpm`, and the native C++ build toolchain required by `better-sqlite3` (see [docs/20-DEV-ENVIRONMENT-SETUP.md](docs/20-DEV-ENVIRONMENT-SETUP.md)).

```bash
pnpm install             # Install dependencies and rebuild better-sqlite3 for Electron
pnpm dev                 # Start Electron + Vite in development mode
```

Verification and test commands:

```bash
pnpm lint                # ESLint across the repository
pnpm format:check        # Prettier check
pnpm typecheck           # Strict TypeScript check (node and web configs)
pnpm check:boundaries    # Verify src/core/ stays isolated from Electron/React/OS modules
pnpm check:i18n          # Verify key and parameter parity across all 7 locales
pnpm test                # Run Vitest unit and SQLite integration tests
pnpm build               # Build production bundles into out/
pnpm check:offline       # Enforce zero disallowed external URLs or autoUpdater in out/ (ADR-016)
```

Packaging commands:

```bash
pnpm pack:win            # Windows x64 NSIS (.exe) and portable (.zip)
pnpm pack:win:all        # Windows x64 and arm64 (.exe and .zip)
pnpm pack:mac            # macOS x64, arm64, and universal (.dmg and .pkg) [macOS host]
pnpm pack:linux          # Linux x64 (.deb and .rpm) [Linux host]
pnpm pack:linux:arm64    # Linux arm64 (.deb and .rpm) [Linux arm64 host]
pnpm verify:arch         # Verify native binary and better_sqlite3.node architectures
```

Directory layout: `src/core/` (pure domain logic), `src/main/` (Electron process and SQLite), `src/preload/` (`contextBridge` API), `src/shared/` (DTOs, schemas, i18n helpers, holidays), `src/renderer/` (React views and tokens), `src/locales/` (7 JSON locales), `migrations/` (SQL DDL), `tests/` (Vitest suites), `scripts/` (audit and packaging scripts), and `docs/` (specs, presets, screenshots, manual).

## Documentation

- [Documentation Index](docs/00-README-INDEX.md)
- [Program Presets Reference](docs/41-PROGRAM-PRESETS.md)
- [User Manual](docs/25-USER-MANUAL.md)
- [Implementation Rules (AGENTS.md)](AGENTS.md)
- [Changelog](CHANGELOG.md)

## Contributing

Study Planner is developed and maintained solely by Andy and does not accept pull requests. If you want to make changes or customize the project, please fork the repository.

## License

Study Planner is released under the [MIT License](LICENSE) — Copyright (c) 2026 Andy.

Anyone is free to copy, modify, and distribute their own version of this software, provided that the copyright notice and the MIT License text are kept intact.
