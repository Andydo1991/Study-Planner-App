# 22 — Coding Standards & Engineering Conventions

- **Purpose**: Establish TypeScript rules, naming, file-size limits, error handling, commit conventions, and PR checklists.
- **Audience**: All developers and AI coding agents.
- **Prerequisites**: [03-ARCHITECTURE.md](03-ARCHITECTURE.md), [04-FOLDER-STRUCTURE.md](04-FOLDER-STRUCTURE.md)
- **Related Docs**: [21-IMPLEMENTATION-GUIDE.md](21-IMPLEMENTATION-GUIDE.md)

---

## 1. TypeScript & Formatting Rules

1. **Strict Mode**: `strict: true`, `noImplicitAny: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`.
2. **No `any`**: Use `unknown` + `zod` parsing or explicit generics.
3. **Explicit Return Types**: Required on all exported functions in `src/core/`, `src/main/`, and `src/shared/`.
4. **Formatting**: Prettier (`singleQuote: true`, `semi: true`, `trailingComma: 'all'`, `printWidth: 100`).
5. **File Size**: Soft cap 250 lines, hard cap 350 lines. Extract helpers before crossing 350 lines.

---

## 2. Error Handling & Comments

- **Never swallow errors**: Catch blocks in main/IPC must log via `rotatingLogger` and return `{ ok: false, error: AppError }`.
- **Comments**: Explain _why_ (e.g., DST calendar-day math, Windows `AppUserModelID` requirement), not _what_ the code does. Add concise JSDoc on public core functions.

---

## 3. Git Branch & Commit Convention

- **Branches**: `main` (always green), feature/milestone branches `feat/m1-core-db`, `fix/win-arm64-rebuild`.
- **Conventional Commits**:
  - `feat(m1): implement Week A/B rotation calculator`
  - `fix(scheduler): prevent duplicate delivery across DST fallback`
  - `docs(adr): record Linux no-tray fallback decision`
  - `test(grades): cover EE/TOK bonus matrix edge cases`

---

## 4. Pre-Commit / PR Checklist

- [ ] `pnpm lint` passes with 0 warnings/errors
- [ ] `pnpm typecheck` passes
- [ ] `pnpm check:boundaries` passes (`src/core/` has no Electron/React imports)
- [ ] `pnpm check:i18n` passes (100% key parity across `en`, `vi`, `zh-CN`)
- [ ] `pnpm test` passes with all new logic covered by unit/integration tests
- [ ] `docs/35-PROGRESS-TRACKER.md` updated for completed task IDs
