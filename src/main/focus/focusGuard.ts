import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import type { BrowserWindow } from 'electron';
import {
  ALWAYS_ALLOWED_SYSTEM_PROCESSES,
  KNOWN_BROWSER_PROCESSES,
  evaluateFocusGuard,
  isBrowserProcess,
  isSystemProcess,
  normalizeAppIdentifier,
} from '../../core/focus/focusBlockerRules';
import type {
  FocusBlockedEventDto,
  FocusBlockerSettings,
  FocusGuardStatusDto,
  RunningAppDto,
} from '../../shared/types/dto';
import type { RotatingLogger } from '../logger/rotatingLogger';

export interface FocusGuardDeps {
  getConfig: () => FocusBlockerSettings;
  getMainWindow: () => BrowserWindow | null;
  onBlockedNotify: (ev: FocusBlockedEventDto) => void;
  onStatusChanged: (status: FocusGuardStatusDto) => void;
  logger: RotatingLogger;
}

interface RawForegroundSnapshot {
  hwnd?: number | string;
  pid: number;
  process?: string;
  className?: string;
  title?: string;
  url?: string;
}

const WINDOWS_BROWSER_LIST_CS = KNOWN_BROWSER_PROCESSES.map((b) => `"${b}"`).join(',');

const WINDOWS_WATCHER_PS = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'

$code = @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Automation;

