# 33 — Risks & Architectural Decision Records (ADRs)

- **Purpose**: Document key architectural decisions (ADR format) and maintain the project risk register with probabilities, impacts, and mitigations.
- **Audience**: Architects, developers, and project leads.
- **Prerequisites**: [02-REQUIREMENTS.md](02-REQUIREMENTS.md), [03-ARCHITECTURE.md](03-ARCHITECTURE.md), [12-BUILD-PACKAGING-CI.md](12-BUILD-PACKAGING-CI.md)
- **Related Docs**: [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md) · [34-OPEN-QUESTIONS.md](34-OPEN-QUESTIONS.md)

---

## 1. Architectural Decision Records (ADRs)

### ADR-001: Electron + electron-vite + TypeScript (vs. Tauri)

- **Context**: Need cross-platform desktop support (Win x64/arm64, macOS x64/arm64/universal, Linux `.deb`) with mature system tray, `powerMonitor`, local SQLite, and React UI.
- **Decision**: Use **Electron** (latest stable supporting Windows 10) with `electron-vite` and TypeScript strict.
- **Alternatives**: Tauri (Rust backend + WebView2/WebKitGTK).
- **Consequences**: Larger installer size (~80–110 MB) and native module ABI rebuilds (`better-sqlite3`), offset by single-language TypeScript stack, deterministic Chromium rendering across OSes, and mature `powerMonitor` / `Notification` / `Tray` APIs.

### ADR-002: `better-sqlite3` with Forward-Only SQL Migrations

- **Context**: Need fast, synchronous, ACID-compliant local storage with zero external DB server.
- **Decision**: Use `better-sqlite3` in WAL mode with numbered `.sql` migrations in `migrations/`.
- **Alternatives**: `sql.js` (WASM, slower persistence), JSON files (no relational queries/transactions), Prisma (heavy runtime).
- **Consequences**: Requires `electron-rebuild` per target architecture (`12-BUILD-PACKAGING-CI.md`), but provides sub-millisecond queries and native `db.backup()`.

### ADR-003: `i18next` with Bundled Static JSON Namespaces

- **Context**: Need `en`, `vi`, `zh-CN` shared across Main (tray/notifications/dialogs) and Renderer with live switching and future `zh-TW` support.
- **Decision**: Use `i18next` + `react-i18next` with 5 JSON namespaces bundled statically in `src/locales/`.
- **Alternatives**: `react-intl` / FormatJS (renderer-centric, harder to share with Main).
- **Consequences**: Single translation source of truth; CI parity script guarantees zero missing keys.

### ADR-004: Linux No-Tray Safe Fallback

- **Context**: Stock GNOME (Ubuntu/Debian) does not include a System Tray / AppIndicator host by default.
- **Decision**: Detect tray availability on Linux; if no tray host exists (or user disables tray), closing the window exits the app cleanly with a one-time notice instead of hiding an unreachable background process.
- **Alternatives**: Always hide to tray (strands users without AppIndicator extension).
- **Consequences**: Prevents zombie background windows on stock GNOME while preserving full tray support on KDE/XFCE/GNOME-with-AppIndicator.

### ADR-005: Unsigned Distribution for Initial Release

- **Context**: Code signing certificates (EV/OV Windows, Apple Developer ID + Notarization) add cost and setup overhead not required for initial release.
- **Decision**: Ship unsigned installers with documented SmartScreen/Gatekeeper bypass steps (`25-USER-MANUAL.md`) and CI signing placeholders (`12-BUILD-PACKAGING-CI.md`).
- **Consequences**: Users see OS security prompts on first launch; Windows toast notification action buttons may be restricted on unpackaged/unsigned builds.

### ADR-006: Simplified Chinese (`zh-CN`) First, `zh-TW` Deferred

- **Context**: Initial target languages are `en`, `vi`, `zh-CN`, with `zh-TW` planned later without code changes.
- **Decision**: Ship `en`, `vi`, `zh-CN` in M4; design locale registry and `locales/` structure so `zh-TW` can be added as pure data/manifest later.
- **Consequences**: Keeps initial translation scope focused while guaranteeing zero-refactor extensibility.

### ADR-007: Windows ARM64 CI Strategy (`OQ-01`)

