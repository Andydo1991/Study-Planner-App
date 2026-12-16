# 34 — Open Questions

- **Purpose**: Track ambiguous requirements or platform-specific unknowns with recommended defaults and whether they block implementation.
- **Audience**: Project lead and developers.
- **Prerequisites**: [02-REQUIREMENTS.md](02-REQUIREMENTS.md), [33-RISKS-AND-DECISIONS.md](33-RISKS-AND-DECISIONS.md)
- **Related Docs**: [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md)

---

| ID        | Category              | Question                                                                                                                                          | Recommended Default                                                                                 |             Blocks Implementation?              |
| :-------- | :-------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------- | :---------------------------------------------: |
| **OQ-01** | Packaging (Win arm64) | Does the GitHub Actions `windows-latest` runner have VS ARM64 C++ Build Tools preinstalled, or do we need a setup step / `windows-11-arm` runner? | Test `windows-latest` with `choco`/`vswhere` in M7; fallback to `windows-11-arm` if available.      | **No** (blocks only M7 Win arm64 CI, not M0–M6) |
| **OQ-02** | Electron Version      | Which exact Electron major version is latest stable supporting Windows 10 at M0 start?                                                            | Pin latest Electron 33.x/34.x LTS-compatible with Win 10 at M0 `pnpm install`.                      |         **No** (resolved in `T-M0-01`)          |
| **OQ-03** | IB Grades             | Should predicted total `/45` strictly require exactly 6 active subjects, or show partial `/ (6*N + 3)` when `< 6` subjects exist?                 | Show `(sum + bonus) / 45` with a clear badge indicating `N/6 subjects entered`.                     |                     **No**                      |
| **OQ-04** | CAS Hours             | Is there a target hour threshold per CAS strand (e.g., 50h each = 150h total) to display on the progress bar?                                     | Make target hours optional/configurable in Settings (default `50` per strand as visual guide only). |                     **No**                      |
| **OQ-05** | Notifications (Win)   | Do unsigned Windows Electron `Notification` action buttons render on Win 11 without an MSIX/signed AppID?                                         | Assume click-to-open works everywhere; treat inline toast buttons as best-effort on macOS/Linux.    |                     **No**                      |
| **OQ-06** | Google Stitch UI      | When will the final Google Stitch UI assets/designs arrive?                                                                                       | Build M0–M8 with the minimal replaceable UI (`11-UI-LAYER-AND-THEMING.md`); swap UI post-M8.        |                     **No**                      |
