import {
  SUGGESTED_DISTRACTION_SITES,
  SUGGESTED_STUDY_SITES,
  normalizeAppIdentifier,
  normalizeSiteRule,
} from '../../shared/focus/focusBlockerShared';
import type { FocusBlockerSettings } from '../../shared/types/dto';

export {
  SUGGESTED_DISTRACTION_SITES,
  SUGGESTED_STUDY_SITES,
  normalizeAppIdentifier,
  normalizeSiteRule,
};

export interface ForegroundWindowSnapshot {
  hwnd?: number | string | undefined;
  pid: number;
  processName: string;
  className?: string | undefined;
  title: string;
  url?: string | null | undefined;
}

export interface EvaluateFocusGuardOptions {
  selfPid?: number | undefined;
  selfProcessNames?: string[] | undefined;
}

export type FocusGuardDecision =
  | { action: 'allow'; reason: 'disabled' | 'self' | 'system' | 'app_allowed' | 'web_allowed' }
  | {
      action: 'block';
      reason: 'app_blocked' | 'web_blocked';
      kind: 'app' | 'website';
      target: string;
    };

export const KNOWN_BROWSER_PROCESSES = [
  'chrome',
  'msedge',
  'firefox',
  'brave',
  'opera',
  'vivaldi',
  'arc',
  'waterfox',
  'zen',
  'chromium',
  'google chrome',
  'google chrome canary',
  'safari',
  'safari technology preview',
  'brave browser',
  'microsoft edge',
  'zen browser',
  'firefox developer edition',
  'firefox nightly',
  'orion',
  'coccoc',
  'cốc cốc',
  'thorium',
  'dia',
  'comet',
  'sigmaos',
] as const;

export const ALWAYS_ALLOWED_SYSTEM_PROCESSES = [
  'shellexperiencehost',
  'startmenuexperiencehost',
  'searchhost',
  'searchapp',
  'lockapp',
  'logonui',
  'credentialuibroker',
  'consent',
  'taskmgr',
  'screenclippinghost',
  'snippingtool',
  'textinputhost',
  'ctfmon',
  'unikeynt',
  'evkey64',
  'evkey32',
  'chsime',
  'chtime',
  'dwm',
  'sihost',
  'shellhost',
  'pickerhost',
  'study planner',
  'study-planner',
  'electron',
  'loginwindow',
  'spotlight',
  'control center',
  'notification center',
  'dock',
  'systemuiserver',
  'screensaverengine',
  'universalcontrol',
  'userauthenticationagent',
  'securityagent',
  'coreautha',
  'openkey',
  'evkey',
  'unikey',
] as const;

const APP_ALIAS_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  ['chrome', 'google chrome'],
  ['chrome canary', 'google chrome canary'],
  ['msedge', 'edge', 'microsoft edge'],
  ['brave', 'brave browser'],
  ['code', 'visual studio code', 'vscode'],
  ['zen', 'zen browser'],
  ['firefox', 'firefox developer edition', 'firefox nightly'],
  ['coccoc', 'cốc cốc'],
  ['safari', 'safari technology preview'],
];

export interface MacFrontAppInfo {
  name: string;
  pid: number;
  bundleId: string;
}

export interface MacRunningAppInfo {
  processName: string;
  pid: number;
  bundleId: string;
  windowTitle: string;
}

export function parseMacFrontAppInfo(stdout: string): MacFrontAppInfo | null {
  const name = /"LSDisplayName"\s*=\s*"([^"]*)"/.exec(stdout)?.[1]?.trim() ?? '';
  if (!name) return null;
  const pidStr = /"pid"\s*=\s*(\d+)/.exec(stdout)?.[1] ?? '';
  const pid = Number(pidStr) || 0;
  const bundleId = /"CFBundleIdentifier"\s*=\s*"([^"]*)"/.exec(stdout)?.[1]?.trim() ?? '';
  return { name, pid, bundleId };
}

export function parseMacRunningApps(stdout: string): MacRunningAppInfo[] {
  if (!stdout.trim()) return [];
  const blocks = stdout.split(/\r?\n(?=\s*\d+\)\s)/);
  const out: MacRunningAppInfo[] = [];
  for (const block of blocks) {
    if (!/\btype="Foreground"/.test(block)) continue;
    const name = /^\s*\d+\)\s+"([^"]+)"/.exec(block)?.[1]?.trim() ?? '';
    if (!name) continue;
    const pidStr = /\bpid\s*=\s*(\d+)/.exec(block)?.[1] ?? '';
    const pid = Number(pidStr) || 0;
    const bundleId = /\bbundleID="([^"]*)"/.exec(block)?.[1]?.trim() ?? '';
    out.push({ processName: name, pid, bundleId, windowTitle: name });
  }
  return out;
}