- **Context**: `windows-latest` runners are x64; VS ARM64 C++ build tools availability on local/CI machines varies.
- **Decision**: Configure `electron-builder.yml` and CI with `npm_config_arch=arm64` + `verify-arch.mjs` and fallback/runner support for `windows-11-arm` if needed; mark unrun cross-arch builds `NOT VERIFIED` locally.
- **Consequences**: Non-blocking for M0–M6; CI matrix handles arm64 verification.

### ADR-008: Electron Version Selection (`OQ-02`)

- **Context**: Need latest stable Electron supporting Windows 10 and prebuilt `better-sqlite3` binaries.
- **Decision**: Pin Electron `33.x` (latest stable Win 10-compatible release with `better-sqlite3` prebuilds) in M0.
- **Consequences**: Avoids source C++ compilation on Windows workstations lacking VS Build Tools.

### ADR-009: Partial IB Predicted Total Display (`OQ-03`)

- **Context**: Students may enter fewer than 6 subjects initially.
- **Decision**: Compute `(sum + bonus) / 45` with an explicit `N/6 subjects entered` indicator.
- **Consequences**: Immediately useful before all 6 subjects are entered without misleading the student.

### ADR-010: Optional CAS Strand Target Guide (`OQ-04`)

- **Context**: IB CAS focuses on learning outcomes rather than a fixed hour quota, though students often use 50h/strand as a personal guide.
- **Decision**: Keep CAS hour logging primary and expose a configurable visual target guide (default `50` hours per strand) in Settings.
- **Consequences**: Flexible across school policies without hardcoding mandatory hours.

### ADR-011: Windows Unsigned Toast Action Fallback (`OQ-05`)

- **Context**: Unsigned Win32 Electron apps have limited support for inline toast action buttons.
- **Decision**: Ensure notification click always focuses the app and navigates to the item with 1-click Done/Snooze; treat inline OS action buttons as best-effort on macOS/Linux.
- **Consequences**: Consistent core UX across all OSes even before code signing.

### ADR-012: Minimal Replaceable UI Before Google Stitch (`OQ-06`)

- **Context**: Final visual design arrives later from Google Stitch.
- **Decision**: Build M0–M8 with token-driven CSS variables and stateless UI primitives (`11-UI-LAYER-AND-THEMING.md`).
- **Consequences**: Full app functionality verified early; Stitch integration becomes a clean presentation swap.

### ADR-013: Vitest Executed via Electron Node ABI (`ELECTRON_RUN_AS_NODE=1`)

- **Context**: `electron-builder install-app-deps` installs `better-sqlite3` prebuilt for Electron's ABI (NODE_MODULE_VERSION 130), differing from system Node 20 (115).
- **Decision**: Run Vitest via `scripts/run-vitest.mjs` spawning Electron with `ELECTRON_RUN_AS_NODE=1`.
- **Consequences**: Integration tests exercise the exact `better-sqlite3` binary shipped in the app without rebuilding between dev and test runs.

### ADR-014: User-Defined Subjects with Optional IB Preset (`CR-001`)

- **Context**: Hardcoding a fixed set of school subjects in seed data, color tokens, or grade counts mismatched actual student timetables and alienated non-IB or 7-subject learners.
- **Decision**: Replace fixed subject assumptions with user-configurable subjects (`0002_user_subjects.sql`), hex colors with contrast-safe badges, a 4-step Subject Setup Wizard (IB Diploma 6-group quick-pick preset / Blank list / Skip), Settings -> Subjects management (archive vs confirmed permanent deletion), flexible grading scales (`ib_1_7`, `percentage`, `custom_max`), and `is_sample`-tagged generic sample data derived from the user's subjects.
- **Consequences**: Requires a forward-only schema migration (`0002_user_subjects.sql`) and v2 JSON export schema with automatic v1 backward-compatible import; keeps existing user databases intact.

### ADR-015: Programs as Data, Multi-Program Support, and Raw Score Storage (`CR-002`)

