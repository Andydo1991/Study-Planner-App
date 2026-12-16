# 14 — Security & Privacy Specification

- **Purpose**: Document the threat model for an offline desktop app, Electron hardening, Content Security Policy, IPC validation, local data storage paths, and privacy guarantees.
- **Audience**: Architects, security reviewers, and developers.
- **Prerequisites**: [03-ARCHITECTURE.md](03-ARCHITECTURE.md), [06-IPC-API-CONTRACT.md](06-IPC-API-CONTRACT.md)
- **Related Docs**: [12-BUILD-PACKAGING-CI.md](12-BUILD-PACKAGING-CI.md) · [25-USER-MANUAL.md](25-USER-MANUAL.md)

---

## 1. Threat Model (Offline Single-User Desktop App)

| Threat                                   | Mitigation                                                                                                                                                        |
| :--------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **XSS / Script Injection via user text** | React escapes all rendered strings by default; no `dangerouslySetInnerHTML`; strict CSP blocks inline scripts and remote scripts.                                 |
| **Renderer Compromise -> OS Access**     | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`; preload exposes only typed methods on `window.studyPlanner`.                                 |
| **Malformed IPC / Import Payloads**      | Every IPC handler and JSON import validates inputs with `zod` before touching SQLite.                                                                             |
| **SQL Injection**                        | `better-sqlite3` parameterized prepared statements exclusively; never string-concatenate SQL.                                                                     |
| **Accidental Network / Telemetry Leak**  | Zero network libraries; CSP `connect-src 'none'`; `session.defaultSession.webRequest` blocks any unexpected external request in main process as defense-in-depth. |
| **Data Loss on Crash or Corruption**     | SQLite WAL mode, pre-migration backups, automatic rolling backups, and corrupt-DB quarantine.                                                                     |

---

## 2. Content Security Policy (CSP)

Enforced in `src/main/app/csp.ts` via `webRequest.onHeadersReceived` and `<meta http-equiv="Content-Security-Policy">`:

```text
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data:;
font-src 'self';
connect-src 'none';
object-src 'none';
base-uri 'self';
form-action 'self';
```

Navigation to external URLs (`will-navigate`) and `setWindowOpenHandler` are denied by default.

---

## 3. Data Location per OS (`app.getPath('userData')`)

| OS          | Default Data Directory                         |
| :---------- | :--------------------------------------------- |
| **Windows** | `%APPDATA%\Study Planner\`                     |
| **macOS**   | `~/Library/Application Support/Study Planner/` |
| **Linux**   | `~/.config/Study Planner/`                     |

Contents: `study-planner.db`, `backups/`, `logs/`.

---

## 4. Privacy Statement

Study Planner stores 100% of user data locally on the user's device. It contains no analytics, no crash-reporting SDKs, no remote fonts, no update-check pings, and no user accounts. Uninstalling the app leaves user data intact unless the user explicitly deletes the `userData` folder.
