# Changelog

All notable changes to **Study Planner** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