export const SHELL_WINDOW_CLASSES = [
  'shell_traywnd',
  'shell_secondarytraywnd',
  'progman',
  'workerw',
  'notifyiconoverflowwindow',
  'multitaskingviewframe',
  'tasklistthumbnailwnd',
  'taskswitcherwnd',
  'taskswitcheroverlaywnd',
  'xamlexplorerhostislandwindow',
  'shell_inputswitchtoplevelwindow',
  'toplevelwindowforoverflowxamlisland',
  'windows.ui.core.corewindow',
  'foregroundstaging',
] as const;

export function extractUrlParts(rawUrl: string): { host: string; path: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Ignore internal browser pages such as chrome://newtab, about:blank, edge://settings
  if (
    /^(about|chrome|edge|brave|firefox|vivaldi|opera|moz-extension|chrome-extension|view-source|file|data|blob):/i.test(
      trimmed,
    )
  ) {
    return null;
  }

  const normalized = normalizeSiteRule(trimmed);
  if (!normalized) return null;

  const slashIdx = normalized.indexOf('/');
  if (slashIdx === -1) {
    return { host: normalized, path: '' };
  }
  return {
    host: normalized.slice(0, slashIdx),
    path: normalized.slice(slashIdx),
  };
}

export function siteMatchesRule(
  parts: { host: string; path: string },
  normalizedRule: string,
): boolean {
  const rule = normalizeSiteRule(normalizedRule);
  if (!rule) return false;

  const slashIdx = rule.indexOf('/');
  const ruleHost = slashIdx === -1 ? rule : rule.slice(0, slashIdx);
  const rulePath = slashIdx === -1 ? '' : rule.slice(slashIdx);

  const hostMatches = parts.host === ruleHost || parts.host.endsWith(`.${ruleHost}`);
  if (!hostMatches) return false;

  if (!rulePath) return true;
  if (!parts.path) return false;

  return parts.path === rulePath || parts.path.startsWith(`${rulePath}/`);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function titleMatchesSiteRule(title: string, normalizedRule: string): boolean {
  const lowerTitle = title.trim().toLowerCase();
  const rule = normalizeSiteRule(normalizedRule);
  if (!lowerTitle || !rule) return false;

  const ruleHost = rule.split('/')[0] ?? rule;
  const hostRe = new RegExp(`(^|[^a-z0-9])${escapeRegExp(ruleHost)}([^a-z0-9]|$)`, 'i');
  if (hostRe.test(lowerTitle)) return true;

  const segments = ruleHost.split('.').filter(Boolean);
  const stem = segments.length >= 2 ? segments[segments.length - 2] ?? '' : segments[0] ?? '';
  if (stem.length < 3) return false;

  const stemRe = new RegExp(`(^|[^a-z0-9])${escapeRegExp(stem)}([^a-z0-9]|$)`, 'i');
  return stemRe.test(lowerTitle);
}

export function isBrowserProcess(processName: string): boolean {
  const normalized = normalizeAppIdentifier(processName);
  return (KNOWN_BROWSER_PROCESSES as readonly string[]).includes(normalized);
}

export function isSystemProcess(processName: string): boolean {
  const normalized = normalizeAppIdentifier(processName);
  return (ALWAYS_ALLOWED_SYSTEM_PROCESSES as readonly string[]).includes(normalized);
}

function expandAppAliases(normalized: string): Set<string> {
  const out = new Set<string>([normalized]);
  for (const group of APP_ALIAS_GROUPS) {
    if (group.includes(normalized)) {
      for (const alias of group) out.add(alias);
    }
  }
  return out;
}

function matchesAppList(processName: string, list: string[]): boolean {
  const normalized = normalizeAppIdentifier(processName);
  if (!normalized) return false;
  const candidates = expandAppAliases(normalized);
  return list.some((entry) => {
    const normEntry = normalizeAppIdentifier(entry);
    return normEntry !== '' && candidates.has(normEntry);
  });
}

function evaluateWebsiteAgainstRules(
  snapshot: ForegroundWindowSnapshot,
  rules: string[],
  mode: 'allowlist' | 'blocklist',
): { matched: boolean; target: string } {
  const cleanRules = rules.map(normalizeSiteRule).filter(Boolean);
  const urlStr = (snapshot.url ?? '').trim();
  const urlParts = urlStr ? extractUrlParts(urlStr) : null;

  if (urlParts) {
    const matched = cleanRules.some((rule) => siteMatchesRule(urlParts, rule));
    return { matched, target: urlParts.host };
  }

  // If URL is an explicit internal browser page (e.g. newtab / settings), treat as safe when non-empty
  if (urlStr && !urlParts) {
    return { matched: mode === 'allowlist', target: normalizeAppIdentifier(snapshot.processName) };
  }

  // Fallback to window title when URL could not be extracted
  const matched = cleanRules.some((rule) => titleMatchesSiteRule(snapshot.title, rule));
  return { matched, target: snapshot.title.trim() || normalizeAppIdentifier(snapshot.processName) };
}

export function evaluateFocusGuard(
  snapshot: ForegroundWindowSnapshot,
  config: FocusBlockerSettings,
  options: EvaluateFocusGuardOptions = {},
): FocusGuardDecision {
  if (!config.enabled) {
    return { action: 'allow', reason: 'disabled' };
  }

  if (options.selfPid !== undefined && snapshot.pid === options.selfPid) {
    return { action: 'allow', reason: 'self' };
  }

  const processNorm = normalizeAppIdentifier(snapshot.processName);
  if (!processNorm) {
    return { action: 'allow', reason: 'system' };
  }

  const selfNames = (options.selfProcessNames ?? []).map(normalizeAppIdentifier).filter(Boolean);
  if (selfNames.includes(processNorm)) {
    return { action: 'allow', reason: 'self' };
  }

  if (isSystemProcess(processNorm)) {
    return { action: 'allow', reason: 'system' };
  }

  const classLower = (snapshot.className ?? '').trim().toLowerCase();
  if ((SHELL_WINDOW_CLASSES as readonly string[]).includes(classLower)) {
    return { action: 'allow', reason: 'system' };
  }
  if (processNorm === 'explorer' && classLower !== 'cabinetwclass') {
    return { action: 'allow', reason: 'system' };
  }

  if (isBrowserProcess(processNorm)) {
    if (config.appMode === 'blocklist' && matchesAppList(processNorm, config.blockedApps)) {
      return { action: 'block', reason: 'app_blocked', kind: 'app', target: processNorm };
    }

    if (config.webMode === 'allowlist') {
      const cleanAllowed = config.allowedSites.map(normalizeSiteRule).filter(Boolean);
      if (cleanAllowed.length === 0) {
        const parts = snapshot.url ? extractUrlParts(snapshot.url) : null;
        return {
          action: 'block',
          reason: 'web_blocked',
          kind: 'website',
          target: parts?.host ?? processNorm,
        };
      }
      const evalRes = evaluateWebsiteAgainstRules(snapshot, cleanAllowed, 'allowlist');
      return evalRes.matched
        ? { action: 'allow', reason: 'web_allowed' }
        : { action: 'block', reason: 'web_blocked', kind: 'website', target: evalRes.target };
    }

    if (config.webMode === 'blocklist') {
      if (config.appMode === 'allowlist' && !matchesAppList(processNorm, config.allowedApps)) {
        return { action: 'block', reason: 'app_blocked', kind: 'app', target: processNorm };
      }
      const evalRes = evaluateWebsiteAgainstRules(snapshot, config.blockedSites, 'blocklist');
      return evalRes.matched
        ? { action: 'block', reason: 'web_blocked', kind: 'website', target: evalRes.target }
        : { action: 'allow', reason: 'web_allowed' };
    }
  }

  if (config.appMode === 'allowlist') {
    return matchesAppList(processNorm, config.allowedApps)
      ? { action: 'allow', reason: 'app_allowed' }
      : { action: 'block', reason: 'app_blocked', kind: 'app', target: processNorm };
  }

  if (config.appMode === 'blocklist') {
    return matchesAppList(processNorm, config.blockedApps)
      ? { action: 'block', reason: 'app_blocked', kind: 'app', target: processNorm }
      : { action: 'allow', reason: 'app_allowed' };
  }

  return { action: 'allow', reason: 'app_allowed' };
}
