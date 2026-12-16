# 12 — Build, Packaging, & CI Strategy

- **Purpose**: Specify the `electron-builder` targets, artifact naming, `better-sqlite3` native module risks and solutions (Windows arm64 & macOS universal), post-build architecture verification, CI matrix, and unsigned release placeholders.
- **Audience**: Build/release engineers and developers.
- **Prerequisites**: [02-REQUIREMENTS.md](02-REQUIREMENTS.md), [04-FOLDER-STRUCTURE.md](04-FOLDER-STRUCTURE.md)
- **Related Docs**: [20-DEV-ENVIRONMENT-SETUP.md](20-DEV-ENVIRONMENT-SETUP.md) · [24-BUILD-AND-RELEASE-GUIDE.md](24-BUILD-AND-RELEASE-GUIDE.md) · [33-RISKS-AND-DECISIONS.md](33-RISKS-AND-DECISIONS.md)

---

## 1. Target Matrix & Output Artifacts

| OS                | Architecture              | Format      | Output Filename Pattern                      |
| :---------------- | :------------------------ | :---------- | :------------------------------------------- |
| **Windows 10/11** | `x64`                     | NSIS `.exe` | `Study-Planner-${version}-win-x64.exe`       |
| **Windows 10/11** | `arm64`                   | NSIS `.exe` | `Study-Planner-${version}-win-arm64.exe`     |
| **macOS**         | `x64` (Intel)             | `.dmg`      | `Study-Planner-${version}-mac-x64.dmg`       |
| **macOS**         | `arm64` (Apple Silicon)   | `.dmg`      | `Study-Planner-${version}-mac-arm64.dmg`     |
| **macOS**         | `universal` (x64 + arm64) | `.dmg`      | `Study-Planner-${version}-mac-universal.dmg` |
| **Linux**         | `x64`                     | `.deb` only | `study-planner_${version}_amd64.deb`         |

> [!IMPORTANT]
> No AppImage, snap, or rpm targets on Linux. Windows produces two separate NSIS installers (`x64` and `arm64`).

---

## 2. Native Module Risk & Chosen Solution (`better-sqlite3`)

`better-sqlite3` is a C++ native Node addon (`.node` binary) compiled against Electron's Node ABI (`NODE_MODULE_VERSION`).

### Risk 1: Windows `arm64` Cross-Compilation

- **Risk**: Standard `windows-latest` GitHub Actions runners are `x64`. `electron-rebuild` or `prebuild-install` may silently download an `x64` `better_sqlite3.node` into an `arm64` package unless explicitly targeted.
- **Chosen Solution**:
  1. Pass `--arch=arm64` and `npm_config_arch=arm64` (plus `npm_config_target_arch=arm64`) when rebuilding `better-sqlite3` for Windows arm64, using Visual Studio Build Tools with **ARM64 C++ build tools** installed (or `windows-11-arm` runner if available).
  2. Set `asarUnpack: ["**/better-sqlite3/**"]` in `electron-builder` config so the native `.node` file is unpacked cleanly.
  3. Run `scripts/verify-arch.mjs` post-build to inspect the PE header (`0xAA64` = ARM64, `0x8664` = x64) of both `Study Planner.exe` and `better_sqlite3.node`.

### Risk 2: macOS `universal` Build (`@electron/universal`)

- **Risk**: `electron-builder --mac --universal` uses `@electron/universal`, which fails if a native `.node` binary is single-arch in both slices or differs in unexpected paths, or if `x64ArchFiles` is misconfigured.
- **Chosen Solution (Primary)**:
  1. Build `x64` and `arm64` native binaries cleanly, configure `asarUnpack: ["**/better-sqlite3/**"]`, and set `x64ArchFiles: "**/better_sqlite3.node"` only if needed—better yet, ensure both `x64` and `arm64` `better_sqlite3.node` exist so `@electron/universal` merges them via `lipo` into a fat Mach-O binary.
- **Fallback Solution**:
  - If `@electron/universal` fails in CI, build `mac-x64` and `mac-arm64` `.app` bundles separately, merge the `.node` binary with `lipo -create -output ...`, and invoke `@electron/universal` `makeUniversalApp()` directly in a build script before packaging the `.dmg`.

---

## 3. Linux `.deb` Dependencies

In `electron-builder.yml` under top-level `deb.depends`:

- `libnotify4` (native notifications)
- `libayatana-appindicator3-1` (system tray / AppIndicator support where available)
- `libxtst6`, `libnss3`, `libasound2` (standard Electron runtime deps)

---

## 4. Post-Build Verification Scripts (`scripts/`)

| Script                  | Purpose                                                                                                                    | Failure Condition                                                        |
| :---------------------- | :------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| `verify-arch.mjs`       | Reads PE header (Win), `file`/`lipo -archs` (macOS), ELF header (Linux) on unpacked `better_sqlite3.node` and main binary. | Binary architecture does not match target (`arm64`, `x64`, `universal`). |
| `check-i18n-parity.mjs` | Compares all keys & interpolation params across `en`, `vi`, `zh-CN`.                                                       | Missing/extra key or mismatched `{{param}}`.                             |
| `check-offline.mjs`     | Scans built `dist/` bundle for `http://`, `https://`, CDN URLs, or `autoUpdater`.                                          | Any unauthorized external URL found.                                     |
| `check-boundaries.mjs`  | Verifies `src/core/` has zero imports from `electron`, `react`, `better-sqlite3`.                                          | Forbidden import detected.                                               |

---

## 5. GitHub Actions CI Matrix

| Workflow            | Trigger                             | Runner(s)                                                                                                                          | Jobs                                                                                   |
| :------------------ | :---------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------- |
| `ci-verify.yml`     | PR & push to `main`                 | `ubuntu-latest`                                                                                                                    | `pnpm lint`, `pnpm typecheck`, `pnpm check:i18n`, `pnpm check:boundaries`, `pnpm test` |
| `release-build.yml` | Git tag `v*.*.*` or manual dispatch | `windows-latest` (`win-x64`, `win-arm64`), `macos-latest` (`mac-x64`, `mac-arm64`, `mac-universal`), `ubuntu-latest` (`linux-deb`) | Build + `verify-arch` + `check-offline` + upload artifacts to Draft GitHub Release     |

---

## 6. Code Signing & Notarization Placeholders

Code signing is **not required** for the initial release. Keep these placeholders ready:

- **Windows**: `CSC_LINK`, `CSC_KEY_PASSWORD` env vars (left unset); `win.signAndEditExecutable: true` disabled when unsigned.
- **macOS**: `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`; `build/entitlements/entitlements.mac.plist` stored as a ready template; `hardenedRuntime: false` until signed.