public static class SpFocusGuard {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr hWnd, StringBuilder sb, int max);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr hWnd, StringBuilder sb, int max);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr hWnd, int nIndex);

    const int GWL_STYLE = -16;
    const int GWL_EXSTYLE = -20;
    const int WS_MINIMIZEBOX = 0x00020000;
    const int WS_EX_TOOLWINDOW = 0x00000080;

    static bool CanSafelyMinimize(IntPtr hWnd) {
        if (hWnd == IntPtr.Zero) return false;
        int style = GetWindowLong(hWnd, GWL_STYLE);
        int exStyle = GetWindowLong(hWnd, GWL_EXSTYLE);
        return (style & WS_MINIMIZEBOX) != 0 && (exStyle & WS_EX_TOOLWINDOW) == 0;
    }

    static readonly HashSet<string> Browsers = new HashSet<string>(StringComparer.OrdinalIgnoreCase) {
        ${WINDOWS_BROWSER_LIST_CS}
    };
    static readonly Dictionary<IntPtr, AutomationElement> UrlCache = new Dictionary<IntPtr, AutomationElement>();
    static volatile bool _running = true;

    static string Esc(string s) {
        if (string.IsNullOrEmpty(s)) return "";
        StringBuilder sb = new StringBuilder(s.Length + 8);
        for (int i = 0; i < s.Length; i++) {
            char c = s[i];
            if (c == '\\\\') sb.Append("\\\\\\\\");
            else if (c == '"') sb.Append("\\\\\\"");
            else if (c == '\\r') sb.Append("\\\\r");
            else if (c == '\\n') sb.Append("\\\\n");
            else if (c == '\\t') sb.Append("\\\\t");
            else if (c >= ' ') sb.Append(c);
        }
        return sb.ToString();
    }

    static string TryReadUrl(IntPtr hwnd) {
        AutomationElement cached;
        if (UrlCache.TryGetValue(hwnd, out cached)) {
            try {
                object patObj;
                if (cached.TryGetCurrentPattern(ValuePattern.Pattern, out patObj)) {
                    ValuePattern vp = (ValuePattern)patObj;
                    return vp.Current.Value ?? "";
                }
            } catch {
                UrlCache.Remove(hwnd);
            }
        }
        try {
            AutomationElement root = AutomationElement.FromHandle(hwnd);
            if (root == null) return "";
            Queue<KeyValuePair<AutomationElement, int>> q = new Queue<KeyValuePair<AutomationElement, int>>();
            q.Enqueue(new KeyValuePair<AutomationElement, int>(root, 0));
            AutomationElement fallback = null;
            int visited = 0;
            while (q.Count > 0 && visited < 120) {
                KeyValuePair<AutomationElement, int> item = q.Dequeue();
                AutomationElement el = item.Key;
                int depth = item.Value;
                visited++;
                ControlType ct = null;
                try { ct = el.Current.ControlType; } catch { continue; }
                if (ct == ControlType.Document) continue;
                if (ct == ControlType.Edit) {
                    string cls = "";
                    string aid = "";
                    try { cls = el.Current.ClassName ?? ""; aid = el.Current.AutomationId ?? ""; } catch {}
                    object patObj;
                    if (el.TryGetCurrentPattern(ValuePattern.Pattern, out patObj)) {
                        if (cls.IndexOf("Omnibox", StringComparison.OrdinalIgnoreCase) >= 0 ||
                            aid.IndexOf("urlbar", StringComparison.OrdinalIgnoreCase) >= 0 ||
                            aid.IndexOf("address", StringComparison.OrdinalIgnoreCase) >= 0) {
                            UrlCache[hwnd] = el;
                            return ((ValuePattern)patObj).Current.Value ?? "";
                        }
                        if (fallback == null) fallback = el;
                    }
                }
                if (depth < 7) {
                    try {
                        TreeWalker tw = TreeWalker.ControlViewWalker;
                        AutomationElement child = tw.GetFirstChild(el);
                        while (child != null) {
                            q.Enqueue(new KeyValuePair<AutomationElement, int>(child, depth + 1));
                            child = tw.GetNextSibling(child);
                        }
                    } catch {}
                }
            }
            if (fallback != null) {
                object patObj;
                if (fallback.TryGetCurrentPattern(ValuePattern.Pattern, out patObj)) {
                    UrlCache[hwnd] = fallback;
                    return ((ValuePattern)patObj).Current.Value ?? "";
                }
            }
        } catch {}
        return "";
    }

    static void ReadCommands() {
        try {
            while (_running) {
                string line = Console.In.ReadLine();
                if (line == null) { _running = false; break; }
                line = line.Trim();
                if (line == "QUIT") { _running = false; break; }
                if (line.StartsWith("DEFLECT ")) {
                    long hv;
                    if (long.TryParse(line.Substring(8).Trim(), out hv) && hv != 0) {
                        IntPtr target = new IntPtr(hv);
                        if (CanSafelyMinimize(target)) {
                            ShowWindow(target, 6);
                        }
                    }
                }
            }
        } catch {
            _running = false;
        }
    }

    public static void Run() {
        Thread reader = new Thread(ReadCommands);
        reader.IsBackground = true;
        reader.Start();
        StringBuilder clsSb = new StringBuilder(256);
        StringBuilder titleSb = new StringBuilder(512);
        while (_running) {
            try {
                IntPtr hwnd = GetForegroundWindow();
                if (hwnd != IntPtr.Zero) {
                    uint pid = 0;
                    GetWindowThreadProcessId(hwnd, out pid);
                    if (pid != 0) {
                        string procName = "";
                        try { procName = Process.GetProcessById((int)pid).ProcessName; } catch {}
                        clsSb.Length = 0;
                        GetClassName(hwnd, clsSb, clsSb.Capacity);
                        titleSb.Length = 0;
                        GetWindowText(hwnd, titleSb, titleSb.Capacity);
                        string url = "";
                        if (!string.IsNullOrEmpty(procName) && Browsers.Contains(procName)) {
                            url = TryReadUrl(hwnd);
                        }
                        string json = "{\\"hwnd\\":" + hwnd.ToInt64() +
                            ",\\"pid\\":" + pid +
                            ",\\"process\\":\\"" + Esc(procName) + "\\"" +
                            ",\\"className\\":\\"" + Esc(clsSb.ToString()) + "\\"" +
                            ",\\"title\\":\\"" + Esc(titleSb.ToString()) + "\\"" +
                            ",\\"url\\":\\"" + Esc(url) + "\\"}";
                        Console.WriteLine(json);
                    }
                }
            } catch {}
            Thread.Sleep(300);
        }
    }
}
'@

