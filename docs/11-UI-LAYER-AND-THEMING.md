# 11 — UI Layer & Theming Contract (Stitch Replacement Guide)

- **Purpose**: Define the contract between the temporary minimal UI and the future Google Stitch UI—covering CSS design tokens, primitive component inventory, screen list, and the exact procedure to replace the UI without touching `src/core/` or `src/main/`.
- **Audience**: Frontend developers and UI/UX designers integrating Google Stitch output.
- **Prerequisites**: [03-ARCHITECTURE.md](03-ARCHITECTURE.md), [04-FOLDER-STRUCTURE.md](04-FOLDER-STRUCTURE.md), [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md)
- **Related Docs**: [23-MINIMAL-UI-GUIDE.md](23-MINIMAL-UI-GUIDE.md)

---

## 1. Separation Rules for UI Replaceability

1. **Zero Business Logic in JSX**: Feature views receive data and callbacks from custom hooks (`useTodayDashboard()`, `useTasks()`, `useGrades()`) that wrap `window.studyPlanner` and Zustand stores.
2. **Token-Driven Styling**: All colors, spacing, radii, shadows, and typography live in `src/renderer/theme/tokens.css`, `light.css`, and `dark.css`. No hex colors or magic pixel values inside feature components.
3. **UI Primitives Isolation**: `src/renderer/ui/` contains stateless, accessible primitives (`Button`, `Card`, `Input`, `Select`, `Modal`, `Badge`, `Tabs`, `Toast`, `EmptyState`).

---

## 2. Design Tokens (`src/renderer/theme/`)

| Category             | CSS Custom Properties                                                                                                            | Notes                                                          |
| :------------------- | :------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- |
| **Surfaces**         | `--bg-canvas`, `--bg-surface`, `--bg-surface-elevated`, `--bg-hover`                                                             | Mapped in `light.css` and `dark.css` via `[data-theme="dark"]` |
| **Text**             | `--text-primary`, `--text-secondary`, `--text-muted`, `--text-on-accent`                                                         | WCAG AA contrast (>= 4.5:1)                                    |
| **Borders**          | `--border-subtle`, `--border-strong`, `--focus-ring`                                                                             | 2px visible focus ring for keyboard navigation                 |
| **Brand & Semantic** | `--accent-primary`, `--accent-hover`, `--status-success`, `--status-warning`, `--status-danger`, `--status-info`                 | Used for overdue tasks, exam readiness, CAS strands            |
| **Subject Palette**  | 12 curated hex colors (`SUBJECT_COLOR_PALETTE`) + custom hex; contrast via `getContrastTextColor`                              | Stored as hex in `subjects.color`; foreground `#ffffff` or `#0f172a` |
| **Spacing**          | `--space-1` (`4px`), `--space-2` (`8px`), `--space-3` (`12px`), `--space-4` (`16px`), `--space-6` (`24px`), `--space-8` (`32px`) | 4px base grid                                                  |
| **Radius**           | `--radius-sm` (`4px`), `--radius-md` (`8px`), `--radius-lg` (`12px`), `--radius-full` (`9999px`)                                 | —                                                              |
| **Typography**       | `--font-sans`, `--font-mono`, `--text-xs`, `--text-sm`, `--text-base`, `--text-lg`, `--text-xl`, `--text-2xl`                    | System font stack (Latin + Vietnamese + CJK)                   |
| **Shadows**          | `--shadow-sm`, `--shadow-md`, `--shadow-lg`                                                                                      | Subtle elevation for modals and cards                          |

---

## 3. Component Inventory (`src/renderer/ui/`)

