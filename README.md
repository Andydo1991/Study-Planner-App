# Study Planner

A fully offline, single-user, cross-platform desktop study planner designed for an International Baccalaureate (IB) Diploma Programme student.

## Key Characteristics

- **100% Offline**: Zero network calls, zero telemetry, zero remote assets, all data stored locally in SQLite.
- **Cross-Platform Desktop**: Built with Electron, React, TypeScript, and `better-sqlite3` targeting Windows (x64, arm64), macOS (x64, arm64, universal), and Linux (x64 `.deb`).
- **Replaceable UI**: Core domain logic (`src/core`) is strictly decoupled from Electron and React so the temporary minimal UI can later be replaced by a Google Stitch design without modifying core or main-process logic.
- **Multilingual**: English (`en`), Vietnamese (`vi`), and Simplified Chinese (`zh-CN`) with runtime switching and extensibility for `zh-TW`.

## Documentation

Start with the [Documentation Index](docs/00-README-INDEX.md) for the full specification, architecture, implementation guides, and milestone execution plan.