Add-Type -TypeDefinition $code -ReferencedAssemblies UIAutomationClient, UIAutomationTypes, WindowsBase
[SpFocusGuard]::Run()
`;

const WINDOWS_LIST_APPS_PS = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'SilentlyContinue'
$ProgressPreference = 'SilentlyContinue'
$items = Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -and $_.MainWindowTitle.Trim().Length -gt 0 } | ForEach-Object {
  [PSCustomObject]@{
    pid = $_.Id
    processName = $_.ProcessName
    windowTitle = $_.MainWindowTitle
  }
}
if ($null -eq $items) { '[]' } else { @($items) | ConvertTo-Json -Compress }
`;

function toEncodedPowerShell(script: string): string {
  return Buffer.from(script, 'utf16le').toString('base64');
}

function isPlatformSupported(): boolean {
  return process.platform === 'win32' || process.platform === 'darwin' || process.platform === 'linux';
}

export class FocusGuardManager {
  private active = false;
  private blockedCount = 0;
  private lastBlocked: FocusBlockedEventDto | null = null;
  private child: ChildProcessWithoutNullStreams | null = null;
  private pollTimer: NodeJS.Timeout | null = null;
  private alwaysOnTopTimer: NodeJS.Timeout | null = null;
  private pollInFlight = false;
  private lastDeflectKey = '';
  private lastDeflectMs = 0;
  private lastNotifyMs = 0;

  constructor(private readonly deps: FocusGuardDeps) {}

  getStatus(): FocusGuardStatusDto {
    return {
      active: this.active,
      supported: isPlatformSupported(),
      platform: process.platform,
      blockedCount: this.blockedCount,
      lastBlocked: this.lastBlocked,
    };
  }

  start(): FocusGuardStatusDto {
    if (!isPlatformSupported()) {
      return this.getStatus();
    }
    const cfg = this.deps.getConfig();
    if (!cfg.enabled) {
      return this.stop();
    }
    if (this.active) {
      return this.getStatus();
    }

    this.active = true;
    this.blockedCount = 0;
    this.lastBlocked = null;
    this.lastDeflectKey = '';
    this.lastDeflectMs = 0;
    this.lastNotifyMs = 0;

    if (process.platform === 'win32') {
      this.startWindowsWatcher();
    } else if (process.platform === 'darwin') {
      this.startUnixPolling(() => this.pollMacOs());
    } else if (process.platform === 'linux') {
      this.startUnixPolling(() => this.pollLinux());
    }

    this.deps.onStatusChanged(this.getStatus());
    return this.getStatus();
  }

  stop(forceKill = false): FocusGuardStatusDto {
    const wasActive = this.active;
    this.active = false;

    if (this.alwaysOnTopTimer) {
      clearTimeout(this.alwaysOnTopTimer);
      this.alwaysOnTopTimer = null;
    }
    const win = this.deps.getMainWindow();
    if (win && !win.isDestroyed()) {
      win.setAlwaysOnTop(false);
    }

    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }

    if (this.child) {
      const proc = this.child;
      this.child = null;
      try {
        proc.stdin.write('QUIT\n');
        proc.stdin.end();
      } catch {
        // Ignore closed pipe
      }
      if (forceKill) {
        if (!proc.killed) {
          try {
            proc.kill();
          } catch {
            // Ignore
          }
        }
      } else {
        setTimeout(() => {
          if (!proc.killed) {
            try {
              proc.kill();
            } catch {
              // Ignore
            }
          }
        }, 300);
      }
    }

