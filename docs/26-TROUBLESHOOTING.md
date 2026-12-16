# 26 — Troubleshooting Guide

- **Purpose**: Provide quick problem -> cause -> fix tables for both developers and end users.
- **Audience**: Developers, QA engineers, and end users.
- **Prerequisites**: [20-DEV-ENVIRONMENT-SETUP.md](20-DEV-ENVIRONMENT-SETUP.md), [24-BUILD-AND-RELEASE-GUIDE.md](24-BUILD-AND-RELEASE-GUIDE.md)
- **Related Docs**: [08-SCHEDULER-NOTIFICATIONS.md](08-SCHEDULER-NOTIFICATIONS.md) · [12-BUILD-PACKAGING-CI.md](12-BUILD-PACKAGING-CI.md)

---

## 1. Developer & Build Troubleshooting

| Problem                                                                  | Likely Cause                                                              | Fix                                                                                                                                        |
| :----------------------------------------------------------------------- | :------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------- |
| `ERR_DLOPEN_FAILED` / `NODE_MODULE_VERSION` mismatch on `better-sqlite3` | Native addon compiled against system Node instead of Electron's Node ABI. | Run `pnpm exec electron-rebuild -f -w better-sqlite3` matching target Electron version & arch.                                             |
| Windows `arm64` build loads `x64` `.node` binary                         | `electron-rebuild` fell back to host `x64` arch.                          | Set `npm_config_arch=arm64` and `npm_config_target_arch=arm64`, install VS ARM64 C++ tools, and verify with `scripts/verify-arch.mjs`.     |
| macOS `@electron/universal` merge fails on `better_sqlite3.node`         | One slice missing or identical single-arch binary in both slices.         | Build `x64` and `arm64` separately, merge `.node` with `lipo -create`, or use `makeUniversalApp` fallback (`12-BUILD-PACKAGING-CI.md` §2). |
| `check-boundaries` fails on `src/core/`                                  | Core file imported `electron`, `react`, or `better-sqlite3`.              | Move OS/DB/UI import to `src/main/` or `src/renderer/` and inject via interface.                                                           |
| `check-i18n-parity` fails                                                | Key added to `en` but missing in `vi` or `zh-CN`.                         | Add matching key and `{{placeholders}}` to all locale files.                                                                               |

---

## 2. End-User & Runtime Troubleshooting

| Problem                                  | Likely Cause                                                       | Fix                                                                                                       |
| :--------------------------------------- | :----------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| Windows SmartScreen blocks `.exe`        | App is currently unsigned.                                         | Click **More info** -> **Run anyway**.                                                                    |
| macOS Gatekeeper blocks `.app`           | App is unsigned / unnotarized.                                     | **System Settings -> Privacy & Security -> Open Anyway** (or Right-click -> **Open**).                    |
| Notifications do not appear on Windows   | Focus Assist / Do Not Disturb active, or `AppUserModelID` missing. | Check Windows Focus Assist settings and test via **Settings -> Notifications -> Send Test Notification**. |
| Notifications do not appear on macOS     | Notification permission denied for Study Planner.                  | Enable in **System Settings -> Notifications -> Study Planner**.                                          |
| No tray icon on Linux (Ubuntu/GNOME)     | Stock GNOME lacks AppIndicator extension.                          | Expected safe fallback: closing window quits cleanly; or install `gnome-shell-extension-appindicator`.    |
| Autostart doesn't launch minimized       | OS login item missing `--minimized` arg.                           | Toggle **Launch at login** OFF and ON again in **Settings -> Startup & Background**.                      |
| Database locked or corrupted error       | Unexpected power loss during write.                                | Use the built-in **Recovery Screen** to restore from the latest automatic backup in `userData/backups/`.  |
| Garbled Chinese or Vietnamese characters | Missing system CJK/Latin font on minimal Linux distro.             | Install `fonts-noto-cjk` and `fonts-noto-core` (`sudo apt install fonts-noto-cjk fonts-noto-core`).       |
