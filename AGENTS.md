# AGENTS.md — Implementation Rules for Coding Agents

This repository contains the complete specification, architecture, guides, and execution plan for **Study Planner**. Any AI coding agent or human developer working on implementation MUST follow these rules strictly.

## 1. Mandatory Reading Order

Before writing any code, read:

1. `docs/00-README-INDEX.md` — Navigation and glossary.
2. `docs/03-ARCHITECTURE.md` — Process model, layering, and dependency boundaries.
3. `docs/04-FOLDER-STRUCTURE.md` — Exact file placement and ownership.
4. `docs/22-CODING-STANDARDS.md` — TypeScript, naming, file-size, and commit rules.
5. `docs/30-EXECUTION-PLAN.md` and `docs/31-MILESTONE-PROMPTS.md` — Milestone scope and exact prompt for the current milestone.

## 2. Hard Architecture Rules

- **`src/core/` MUST NEVER import `electron`, `react`, `react-dom`, or any Node UI/OS module.** Core logic must remain pure, framework-agnostic, and unit-testable in Node via Vitest.
- **No network calls anywhere (except ADR-016 updater).** Do not use `fetch`, `axios`, `http`/`https`, `WebSocket`, remote fonts, CDNs, or `electron-updater` (`autoUpdater`). Enforce strict Content Security Policy (`default-src 'self'`, `connect-src 'none'` in Renderer). The sole permitted Main-process exception is the toggleable GitHub Releases update checker/downloader documented in ADR-016 (`src/main/updater/`), with zero telemetry and strict HTTPS host allowlisting.
- **Typed IPC boundary only.** The renderer accesses main-process capabilities exclusively through `window.studyPlanner` exposed via `contextBridge` (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`). Every IPC payload MUST be validated with `zod`.
- **All user-visible strings via i18n.** Never hardcode English (or any language) strings in UI components, main-process dialogs, tray menus, native notifications, validation errors, or seed data. Use `i18next` keys shared across `src/locales/`.
- **UI replaceability.** Keep `src/renderer/ui/` and `src/renderer/theme/` decoupled from business logic. Use CSS custom properties (tokens) only—no inline hardcoded colors or layout coupling into `src/core/`.

## 3. Execution Discipline

- **Work one milestone at a time** using the exact prompt in `docs/31-MILESTONE-PROMPTS.md`. Do not jump ahead to future milestones or implement out-of-scope features.
- **Update `docs/35-PROGRESS-TRACKER.md`** after completing each task (`T-Mx-xx`).
- **Update docs if decisions change.** Record architectural changes in `docs/33-RISKS-AND-DECISIONS.md` (as a new ADR) and resolve items in `docs/34-OPEN-QUESTIONS.md`.
- **Verify before reporting.** Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and any milestone-specific verification scripts before marking a milestone complete. Never claim a check passed without running it.