    if (wasActive) {
      this.deps.onStatusChanged(this.getStatus());
    }
    return this.getStatus();
  }

  updateConfig(): void {
    const cfg = this.deps.getConfig();
    if (!cfg.enabled && this.active) {
      this.stop();
    }
  }

  private startWindowsWatcher(): void {
    try {
      const encoded = toEncodedPowerShell(WINDOWS_WATCHER_PS);
      const proc = spawn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
        { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] },
      );
      this.child = proc;

      const rl = createInterface({ input: proc.stdout });
      rl.on('line', (line) => {
        if (!this.active) return;
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) return;
        try {
          const snap = JSON.parse(trimmed) as RawForegroundSnapshot;
          this.handleSnapshot(snap, (hwnd) => {
            if (hwnd && this.child && !this.child.stdin.destroyed) {
              try {
                this.child.stdin.write(`DEFLECT ${hwnd}\n`);
              } catch {
                // Ignore write error on shutdown
              }
            }
          });
        } catch {
          // Ignore malformed line
        }
      });

      proc.stderr.on('data', (chunk: Buffer) => {
        const msg = chunk.toString('utf8').trim();
        if (msg) this.deps.logger.warn('focus-guard', `ps stderr: ${msg.slice(0, 300)}`);
      });

      proc.on('exit', () => {
        if (this.child === proc) {
          this.child = null;
        }
        if (this.active) {
          this.active = false;
          this.deps.onStatusChanged(this.getStatus());
        }
      });
    } catch (error) {
      this.active = false;
      this.deps.logger.error(
        'focus-guard',
        `Failed to start Windows focus watcher: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private startUnixPolling(pollFn: () => Promise<void>): void {
    this.pollTimer = setInterval(() => {
      if (!this.active || this.pollInFlight) return;
      this.pollInFlight = true;
      void pollFn().finally(() => {
        this.pollInFlight = false;
      });
    }, 500);
  }

  private async pollMacOs(): Promise<void> {
    const script =
      'tell application "System Events" to get {name, unix id} of first application process whose frontmost is true';
    try {
      const stdout = await execFileText('osascript', ['-e', script], 1200);
      const parts = stdout.trim().split(',');
      const appName = (parts[0] ?? '').trim();
      const pid = Number((parts[1] ?? '').trim()) || 0;
      if (!appName) return;

      let url = '';
      let title = appName;
      const lower = appName.toLowerCase();
      if (lower.includes('chrome')) {
        url = (
          await execFileText(
            'osascript',
            ['-e', 'tell application "Google Chrome" to get URL of active tab of front window'],
            800,
          ).catch(() => '')
        ).trim();
        title = (
          await execFileText(
            'osascript',
            ['-e', 'tell application "Google Chrome" to get title of active tab of front window'],
            800,
          ).catch(() => appName)
        ).trim();
      } else if (lower.includes('safari')) {
        url = (
          await execFileText(
            'osascript',
            ['-e', 'tell application "Safari" to get URL of current tab of front window'],
            800,
          ).catch(() => '')
        ).trim();
      }

      this.handleSnapshot({ pid, process: appName, title, url }, () => {
        void execFileText(
          'osascript',
          ['-e', `tell application "System Events" to set visible of process "${appName.replace(/"/g, '\\"')}" to false`],
          800,
        ).catch(() => undefined);
      });
    } catch {
      // Best-effort macOS polling (requires Accessibility permissions)
    }
  }

  private async pollLinux(): Promise<void> {
    try {
      const wid = (await execFileText('xdotool', ['getactivewindow'], 800)).trim();
      if (!wid) return;
      const pidStr = (await execFileText('xdotool', ['getwindowpid', wid], 800)).trim();
      const pid = Number(pidStr) || 0;
      if (!pid) return;
      let procName = '';
      try {
        procName = readFileSync(`/proc/${pid}/comm`, 'utf8').trim();
      } catch {
        return;
      }
      const title = (await execFileText('xdotool', ['getwindowname', wid], 800).catch(() => '')).trim();
      this.handleSnapshot({ hwnd: wid, pid, process: procName, title, url: '' }, () => {
        void execFileText('xdotool', ['windowminimize', wid], 800).catch(() => undefined);
      });
    } catch {
      // Best-effort Linux X11 polling (requires xdotool)
    }
  }

  private handleSnapshot(
    raw: RawForegroundSnapshot,
    deflectFn: (hwnd?: number | string) => void,
  ): void {
    const config = this.deps.getConfig();
    if (!config.enabled) {
      this.stop();
      return;
    }
    const processName = (raw.process ?? '').trim();
    const title = (raw.title ?? '').trim();
    const url = (raw.url ?? '').trim();

    const decision = evaluateFocusGuard(
      {
        hwnd: raw.hwnd,
        pid: raw.pid,
        processName,
        className: raw.className,
        title,
        url,
      },
      config,
      { selfPid: process.pid },
    );

    if (decision.action !== 'block') return;

    const now = Date.now();
    const deflectKey = `${String(raw.hwnd ?? raw.pid)}:${decision.target}`;
    if (deflectKey === this.lastDeflectKey && now - this.lastDeflectMs < 700) {
      return;
    }
    this.lastDeflectKey = deflectKey;
    this.lastDeflectMs = now;

    deflectFn(raw.hwnd);
    this.bringMainWindowToFront();

    const event: FocusBlockedEventDto = {
      kind: decision.kind,
      target: decision.target,
      processName: normalizeAppIdentifier(processName) || processName,
      url: url || null,
      title,
      atIso: new Date(now).toISOString(),
    };
    this.blockedCount += 1;
    this.lastBlocked = event;
    this.deps.onStatusChanged(this.getStatus());

    if (config.showBlockNotification && now - this.lastNotifyMs >= 4000) {
      this.lastNotifyMs = now;
      this.deps.onBlockedNotify(event);
    }
  }

  private bringMainWindowToFront(): void {
    const win = this.deps.getMainWindow();
    if (!win || win.isDestroyed()) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.setAlwaysOnTop(true);
    win.focus();
    if (this.alwaysOnTopTimer) {
      clearTimeout(this.alwaysOnTopTimer);
    }
    this.alwaysOnTopTimer = setTimeout(() => {
      this.alwaysOnTopTimer = null;
      if (!win.isDestroyed()) {
        win.setAlwaysOnTop(false);
      }
    }, 150);
  }

  async listRunningApps(): Promise<RunningAppDto[]> {
    if (process.platform === 'win32') {
      try {
        const encoded = toEncodedPowerShell(WINDOWS_LIST_APPS_PS);
        const stdout = await execFileText(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
          4000,
        );
        const trimmed = stdout.trim();
        if (!trimmed) return [];
        const parsed = JSON.parse(trimmed) as Array<{
          pid?: number;
          processName?: string;
          windowTitle?: string;
        }>;
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        return dedupeRunningApps(rows);
      } catch (error) {
        this.deps.logger.warn(
          'focus-guard',
          `listRunningApps failed: ${error instanceof Error ? error.message : String(error)}`,
        );
        return [];
      }
    }

    if (process.platform === 'darwin') {
      try {
        const stdout = await execFileText(
          'osascript',
          ['-e', 'tell application "System Events" to get name of every application process whose background only is false'],
          2000,
        );
        const rows = stdout
          .split(',')
          .map((n) => n.trim())
          .filter(Boolean)
          .map((name) => ({ processName: name, windowTitle: name }));
        return dedupeRunningApps(rows);
      } catch {
        return [];
      }
    }

    return [];
  }
}

function dedupeRunningApps(
  rows: Array<{ pid?: number; processName?: string; windowTitle?: string }>,
): RunningAppDto[] {
  const seen = new Set<string>();
  const out: RunningAppDto[] = [];
  for (const row of rows) {
    if (row.pid !== undefined && row.pid === process.pid) continue;
    const rawName = (row.processName ?? '').trim();
    const norm = normalizeAppIdentifier(rawName);
    if (!norm || seen.has(norm)) continue;
    if (
      isSystemProcess(norm) ||
      (ALWAYS_ALLOWED_SYSTEM_PROCESSES as readonly string[]).includes(norm)
    ) {
      continue;
    }
    seen.add(norm);
    out.push({
      processName: norm,
      displayName: rawName,
      windowTitle: (row.windowTitle ?? '').trim(),
      isBrowser: isBrowserProcess(norm),
    });
  }
  return out.sort((a, b) => a.displayName.localeCompare(b.displayName));
}

function execFileText(file: string, args: string[], timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      file,
      args,
      { windowsHide: true, timeout: timeoutMs, maxBuffer: 1024 * 1024 },
      (err, stdout) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(String(stdout ?? ''));
      },
    );
  });
}
