# 24 — Build & Release Guide

- **Purpose**: Step-by-step instructions to build, verify, and release every target installer locally and via GitHub Actions.
- **Audience**: Release engineers and maintainers.
- **Prerequisites**: [12-BUILD-PACKAGING-CI.md](12-BUILD-PACKAGING-CI.md), [20-DEV-ENVIRONMENT-SETUP.md](20-DEV-ENVIRONMENT-SETUP.md)
- **Related Docs**: [26-TROUBLESHOOTING.md](26-TROUBLESHOOTING.md) · [32-QA-CHECKLISTS.md](32-QA-CHECKLISTS.md)

---

## 1. Pre-Build Verification (Run Before Packaging)

```bash
pnpm lint
pnpm typecheck
pnpm check:boundaries
pnpm check:i18n
pnpm test
pnpm build
pnpm check:offline
```

---

## 2. Local Platform Builds

### Windows (`x64` and `arm64` NSIS `.exe`)

```powershell
# Windows x64
pnpm exec electron-builder --win nsis --x64
node scripts/verify-arch.mjs --target win-x64

# Windows arm64 (requires VS ARM64 C++ Build Tools)
$env:npm_config_arch = "arm64"
$env:npm_config_target_arch = "arm64"
pnpm exec electron-rebuild -f -w better-sqlite3 --arch=arm64
pnpm exec electron-builder --win nsis --arm64
node scripts/verify-arch.mjs --target win-arm64
```

### macOS (`x64`, `arm64`, and `universal` `.dmg`)

```bash
# Intel x64
pnpm exec electron-builder --mac dmg --x64
node scripts/verify-arch.mjs --target mac-x64

# Apple Silicon arm64
pnpm exec electron-builder --mac dmg --arm64
node scripts/verify-arch.mjs --target mac-arm64

# Universal (x64 + arm64)
pnpm exec electron-builder --mac dmg --universal
node scripts/verify-arch.mjs --target mac-universal
```

### Linux (`x64` `.deb` only)

```bash
pnpm exec electron-builder --linux deb --x64
node scripts/verify-arch.mjs --target linux-deb
dpkg-deb --info dist/study-planner_*_amd64.deb
```

---

## 3. Versioning & Release Process

1. Follow Semantic Versioning (`MAJOR.MINOR.PATCH`, e.g., `1.0.0`).
2. Update `CHANGELOG.md` and `package.json` version.
3. Commit and tag: `git tag -a v1.0.0 -m "Release v1.0.0"` -> `git push origin v1.0.0`.
4. GitHub Actions `release-build.yml` builds all 6 artifacts on native runners and attaches them to a Draft Release.
5. Complete [32-QA-CHECKLISTS.md](32-QA-CHECKLISTS.md) on the downloaded artifacts, then publish the release.