| Component            | Props Contract                                                                                        | Responsibility                              |
| :------------------- | :---------------------------------------------------------------------------------------------------- | :------------------------------------------ |
| `Button`             | `variant ('primary' \| 'secondary' \| 'ghost' \| 'danger')`, `size`, `disabled`, `loading`, `onClick` | Accessible button with focus ring           |
| `Card`               | `title?`, `actions?`, `padding?`, `children`                                                          | Surface container for dashboard/list panels |
| `Input` / `TextArea` | `label`, `error?`, `value`, `onChange`, `type`                                                        | Form input with inline i18n error display   |
| `Select`             | `label`, `options[]`, `value`, `onChange`, `error?`                                                   | Accessible dropdown                         |
| `Modal`              | `open`, `onClose`, `title`, `footer?`, `children`                                                     | Focus-trapped dialog with `Esc` close       |
| `Badge`              | `tone ('neutral' \| 'success' \| 'warning' \| 'danger' \| 'accent')`, `children`                      | Week A/B, HL/SL, priority, and status pills |
| `SubjectBadge`       | `name`, `shortName?`, `color`, `level?`, `compact?`, `showLevel?`                                     | Contrast-safe subject pill using hex color  |
| `ColorSwatchPicker`  | `label`, `customHexLabel`, `value`, `onChange`                                                        | 12 curated swatches + native/hex input      |
| `ZeroSubjectsEmptyState` | `titleKey?`, `descriptionKey?`                                                                    | Module CTA launching Setup Wizard / Settings|
| `Tabs`               | `items[]`, `activeId`, `onChange`                                                                     | Used in IB Tracker and Settings             |
| `EmptyState`         | `title`, `description?`, `action?`                                                                    | Consistent empty-list state                 |
| `Toast`              | `message`, `tone`, `onDismiss`                                                                        | Ephemeral feedback banner                   |

---

## 4. Screen List

1. `OnboardingWizard` (`src/renderer/features/onboarding/` — 4-step Subject Setup Wizard, re-openable anytime)
2. `RecoveryScreen` (`src/renderer/features/onboarding/`)
3. `SubjectsManager` (`src/renderer/features/subjects/` — embedded in Settings -> Subjects)
3. `TodayDashboard` (`src/renderer/features/today/`)
4. `TimetableView` (`src/renderer/features/timetable/`)
5. `HomeworkView` (`src/renderer/features/homework/`)
6. `ExamsView` (`src/renderer/features/exams/`)
7. `GradesView` (`src/renderer/features/grades/`)
8. `FocusView` (`src/renderer/features/focus/`)
9. `IbTrackerView` (`src/renderer/features/ib-tracker/`)
10. `QuickSearchModal` (`src/renderer/features/search/`)
11. `SettingsView` (`src/renderer/features/settings/`)

---

## 5. Step-by-Step Procedure to Replace UI with Google Stitch Later

1. **Preserve Headless Contracts**: Do NOT modify `src/core/`, `src/main/`, `src/preload/`, `src/shared/`, or `src/renderer/store/`.
2. **Update Design Tokens**: Map Google Stitch's exported palette, typography scale, radii, and shadows into `src/renderer/theme/tokens.css`, `light.css`, and `dark.css`.
3. **Swap Primitives**: Replace component internals in `src/renderer/ui/` while keeping the exact TypeScript prop interfaces (`ButtonProps`, `CardProps`, `ModalProps`, etc.).
4. **Update Shell & Feature Layouts**: Update `RouterShell.tsx` and the JSX inside `src/renderer/features/*/` using the existing feature hooks and `t('...')` i18n keys.
5. **Verify**: Run `pnpm check:i18n`, `pnpm typecheck`, `pnpm test`, and visually test `en`, `vi`, and `zh-CN` in both light and dark modes.

---

## Multi-Curriculum UI Components (`CR-002`)

All new surfaces reuse `tokens.css` variables and `global.css` ruled-sheet primitives (`.sp-card`, `.sp-stat-row`, `.sp-divider-row`, `.sp-badge`, `.sp-modal`):

| Component | Path | Responsibility |
| :--- | :--- | :--- |
| `WizardProgramStep` | `src/renderer/features/onboarding/WizardProgramStep.tsx` | Searchable, region-filterable curriculum preset cards + stage & second-program selector. |
| `ProgramSettingsTab` | `src/renderer/features/settings/ProgramSettingsTab.tsx` | Primary/enabled programs, stage, verified badge, terms CRUD, duplicate/import/export/reset. |
| `CustomProgramModal` | `src/renderer/features/settings/CustomProgramModal.tsx` | Structured editor for scales, bands, rounding, categories/coefficients, year roll-up, live preview. |
| `ProgramSummaryCards` | `src/renderer/features/grades/ProgramSummaryCards.tsx` | Per-program aggregate cards (IB `/45`, VN avg + 3-subject combo, GPA, UCAS Tariff, Gaokao total). |
| `ProgramTrackerView` | `src/renderer/features/ib-tracker/ProgramTrackerView.tsx` | Template-based milestone checklist tracker for non-IB curricula. |
