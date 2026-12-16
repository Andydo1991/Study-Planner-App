# 20 — Developer Environment Setup

- **Purpose**: Provide exact, copy-pasteable setup steps for Windows 10/11, macOS (Intel & Apple Silicon), and Linux (Debian/Ubuntu) to build Study Planner and compile `better-sqlite3` native addons.
- **Audience**: Developers setting up a local workstation.
- **Prerequisites**: [04-FOLDER-STRUCTURE.md](04-FOLDER-STRUCTURE.md), [12-BUILD-PACKAGING-CI.md](12-BUILD-PACKAGING-CI.md)
- **Related Docs**: [21-IMPLEMENTATION-GUIDE.md](21-IMPLEMENTATION-GUIDE.md) · [26-TROUBLESHOOTING.md](26-TROUBLESHOOTING.md)

---

## 1. Required Tool Versions (All Platforms)

| Tool        | Required Version           | Purpose                                     |
| :---------- | :------------------------- | :------------------------------------------ |
| **Node.js** | `20.x LTS` (or `22.x LTS`) | Main process runtime & tooling              |
| **pnpm**    | `9.x` (`corepack enable`)  | Workspace package manager                   |
| **Git**     | `2.40+`                    | Version control                             |
| **Python**  | `3.10+`                    | Required by `node-gyp` for `better-sqlite3` |

---

## 2. Platform-Specific Toolchain Setup

### Windows 10 / 11 (x64 & arm64)

1. Install **Node.js 20 LTS** (`winget install OpenJS.NodeJS.LTS`).
2. Enable pnpm: `corepack enable` -> `corepack prepare pnpm@latest --activate`.
3. Install **Visual Studio Build Tools 2022** (`winget install Microsoft.VisualStudio.2022.BuildTools`):
   - Select workload: **"Desktop development with C++"**.
   - Under Individual Components, check **"MSVC v143 - VS 2022 C++ ARM64/ARM64EC build tools"** (required if building Windows `arm64` targets on an `x64` host).
4. Install **Python 3.11+** (`winget install Python.Python.3.11`).

### macOS (Intel x64 & Apple Silicon arm64)

1. Install Xcode Command Line Tools:
   ```bash
   xcode-select --install
   ```
2. Install Node 20 LTS (via `brew install node@20` or `nvm`) and enable pnpm (`corepack enable`).
3. Verify `lipo` and `python3` exist (both ship with Xcode CLT / macOS).

### Linux (Ubuntu / Debian x64)

1. Install Node 20 LTS, Python, C++ toolchain, and `.deb` packaging + runtime deps:
   ```bash
   sudo apt-get update
   sudo apt-get install -y build-essential python3 git dpkg fakeroot \
     libnotify4 libayatana-appindicator3-1 libxtst6 libnss3 libasound2
   ```
2. Enable pnpm: `corepack enable`.

---

## 3. Verification Commands

Run these after setup (once `package.json` exists in Milestone M0):

```bash
node -v        # Expect v20.x.x+
pnpm -v        # Expect 9.x.x
python3 --version  # (python --version on Windows)
git --version
```

---

## 4. Common Setup Errors & Fixes

| Error                         | Fix                                                                                                                             |
| :---------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| `gyp ERR! find VS` on Windows | Open Visual Studio Installer -> ensure "Desktop development with C++" and Windows 10/11 SDK are checked, then restart terminal. |
| `pnpm: command not found`     | Run `corepack enable` in an elevated/admin terminal or add npm global bin to `PATH`.                                            |
| `node-gyp` Python error       | Set `pnpm config set python /path/to/python3` (or `C:\Python311\python.exe`).                                                   |
