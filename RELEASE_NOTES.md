# Study Planner v1.4.0

**Study Planner v1.4.0** is a stable release of the local-first desktop study planner for K-12+ students built with Electron, React, TypeScript, and local SQLite. This release introduces built-in cross-platform **Software Updates**, a ground-up **Motion** animation craft overhaul, enhanced offline **Office editors & Color Picker**, **macOS Focus Shield** and Retina tray polish, and key scrolling/CI fixes.

## Highlights

### Cross-platform Software Updates (ADR-016)
- Toggleable, main-process-only update checker and installer downloader powered by GitHub Releases — works across **Windows**, **macOS (unsigned, no Apple Developer ID required)**, and **Linux**.
- Automatically checks in the background (15 seconds after launch and every 6 hours, easily turned off in **Settings → About**).
- Tracks **Stable** releases by default with an optional **Beta / RC pre-release** toggle.
- Native OS notification and dismissible in-app update banner with Release Notes modal.
- Downloads the matching installer for your OS and architecture (`win-x64`/`arm64`, `mac-x64`/`arm64`/`universal`, `linux-x64`/`arm64`) with a live progress bar, cancel button, and automatic **`SHA256SUMS.txt` verification** before launch.
- Cleanly releases SQLite WAL locks and stops background watchers when launching the installer.

### Refined Motion & Tactile Craft (`motion/react`)
- Upgraded interface motion inspired by Linear, Raycast, Family, and Things 3 — crisp deceleration curves, grounded surfaces, and zero sluggish `mode="wait"` route delays.
- Mechanical **`NumberRoll`** odometer digits in the Focus Timer, Today progress ring, exam countdowns, and Grades summary totals.
- **`AnimatedCheckbox`** with spring press feedback, SVG checkmark stroke draw, and sweeping **`StrikeText`** across Today, Tasks, Task Details, and Exam revision checklists.
- Tactile **`ToggleSwitch`** controls across Settings with spring thumb travel and press width-squish.
- Shared-element **`layoutId`** gliding highlights in the Sidebar, Settings nav, Tabs, SegmentedControl, Select menus, Calendar selected day ring, Library subject tree, and `Ctrl/Cmd+K` Command Palette.
- Directional horizontal transitions when stepping through Calendar months, Timetable weeks, Library folders, and Onboarding steps.
- Honors **Full / Reduced / Off** animation settings and OS reduced-motion preferences everywhere.

### Library, Office Editors & Color Picker
- Preserved image dimensions in `.docx` round-trips and added a reusable **`ColorPicker`** component across all 7 locales.
- Enhanced `.xlsx` theme/indexed color resolution, merged cells, custom row heights, cached results, and an expanded spreadsheet formula engine.
- Improved `.pptx` gradient fills, text padding/line-height/flip transforms, and per-cell table backgrounds.

### macOS Polish & Key Fixes
- Fixed **macOS Focus Shield** app detection, active browser URL blocking, and window deflection via AppleScript / System Events.
- Redesigned **macOS Retina template tray icons** for crisp light/dark menu bar rendering.
- Fixed smooth scrolling stopping short at the bottom of long pages after switching routes.
- Fixed `NumberRoll` digit alignment on the Focus Timer so rolling columns stay centered at every font size.
- Universal macOS builds now merge `x64` and `arm64` `better_sqlite3.node` binaries via `lipo`, and Linux CI uses system `fpm` with `libasound2t64` support for Ubuntu 24.04.

## Downloads

| OS | Architecture | Packages |
| :--- | :--- | :--- |
| Windows 10 / 11 | `x64`, `arm64` | NSIS installer/uninstaller (`.exe`) and portable (`.zip`) |
| macOS | `x64` (Intel), `arm64` (Apple Silicon), `universal` | `.dmg` disk image and `.pkg` installer |
| Linux | `x64`, `arm64` | `.deb` (Debian / Ubuntu) and `.rpm` (Fedora / RHEL) |

Every release also attaches **`SHA256SUMS.txt`**, verified automatically by the built-in updater before launching any downloaded installer.

## Installer & Signing Notice

- **Windows**: CI supports conditional Authenticode code signing when `CSC_LINK` and `CSC_KEY_PASSWORD` secrets are configured (building cleanly unsigned otherwise). If Windows SmartScreen prompts on an unsigned build, click **More info** → **Run anyway**.
- **macOS**: Builds are unsigned (no Apple Developer ID). On first launch, right-click the app and select **Open**, or allow it in **System Settings → Privacy & Security**.
- **Linux**: Install with `sudo apt install ./<file>.deb` (or `sudo dpkg -i <file>.deb`) or `sudo rpm -i <file>.rpm`.

## Local-First Privacy

All study data lives 100% locally in SQLite (`study-planner.db`) with encrypted `.splanner` backup/export support (`SPLNR001`, `gzip` + `AES-256-GCM`, optional `scrypt` password) and legacy `.json` import compatibility. Zero accounts, zero cloud sync, zero telemetry. The renderer enforces a strict `default-src 'self'; connect-src 'none'` Content Security Policy; the sole optional network feature is the toggleable GitHub Releases update checker/downloader running in the main process ([ADR-016](docs/33-RISKS-AND-DECISIONS.md)).
