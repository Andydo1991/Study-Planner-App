# 03 — System Architecture

- **Purpose**: Define the Electron process model, layered architecture, dependency boundaries, error handling, local logging, and the UI replacement strategy.
- **Audience**: Software architects and developers.
- **Prerequisites**: [01-PRODUCT-SPEC.md](01-PRODUCT-SPEC.md), [02-REQUIREMENTS.md](02-REQUIREMENTS.md)
- **Related Docs**: [04-FOLDER-STRUCTURE.md](04-FOLDER-STRUCTURE.md) · [06-IPC-API-CONTRACT.md](06-IPC-API-CONTRACT.md) · [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md) · [14-SECURITY-PRIVACY.md](14-SECURITY-PRIVACY.md)

---

## 1. Layered & Process Architecture

Study Planner uses Electron's multi-process model combined with a strict clean-architecture layering inside the codebase:

```mermaid
flowchart TB
  subgraph Renderer["Renderer Process (Sandboxed, contextIsolation=true, nodeIntegration=false)"]
    UI["React Features & Stitch/Minimal UI (src/renderer/features, ui, theme)"]
    Store["Zustand Store & Hooks (src/renderer/store, hooks)"]
    UI --> Store
  end

  subgraph Preload["Preload Script (src/preload)"]
    Bridge["contextBridge -> window.studyPlanner"]
  end

  subgraph Main["Main Process (Node.js)"]
    IPC["IPC Handlers + zod Validation (src/main/ipc)"]
    OS["Tray / Autostart / Notifications / Scheduler (src/main/*)"]
    Core["Pure Core Domain & Services (src/core/*)"]
    DB["SQLite Adapter + Migrations (src/main/db + better-sqlite3)"]
    IPC --> Core
    OS --> Core
    Core --> DB
  end

  Store -->|"Typed Async Calls"| Bridge
  Bridge -->|"ipcRenderer.invoke / on"| IPC
```

### Layer Responsibilities

1. **Renderer (`src/renderer/`)**: Presentation only. Renders screens, manages ephemeral UI state (modals, form inputs, Pomodoro tick display), formats dates/numbers via `Intl`, and calls `window.studyPlanner.*`.
2. **Preload (`src/preload/`)**: Exposes a narrow, typed `StudyPlannerAPI` object via `contextBridge.exposeInMainWorld('studyPlanner', ...)`. Never exposes raw `ipcRenderer` or Node globals.
3. **Main IPC & OS Adapters (`src/main/`)**: Validates every incoming IPC payload with `zod`, delegates business logic to `src/core/`, manages SQLite lifecycle, tray, autostart, native notifications, and the ticking scheduler.
4. **Core (`src/core/`)**: Framework-agnostic TypeScript modules containing domain entities, Week A/B rotation math, IB 45-point grade calculation, pure reminder computation, and application services using repository interfaces.

---

## 2. Dependency Rules (Enforced)

