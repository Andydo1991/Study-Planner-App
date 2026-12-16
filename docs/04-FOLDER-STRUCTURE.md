# 04 — Folder Structure & Ownership

- **Purpose**: Define the exact repository directory tree, file purposes, naming conventions, file-size limits, and layer ownership rules.
- **Audience**: All developers and AI coding agents.
- **Prerequisites**: [03-ARCHITECTURE.md](03-ARCHITECTURE.md)
- **Related Docs**: [21-IMPLEMENTATION-GUIDE.md](21-IMPLEMENTATION-GUIDE.md) · [22-CODING-STANDARDS.md](22-CODING-STANDARDS.md)

---

## 1. Repository Tree

```text
study-planner/
├── .github/
│   └── workflows/               # CI matrix: ci-verify.yml, release-build.yml
├── build/
│   ├── entitlements/            # macOS entitlements.mac.plist (for future signing)
│   ├── icons/                   # icon.ico, icon.icns, icon.png, tray-*.png
│   └── linux/                   # study-planner.desktop template & deb metadata
├── docs/                        # Complete specification, guides, and execution plan
├── migrations/                  # Forward-only SQLite migrations (0001_initial.sql, ...)
├── scripts/                     # verify-arch.mjs, check-i18n-parity.mjs, check-offline.mjs, check-boundaries.mjs
├── src/
│   ├── core/                    # PURE business logic (NO Electron, NO React)
│   │   ├── domain/              # Entity types & domain invariants
│   │   ├── grades/              # IB 1-7 & 45-point EE/TOK bonus calculator
│   │   ├── scheduler/           # Pure computeDueNotifications(), quiet hours, snooze, catch-up
│   │   ├── services/            # SubjectService, TaskService, ExamService, GradeService, FocusService, IbCoreService, SearchService, SettingsService, BackupService
│   │   ├── timetable/           # Pure Week A/B rotation & period resolution
│   │   ├── types/               # Repository interfaces (ports) & Clock abstraction
│   │   └── validation/          # Domain validation helpers & AppError factory
│   ├── locales/                 # Shared translation JSON files (main + renderer)
│   │   ├── en/                  # common.json, modules.json, settings.json, notifications.json, errors.json
│   │   ├── vi/                  # Same namespace files in Vietnamese
│   │   └── zh-CN/               # Same namespace files in Simplified Chinese
│   ├── main/                    # Electron Main Process
│   │   ├── app/                 # lifecycle.ts, singleInstance.ts, window.ts, csp.ts
│   │   ├── autostart/           # autostartManager.ts (Win/macOS loginItem, Linux .desktop)
│   │   ├── db/                  # connection.ts, migrator.ts, sqliteRepositories.ts, backup.ts, recovery.ts
│   │   ├── ipc/                 # registerIpcHandlers.ts + per-module handler files
│   │   ├── logger/              # rotatingLogger.ts (local userData/logs/)
│   │   ├── notifications/       # nativeNotifier.ts (Win AppUserModelID, macOS, Linux libnotify)
│   │   ├── scheduler/           # schedulerRunner.ts (30s tick + powerMonitor resume)
│   │   └── tray/                # trayManager.ts (tray icon, translated menu, Linux no-tray fallback)
│   ├── preload/                 # Sandboxed contextBridge preload (index.ts, api.ts)
│   ├── renderer/                # React Renderer Process
│   │   ├── app/                 # App.tsx, RouterShell.tsx, ErrorBoundary.tsx, main.tsx
│   │   ├── features/            # Feature modules (view-model hooks + replaceable views)
│   │   │   ├── exams/
│   │   │   ├── focus/
│   │   │   ├── grades/
│   │   │   ├── homework/
│   │   │   ├── ib-tracker/
│   │   │   ├── onboarding/
│   │   │   ├── search/
│   │   │   ├── settings/
│   │   │   ├── timetable/
│   │   │   └── today/
│   │   ├── hooks/               # useIpcQuery.ts, useKeyboardShortcuts.ts, useLocale.ts
│   │   ├── store/               # Zustand stores (useAppStore.ts, useTimerStore.ts)
│   │   ├── theme/               # tokens.css, light.css, dark.css, fonts.css, global.css
│   │   └── ui/                  # Replaceable UI primitives (Button, Card, Input, Modal, Select, Badge, Tabs, Toast)
│   └── shared/                  # Shared across main, preload, and renderer
│       ├── constants/           # ipcChannels.ts, defaults.ts, ibConstants.ts, appIds.ts
│       ├── i18n/                # locales.ts, initI18next.ts
│       ├── schemas/             # Zod schemas per module
│       └── types/               # DTOs, IPC API interface, Result<T>, AppError
├── tests/
│   ├── e2e/                     # Electron launch & smoke test specs
│   ├── integration/             # SQLite + migrator + IPC handler tests
│   └── unit/                    # Pure core, scheduler, grades, timetable, i18n parity tests
├── AGENTS.md
├── CHANGELOG.md
├── LICENSE
└── README.md
```

---

## 2. Naming Conventions

| Artifact                           | Convention                       | Example                                |
| :--------------------------------- | :------------------------------- | :------------------------------------- |
| React components & TSX files       | `PascalCase.tsx`                 | `TaskList.tsx`, `Button.tsx`           |
| Hooks                              | `useCamelCase.ts`                | `useKeyboardShortcuts.ts`              |
| Core services, utils, main modules | `camelCase.ts`                   | `gradeCalculator.ts`, `trayManager.ts` |
| SQLite migrations                  | `NNNN_snake_case.sql`            | `0001_initial.sql`                     |
| Locale JSON files                  | `kebab-case` or `lowercase.json` | `notifications.json`, `zh-CN/`         |
| Test files                         | `<target>.test.ts(x)`            | `scheduler.test.ts`, `grades.test.ts`  |
| CSS classes                        | `sp-<component>-<part>`          | `sp-card-header`, `sp-btn-primary`     |

---

## 3. File-Size & Ownership Rules

1. **Maximum file length**: Soft limit **250 lines**, hard limit **350 lines** per `.ts`/`.tsx` file. Split large services or feature views into focused sub-modules.
2. **Single owner per directory**:
   - `src/core/` is owned by domain/core logic; UI changes never touch it.
   - `src/renderer/ui/` and `src/renderer/theme/` are owned by the UI/design layer; they never import from `src/renderer/store/` or call `window.studyPlanner` directly.
   - `migrations/` files are immutable once merged; schema updates always add a new numbered migration file.
