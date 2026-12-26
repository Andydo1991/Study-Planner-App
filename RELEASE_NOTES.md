# Study Planner v1.3.1-rc.2

Offline desktop study planner for K-12+ students built with Electron, React, TypeScript, and local SQLite. This release introduces the offline **Library** with built-in Office document editors, **Focus Shield** distraction blocking, layout consistency fixes across all modules, and refreshed documentation.

## What's new

### Library and built-in offline Office editors
- Organizes local study files into folders per subject with nested subfolders, drag-and-drop import, rename/move actions, and a configurable root storage folder in Settings.
- Inline PDF preview powered by `pdfjs-dist`.
- Built-in `.docx` editor (Tiptap, `mammoth`, `docx`) with headings, formatting, tables, checklists, outline sidebar, and word count.
- Built-in `.xlsx` spreadsheet editor (`exceljs`) with multiple sheets, formatting, sorting, frozen rows/columns, and formula evaluation (`AVERAGE`, `SUM`, `MIN`, `MAX`, and more).
- Built-in 3-pane `.pptx` slide studio (`pptxgenjs`) with scaled thumbnails, text boxes, shapes, tables, images, speaker notes, and presenter mode.
- Auto-save toggle and unsaved-changes confirmation prompt before closing modified files. Legacy `.doc`, `.xls` (read-only preview), and `.ppt` files can be opened in your system default app from the toolbar.

### Focus Shield (app and website blocker)
- Syncs directly with the Focus timer: starts blocking when you start a Focus work session, stays active while paused (configurable), and unlocks immediately when you stop, finish, switch to a break, or exit the app.
- Independent Allowlist, Blocklist, or Off modes for both desktop apps (picked from currently running processes or added manually) and websites (matched by domain, subdomain, or URL path prefix).
- Deflects blocked windows by minimizing them and returning Study Planner to the front, keeping background apps running without terminating them.
- On Windows, runs 100% offline with zero admin rights or browser extensions using Win32 and `.NET UIAutomationClient` (Chrome, Edge, Brave, Firefox, Opera, Vivaldi, and Arc). Explicitly exempts Study Planner, Task Manager, Vietnamese/CJK IMEs, Explorer shell windows, and Windows 10/11 Alt+Tab overlays (`CanSafelyMinimize` style check).
- macOS (`osascript`) and Linux (`xdotool`) adapters are included as best-effort and have not been verified on those operating systems.

### Polish and fixes
- Renamed Homework labels to **Tasks** with full descriptions shown in-place and in the detail modal.
- Normalized card heights, teacher/room layouts, and text truncation across Timetable, Today, Calendar, Tasks, Exams, Grades, Settings, Onboarding, and Search.
- Refreshed `README.md` with 14 unique visual assets (13 updated screenshots + logo) and cleaner, non-repetitive documentation.
- Added migration `0004_study_library.sql`, unit tests for Library, Office codecs, and Focus Shield rules, and made `migrations.test.ts` deterministic with a pinned Week A reference date.

## Downloads

| OS | Architecture | Packages |
| :--- | :--- | :--- |
| Windows 10 / 11 | `x64`, `arm64` | NSIS installer/uninstaller (`.exe`) and portable (`.zip`) |
| macOS | `x64` (Intel), `arm64` (Apple Silicon), `universal` | `.dmg` disk image and `.pkg` installer |
| Linux | `x64`, `arm64` | `.deb` (Debian / Ubuntu) and `.rpm` (Fedora / RHEL) |

## Unsigned installer notice

Builds are currently unsigned:
- **Windows SmartScreen**: click **More info** then **Run anyway**.
- **macOS Gatekeeper**: right-click the app and select **Open**, or allow it in **System Settings > Privacy & Security**.
- **Linux**: install normally with `sudo dpkg -i <file>.deb` (or `sudo apt install ./<file>.deb`) or `sudo rpm -i <file>.rpm`.

## Offline and privacy

Study Planner makes zero runtime network calls, collects no telemetry, and stores all live data locally in SQLite (`study-planner.db`). Exports use encrypted `.splanner` archives (`SPLNR001`, `gzip` + `AES-256-GCM`, optional `scrypt` password) with legacy `.json` import support.