| Source Layer    | Allowed Imports                                                             | Forbidden Imports                                                                                                                             |
| :-------------- | :-------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/`     | `src/shared/` (types/constants/schemas), pure utility libs (`zod`)          | `electron`, `react`, `react-dom`, `better-sqlite3` directly (use repository interfaces), `src/main/*`, `src/renderer/*`, `http`/`https`/`net` |
| `src/shared/`   | `zod`, `i18next` types                                                      | `electron`, `react`, `better-sqlite3`, `fs`, `path`                                                                                           |
| `src/preload/`  | `electron` (`contextBridge`, `ipcRenderer`), `src/shared/`                  | `src/core/*`, `better-sqlite3`, `fs`, `react`                                                                                                 |
| `src/main/`     | `electron`, `better-sqlite3`, `src/core/*`, `src/shared/*`, `src/locales/*` | `react`, `react-dom`, `src/renderer/*`                                                                                                        |
| `src/renderer/` | `react`, `zustand`, `i18next`, `src/shared/*`, `src/locales/*`              | `electron`, `better-sqlite3`, `fs`, `path`, `src/main/*`, `src/core/*`                                                                        |

These boundaries are enforced by ESLint `no-restricted-imports` rules and a CI boundary-check script.

---

## 3. Startup Sequence

```mermaid
sequenceDiagram
  autonumber
  participant OS as Operating System
  participant Main as Main Process (src/main/app)
  participant DB as SQLite (src/main/db)
  participant Sched as Scheduler (src/main/scheduler)
  participant Tray as Tray & Autostart
  participant Win as BrowserWindow (Renderer)

  OS->>Main: Launch executable (--minimized optional)
  Main->>Main: app.requestSingleInstanceLock()
  alt Second instance
    Main->>OS: Exit immediately (first instance focuses window)
  end
  Main->>DB: Open study-planner.db + PRAGMA quick_check
  alt DB corrupted
    Main->>DB: Quarantine corrupt file & flag recovery mode
  else DB healthy
    Main->>DB: Run pending forward-only SQL migrations
    Main->>DB: Run automatic rolling backup if due
  end
  Main->>Main: Initialize i18next (saved locale or OS locale)
  Main->>Tray: Create system tray (with Linux no-tray detection)
  Main->>Sched: Start 30s ticker + powerMonitor resume listener + catch-up pass
  alt Not --minimized
    Main->>Win: Create BrowserWindow (CSP, preload, sandbox)
    Win->>Main: Invoke initial hydration IPC (settings, today summary)
  end
```

---

## 4. Offline Notification & Scheduler Flow

```mermaid
sequenceDiagram
  autonumber
  participant Tick as 30s Interval / powerMonitor.resume
  participant MainSched as Main Scheduler
  participant CoreSched as Core Pure Compute (src/core/scheduler)
  participant DB as SQLite (reminders & notification_log)
  participant Notify as OS Notification Wrapper

  Tick->>MainSched: Trigger evaluation(nowUtc)
  MainSched->>DB: Load pending reminders, settings, recent notification_log
  MainSched->>CoreSched: computeDueNotifications(input)
  CoreSched-->>MainSched: { deliveries[], catchUpSummary?, logEntries[] }
  loop Each delivery / grouped catch-up
    MainSched->>Notify: Show OS Notification (translated via i18next)
    MainSched->>DB: Insert notification_log (unique dedupe_key) & update reminder status
  end
  Note over Notify,MainSched: If user clicks notification -> focus/create BrowserWindow & emit navigate event
```

---

## 5. Error Handling Strategy

1. **Typed Error Envelope**: Every IPC call returns `Result<T>` (`{ ok: true, data: T }` or `{ ok: false, error: AppError }`) where `AppError` contains `{ code, messageKey, params?, details? }`.
2. **Error Codes**:
   - `VALIDATION_ERROR`: Zod schema or domain invariant failure (field-level messages via i18n keys).
   - `NOT_FOUND`: Entity ID does not exist.
   - `CONFLICT`: Unique constraint or overlapping slot conflict.
   - `DB_CORRUPTED`: SQLite integrity failure triggering recovery flow.
   - `DB_ERROR`: Unexpected SQLite I/O failure.
   - `INTERNAL_ERROR`: Unhandled exception (logged locally, generic translated message shown to user).
3. **Renderer Error Boundary**: Top-level React ErrorBoundary catches unexpected render crashes, logs via `window.studyPlanner.log.error`, and offers a "Reload View" / "Open Recovery" action.

---

## 6. Local-Only Logging

- Stored in `app.getPath('userData')/logs/app.log`.
- Plain structured JSON lines (`timestamp`, `level`, `scope`, `message`, `meta`).
- **Rotation**: Max 5 MB per file, keep 3 rotated files (`app.1.log`..`app.3.log`).
- **Privacy**: Never logs task descriptions, reflections, or personal notes; logs only IDs, error codes, and timings. Zero network transport.

---

## 7. Swapping the UI Later (Google Stitch)

1. `src/core/` and `src/main/` have zero knowledge of React components or CSS.
2. `src/renderer/hooks/` and `src/renderer/store/` act as the headless view-model adapter over `window.studyPlanner`.
3. `src/renderer/theme/tokens.css` defines all visual tokens; `src/renderer/ui/` wraps primitive controls.
4. When Google Stitch delivers the final UI, developers replace `src/renderer/theme/`, `src/renderer/ui/`, and visual JSX inside `src/renderer/features/` while reusing the exact same IPC contract (`06-IPC-API-CONTRACT.md`) and stores/hooks. See [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md) for the step-by-step swap procedure.
