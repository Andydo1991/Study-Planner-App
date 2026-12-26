# Changelog

All notable changes to **Study Planner** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.1-rc.2] - 2026-12-26

### Added

- Offline **Library** file manager with subject folders, nested subfolders, drag-and-drop import, customizable root storage path, and inline PDF viewer (`pdfjs-dist`).
- Built-in offline Office editors inside Library with auto-save and unsaved-changes confirmation: Docs (`.docx` via Tiptap, `mammoth`, `docx`), Sheets (`.xlsx` via `exceljs` with formulas, sorting, frozen rows/columns), and 3-pane Slides studio (`.pptx` via `pptxgenjs` with thumbnails, shapes, tables, speaker notes, and presenter mode).
- **Focus Shield** app and website blocker synced with the Focus timer: independent Allowlist, Blocklist, or Off rules for apps and websites, minimizes blocked windows without closing them, runs offline on Windows without admin rights or browser extensions (Win32 + `.NET UIAutomationClient`), and includes best-effort adapters for macOS and Linux.
- Database migration `0004_study_library.sql`, unit test suites for Library, Office codecs, and Focus Shield rules.
- Full README refresh with 13 updated application screenshots and deduplicated documentation.

### Fixed

- Protected Windows 10 and 11 Alt+Tab (`XamlExplorerHostIslandWindow`, `TaskSwitcherWnd`, `MultitaskingViewFrame`), Explorer shell windows, and non-minimizable overlay windows from being deflected by Focus Shield; cleared `AlwaysOnTop` timers and terminated the watcher synchronously on quit.
- Normalized card heights and text truncation across Timetable, Today, Calendar, Tasks, Exams, Grades, Settings, Onboarding, and Search.
- Pinned reference Week A date inside `tests/integration/migrations.test.ts` so timetable migration tests are deterministic regardless of system date.

## [1.0.0-rc.2] - 2026-12-17

### Added

- Encrypted `.splanner` binary export/import (`SPLNR001`, `gzip` + `AES-256-GCM`, optional `scrypt` password) with backward-compatible `.json` import.
- Confirmation-guarded workspace reset to clear live records without deleting existing backups.
- Renamed Homework labels to **Tasks** with rich descriptions and detail modal.
- Multi-format packaging targets across Windows (`x64`/`arm64` `.exe` & `.zip`), macOS (`x64`/`arm64`/`universal` `.dmg` & `.pkg`), and Linux (`x64`/`arm64` `.deb` & `.rpm`).

### Fixed

- Fixed Windows executable icon embedding, dev `AppUserModelId` isolation, custom titlebar framing above modal backdrops, and macOS/Linux icon assets.

## [1.0.0-rc.1] - 2026-12-16

### Added

- Complete execution package (`docs/` 00–35, `AGENTS.md`, `README.md`).
- Pure, framework-agnostic core domain (`src/core/`) with Week A/B rotation, IB 1–7 & 45-point EE/TOK bonus calculator, task/exam/IB Core/CAS services, and pure `computeDueNotifications` scheduler.
- Local SQLite persistence (`better-sqlite3`, WAL mode, `foreign_keys = ON`, forward-only migrations in `migrations/`).
- Security-hardened Electron main process (`contextIsolation`, `sandbox`, strict CSP, single-instance lock, rotating local logger) and Zod-validated `contextBridge` preload API.
- Minimal, token-driven replaceable React UI for Today, Timetable, Homework, Exams, Grades, Focus (Pomodoro), IB Tracker (IA/EE/TOK + CAS), Quick Search (`Ctrl/Cmd+K`), Onboarding Wizard, Recovery Screen, and 9-group Settings.
- Shared main/renderer `i18next` localization in English (`en`), Vietnamese (`vi`), and Simplified Chinese (`zh-CN`) with live switching, `Intl` formatting, and automated key-parity verification.
- Offline background scheduler (30s ticker + sleep/wake catch-up grouping + quiet hours + `notification_log` deduplication), system tray with Linux no-tray fallback, launch-at-login with `--minimized`, and Windows `AppUserModelID`.
- Versioned JSON export/import, automatic rolling SQLite backups, and corrupted-DB quarantine & recovery.
- `electron-builder.yml`, `scripts/verify-arch.mjs`, `scripts/check-offline.mjs`, and GitHub Actions CI/release workflows targeting Windows (`x64`/`arm64`), macOS (`x64`/`arm64`/`universal`), and Linux (`x64` `.deb`).
