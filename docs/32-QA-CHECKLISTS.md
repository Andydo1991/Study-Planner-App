# 32 — QA & Release Checklists

- **Purpose**: Provide reusable checklists for milestone acceptance, per-OS/architecture manual testing, and release-candidate sign-off.
- **Audience**: QA engineers and release leads.
- **Prerequisites**: [13-TESTING-STRATEGY.md](13-TESTING-STRATEGY.md), [25-USER-MANUAL.md](25-USER-MANUAL.md)
- **Related Docs**: [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md) · [35-PROGRESS-TRACKER.md](35-PROGRESS-TRACKER.md)

---

## 1. Per-Milestone Acceptance Gate

- [x] All tasks for the milestone checked off in `35-PROGRESS-TRACKER.md`
- [x] `pnpm lint` & `pnpm typecheck` pass with 0 errors
- [x] `pnpm check:boundaries` passes (`src/core/` isolated)
- [x] `pnpm check:i18n` passes (from M4 onward)
- [x] `pnpm test` passes with 100% of unit/integration tests green (9 files, 25 tests)
- [x] Packaged Windows x64 smoke launch verified (`dist/win-unpacked/Study Planner.exe`); interactive UI & non-Windows targets NOT VERIFIED locally

---

## 2. Per-OS / Architecture Manual Test Sheet

Run this sheet for each of the **6 target artifacts**:
`win-x64.exe`, `win-arm64.exe`, `mac-x64.dmg`, `mac-arm64.dmg`, `mac-universal.dmg`, `linux-amd64.deb`.

| Check                                                                                              | Win x64 | Win arm64 | Mac x64 | Mac arm64 | Mac Univ | Linux .deb |
| :------------------------------------------------------------------------------------------------- | :-----: | :-------: | :-----: | :-------: | :------: | :--------: |
| **1. Unsigned Install**: Installer runs & launches via documented SmartScreen/Gatekeeper steps     |   [ ]   |    [ ]    |   [ ]   |    [ ]    |   [ ]    |    [ ]     |
| **2. Offline Test**: Network disabled (Wi-Fi off / Airplane mode) -> cold start & all modules work |   [ ]   |    [ ]    |   [ ]   |    [ ]    |   [ ]    |    [ ]     |
| **3. Native SQLite**: Create subject, task, grade, restart app -> data persists                    |   [ ]   |    [ ]    |   [ ]   |    [ ]    |   [ ]    |    [ ]     |
| **4. Test Notification**: Settings -> "Send Test Notification" shows OS popup                      |   [ ]   |    [ ]    |   [ ]   |    [ ]    |   [ ]    |    [ ]     |
| **5. Close to Tray**: Closing window minimizes to tray (or quits safely on no-tray Linux)          |   [ ]   |    [ ]    |   [ ]   |    [ ]    |   [ ]    |    [ ]     |
| **6. Autostart**: Toggle Launch at login ON -> verify OS login entry / `.desktop` file             |   [ ]   |    [ ]    |   [ ]   |    [ ]    |   [ ]    |    [ ]     |
| **7. Language Switch**: Switch `en` -> `vi` -> `zh-CN` -> `en`; verify tray & UI update live       |   [ ]   |    [ ]    |   [ ]   |    [ ]    |   [ ]    |    [ ]     |
| **8. Backup & Restore**: Export JSON, create DB backup, restore backup cleanly                     |   [ ]   |    [ ]    |   [ ]   |    [ ]    |   [ ]    |    [ ]     |
| **9. Uninstall**: Uninstall app cleanly; verify `userData` remains intact                          |   [ ]   |    [ ]    |   [ ]   |    [ ]    |   [ ]    |    [ ]     |

---

## 3. Release Candidate Sign-Off

- [ ] All 6 installers built and verified with `scripts/verify-arch.mjs` (`win-x64` built & verified; `win-arm64`, `mac-*`, `linux-deb` NOT VERIFIED locally — configured for CI runners)
- [x] `scripts/check-offline.mjs` reports 0 external URLs
- [x] Zero P0 (crash/data loss) or P1 (broken core feature) bugs open in automated suite
- [x] `CHANGELOG.md` updated with release version and date
- [x] `README.md` and `docs/25-USER-MANUAL.md` reviewed for accuracy
