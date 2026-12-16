# 23 — Minimal UI Implementation Guide

- **Purpose**: Guide developers to build the temporary functional React UI quickly while keeping it 100% replaceable by the future Google Stitch design.
- **Audience**: Frontend developers.
- **Prerequisites**: [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md), [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md)
- **Related Docs**: [09-I18N.md](09-I18N.md)

---

## 1. Philosophy: Functional First, Zero Custom Artwork

The minimal UI exists to exercise every core feature, IPC channel, and i18n string before Google Stitch delivers the final visual design.

- **Build first**: `tokens.css` / `light.css` / `dark.css`, the 9 primitives in `src/renderer/ui/`, `RouterShell.tsx` (left sidebar + main pane), and `QuickSearchModal`.
- **Skip for now**: Custom SVG illustrations, complex drag-and-drop animations, micro-interactions, custom chart libraries (use clean tables/progress bars for Grades and CAS hours).

---

## 2. Replaceability Rules

1. **No raw `fetch` or `window.electron`**: Call only `window.studyPlanner.*` via hooks in `src/renderer/hooks/`.
2. **No hardcoded colors/sizes**: Always use CSS variables (`var(--bg-surface)`, `var(--space-4)`, `var(--text-primary)`).
3. **No hardcoded text**: Every label, placeholder, and empty state uses `useTranslation()` (`t('modules:...')`).
4. **Tolerant layouts**: Use flexbox/grid with `min-width: 0` and `flex-wrap: wrap` so 40% longer Vietnamese strings never overflow buttons or sidebar items.