- **Context**: Hardcoding IB 1–7 / `/45` and IB Tracker excluded students in Vietnam (THPT 10-point 1/2/3 weighted system), China (100-point / Gaokao 750), UK (GCSE 9–1, A-Level A*–E / UCAS Tariff), Cambridge IGCSE/IAL, Edexcel, US (4.0 GPA weighted/unweighted), or dual-curriculum students studying two systems simultaneously.
- **Decision**: Model curricula as Zod-validated JSON presets (`ProgramPreset` in `src/core/programs/presets/*.json`) supporting `"extends"` inheritance and bundled 100% offline. Store raw assessment scores (`score`, `max_score`, `category`, `term_id`, `credit_weight`) and compute derived letters, bands, term averages, year roll-ups, GPAs, and point totals at display time via pure parameterized calculators in `src/core/programs/`. Allow one primary program plus optional additional programs with strict per-program aggregation (never mixed), a forward-only migration `0003_multi_curriculum.sql` that attaches existing IB installs to `ib-dp`, and v3 JSON exports that backward-import v1/v2 IB-only exports automatically. Never execute arbitrary user code or `eval`; every preset shows `verified`, `lastReviewed`, and *"Estimate. Check your school or exam board for official rules."*
- **Consequences**: Adding a curriculum requires only a JSON preset and i18n keys; existing IB functionality, data, and tests retain 100% backward compatibility.

### ADR-016: Opt-in Cross-Platform Update Checker & In-App Installer Downloader (GitHub Releases)

- **Context**: Users across Windows, macOS (unsigned, no Apple Developer ID), and Linux need timely notifications and a simple in-app way to download and launch new releases without adopting `electron-updater` (which requires macOS code signing/notarization and separate AppImage/ZIP targets).
- **Decision**: Implement a toggleable, Main-process-only GitHub Releases checker and installer downloader (Option B) targeting `Andydo1991/Study-Planner-App`. Study data remains 100% offline with zero telemetry; the Renderer keeps its strict `connect-src 'none'` CSP. Only Main process may contact the allowlisted HTTPS hosts (`api.github.com`, `github.com`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com`, `github-releases.githubusercontent.com`). Auto-checking defaults to enabled and can be turned off in Settings; pre-release (Beta/RC) builds are opt-in. Releases include `SHA256SUMS.txt` verified before launching installers. CI conditionally enables Windows Authenticode signing when `CSC_LINK` and `CSC_KEY_PASSWORD` secrets are configured (skipping `resedit` patching so signatures stay valid) while keeping unsigned builds working when absent.
- **Consequences**: Works uniformly on Windows, macOS (unsigned), and Linux without an Apple Developer ID. `scripts/check-offline.mjs` enforces strict zero-external-URL checks on `out/renderer/` and `out/preload/`, allows only the explicit GitHub release hosts inside `out/main/`, and continues banning `autoUpdater`.

---

## 2. Risk Register

| ID       | Risk                                                                                 | Prob. | Impact | Mitigation                                                                                                 |
| :------- | :----------------------------------------------------------------------------------- | :---: | :----: | :--------------------------------------------------------------------------------------------------------- |
| **R-01** | Windows `arm64` `better-sqlite3` builds as `x64` on `x64` CI runner                  | High  |  High  | Force `npm_config_arch=arm64`, install VS ARM64 C++ tools, run `scripts/verify-arch.mjs` post-build.       |
| **R-02** | macOS `@electron/universal` fails merging `better_sqlite3.node`                      |  Med  |  High  | Unpack `better-sqlite3`, fallback to separate `x64`/`arm64` builds merged via `lipo` + `makeUniversalApp`. |
| **R-03** | Windows unsigned `Notification` action buttons (`Mark Done`, `Snooze`) ignored by OS | High  |  Low   | Document limitation; clicking notification always opens app to item with 1-click Done/Snooze.              |
| **R-04** | Linux stock GNOME hides tray icon, leaving app unreachable                           |  Med  |  High  | Detect missing tray host / `hasTray` flag and quit cleanly on window close (`ADR-004`).                    |
| **R-05** | DST fall-back causes duplicate class or daily-summary notification                   |  Low  |  Med   | Store UTC timestamps; use local-date `dedupe_key` in `notification_log` (`08-SCHEDULER-NOTIFICATIONS.md`). |
| **R-06** | Vietnamese text (30–40% longer) clips in minimal UI buttons/tabs                     |  Med  |  Low   | CSS flex-wrap + `min-width: 0` + visual QA pass in M4/M8.                                                  |
