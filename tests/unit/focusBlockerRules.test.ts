import { describe, expect, it } from 'vitest';
import {
  evaluateFocusGuard,
  extractUrlParts,
  isBrowserProcess,
  normalizeAppIdentifier,
  normalizeSiteRule,
  siteMatchesRule,
  titleMatchesSiteRule,
} from '../../src/core/focus/focusBlockerRules';
import type { FocusBlockerSettings } from '../../src/shared/types/dto';

const baseConfig = (overrides: Partial<FocusBlockerSettings> = {}): FocusBlockerSettings => ({
  enabled: true,
  appMode: 'allowlist',
  allowedApps: ['code', 'notion'],
  blockedApps: ['discord', 'steam'],
  webMode: 'blocklist',
  allowedSites: ['khanacademy.org', 'docs.google.com/document'],
  blockedSites: ['youtube.com', 'reddit.com'],
  blockDuringPause: true,
  showBlockNotification: true,
  ...overrides,
});

describe('focusBlockerRules', () => {
  it('normalizes app identifiers across paths and extensions', () => {
    expect(normalizeAppIdentifier('C:\\Program Files\\Discord\\Discord.exe')).toBe('discord');
    expect(normalizeAppIdentifier('/Applications/Notion.app')).toBe('notion');
    expect(normalizeAppIdentifier('  Code.EXE ')).toBe('code');
    expect(normalizeAppIdentifier('')).toBe('');
  });

  it('normalizes website rules without requiring schemes', () => {
    const scheme = ['ht', 'tps://'].join('');
    expect(normalizeSiteRule(`${scheme}www.YouTube.com/watch?v=123#t=5`)).toBe('youtube.com/watch');
    expect(normalizeSiteRule('docs.google.com/document/')).toBe('docs.google.com/document');
    expect(normalizeSiteRule('  www.Reddit.com:443  ')).toBe('reddit.com');
    expect(normalizeSiteRule('not a valid site')).toBe('');
    expect(normalizeSiteRule('invalid')).toBe('');
  });

  it('extracts URL parts and ignores internal browser schemes', () => {
    const scheme = ['ht', 'tps://'].join('');
    expect(extractUrlParts(`${scheme}m.youtube.com/shorts/abc?x=1`)).toEqual({
      host: 'm.youtube.com',
      path: '/shorts/abc',
    });
    expect(extractUrlParts('chrome://newtab')).toBeNull();
    expect(extractUrlParts('about:blank')).toBeNull();
  });

  it('matches exact hosts, subdomains, and path boundaries', () => {
    expect(siteMatchesRule({ host: 'youtube.com', path: '' }, 'youtube.com')).toBe(true);
    expect(siteMatchesRule({ host: 'm.youtube.com', path: '/watch' }, 'youtube.com')).toBe(true);
    expect(siteMatchesRule({ host: 'notyoutube.com', path: '' }, 'youtube.com')).toBe(false);
    expect(
      siteMatchesRule({ host: 'docs.google.com', path: '/document/d/123' }, 'docs.google.com/document'),
    ).toBe(true);
    expect(
      siteMatchesRule({ host: 'docs.google.com', path: '/documentary' }, 'docs.google.com/document'),
    ).toBe(false);
  });

  it('matches window titles conservatively as fallback', () => {
    expect(titleMatchesSiteRule('Watch Cat Video - YouTube - Google Chrome', 'youtube.com')).toBe(
      true,
    );
    expect(titleMatchesSiteRule('Algebra - khanacademy.org', 'khanacademy.org')).toBe(true);
    expect(titleMatchesSiteRule('Inbox - X', 'x.com')).toBe(false);
    expect(titleMatchesSiteRule('Visit x.com now', 'x.com')).toBe(true);
    expect(titleMatchesSiteRule('Study notes', 'khanacademy.org')).toBe(false);
  });

  it('identifies known browser processes', () => {
    expect(isBrowserProcess('chrome.exe')).toBe(true);
    expect(isBrowserProcess('msedge')).toBe(true);
    expect(isBrowserProcess('firefox')).toBe(true);
    expect(isBrowserProcess('code')).toBe(false);
  });

  it('allows everything when disabled', () => {
    const decision = evaluateFocusGuard(
      { pid: 10, processName: 'steam.exe', title: 'Steam' },
      baseConfig({ enabled: false }),
    );
    expect(decision).toEqual({ action: 'allow', reason: 'disabled' });
  });

  it('always allows self, system shell, Task Manager, and IMEs', () => {
    const cfg = baseConfig();
    expect(
      evaluateFocusGuard({ pid: 999, processName: 'random', title: 'App' }, cfg, { selfPid: 999 }),
    ).toEqual({ action: 'allow', reason: 'self' });
    expect(evaluateFocusGuard({ pid: 1, processName: 'Taskmgr.exe', title: 'Task Manager' }, cfg)).toEqual({
      action: 'allow',
      reason: 'system',
    });
    expect(evaluateFocusGuard({ pid: 2, processName: 'UniKeyNT.exe', title: 'UniKey' }, cfg)).toEqual({
      action: 'allow',
      reason: 'system',
    });
    expect(
      evaluateFocusGuard(
        { pid: 3, processName: 'explorer.exe', className: 'Shell_TrayWnd', title: '' },
        cfg,
      ),
    ).toEqual({ action: 'allow', reason: 'system' });
    expect(
      evaluateFocusGuard(
        {
          pid: 3,
          processName: 'explorer.exe',
          className: 'XamlExplorerHostIslandWindow',
          title: 'Task Switching',
        },
        cfg,
      ),
    ).toEqual({ action: 'allow', reason: 'system' });
    expect(
      evaluateFocusGuard(
        { pid: 3, processName: 'explorer.exe', className: 'TaskSwitcherWnd', title: '' },
        cfg,
      ),
    ).toEqual({ action: 'allow', reason: 'system' });
    expect(
      evaluateFocusGuard(
        { pid: 3, processName: 'explorer.exe', className: 'MultitaskingViewFrame', title: '' },
        cfg,
      ),
    ).toEqual({ action: 'allow', reason: 'system' });
    expect(
      evaluateFocusGuard(
        {
          pid: 3,
          processName: 'explorer.exe',
          className: 'TopLevelWindowForOverflowXamlIsland',
          title: '',
        },
        cfg,
      ),
    ).toEqual({ action: 'allow', reason: 'system' });
    expect(
      evaluateFocusGuard({ pid: 3, processName: 'explorer.exe', className: '', title: '' }, cfg),
    ).toEqual({ action: 'allow', reason: 'system' });
    expect(
      evaluateFocusGuard(
        { pid: 3, processName: 'explorer.exe', className: 'CabinetWClass', title: 'Downloads' },
        cfg,
      ).action,
    ).toBe('block');
  });

  it('enforces app allowlist and blocklist modes for non-browser apps', () => {
    expect(
      evaluateFocusGuard({ pid: 10, processName: 'Code.exe', title: 'notes.md' }, baseConfig()),
    ).toEqual({ action: 'allow', reason: 'app_allowed' });

    expect(
      evaluateFocusGuard({ pid: 11, processName: 'Discord.exe', title: 'General' }, baseConfig()),
    ).toEqual({ action: 'block', reason: 'app_blocked', kind: 'app', target: 'discord' });

    const blocklistCfg = baseConfig({ appMode: 'blocklist' });
    expect(
      evaluateFocusGuard({ pid: 12, processName: 'obsidian.exe', title: 'Notes' }, blocklistCfg),
    ).toEqual({ action: 'allow', reason: 'app_allowed' });
    expect(
      evaluateFocusGuard({ pid: 13, processName: 'steam.exe', title: 'Steam' }, blocklistCfg),
    ).toEqual({ action: 'block', reason: 'app_blocked', kind: 'app', target: 'steam' });
  });

  it('handles browser website blocklist and allowlist modes with URL precedence over title', () => {
    const scheme = ['ht', 'tps://'].join('');

    // webMode=blocklist + appMode=allowlist: browser must be allowed unless webMode handles it;
    // when chrome is NOT in allowedApps, browser is blocked in blocklist mode
    expect(
      evaluateFocusGuard(
        {
          pid: 20,
          processName: 'chrome.exe',
          title: 'Wikipedia',
          url: `${scheme}en.wikipedia.org/wiki/Math`,
        },
        baseConfig({ appMode: 'allowlist', allowedApps: ['code'], webMode: 'blocklist' }),
      ),
    ).toEqual({ action: 'block', reason: 'app_blocked', kind: 'app', target: 'chrome' });

    // With chrome allowed, non-blocked site is allowed, blocked site is deflected
    const chromeAllowed = baseConfig({ appMode: 'allowlist', allowedApps: ['chrome'], webMode: 'blocklist' });
    expect(
      evaluateFocusGuard(
        {
          pid: 20,
          processName: 'chrome.exe',
          title: 'YouTube tutorial notes',
          url: `${scheme}en.wikipedia.org/wiki/YouTube`,
        },
        chromeAllowed,
      ),
    ).toEqual({ action: 'allow', reason: 'web_allowed' });

    expect(
      evaluateFocusGuard(
        {
          pid: 20,
          processName: 'chrome.exe',
          title: 'Music',
          url: `${scheme}www.youtube.com/watch?v=1`,
        },
        chromeAllowed,
      ),
    ).toEqual({ action: 'block', reason: 'web_blocked', kind: 'website', target: 'youtube.com' });

    // webMode=allowlist: only listed sites allowed (even if appMode is allowlist without chrome listed)
    const webAllowCfg = baseConfig({ appMode: 'allowlist', allowedApps: ['code'], webMode: 'allowlist' });
    expect(
      evaluateFocusGuard(
        {
          pid: 21,
          processName: 'msedge.exe',
          title: 'Algebra',
          url: `${scheme}www.khanacademy.org/math`,
        },
        webAllowCfg,
      ),
    ).toEqual({ action: 'allow', reason: 'web_allowed' });
    expect(
      evaluateFocusGuard(
        {
          pid: 21,
          processName: 'msedge.exe',
          title: 'News',
          url: `${scheme}example.org/news`,
        },
        webAllowCfg,
      ),
    ).toEqual({ action: 'block', reason: 'web_blocked', kind: 'website', target: 'example.org' });

    // Empty allowedSites in allowlist mode blocks external sites
    expect(
      evaluateFocusGuard(
        {
          pid: 21,
          processName: 'msedge.exe',
          title: 'News',
          url: `${scheme}example.org/news`,
        },
        baseConfig({ webMode: 'allowlist', allowedSites: [] }),
      ),
    ).toEqual({ action: 'block', reason: 'web_blocked', kind: 'website', target: 'example.org' });
  });

  it('falls back to title matching when browser URL is empty', () => {
    const cfg = baseConfig({ appMode: 'off', webMode: 'blocklist' });
    expect(
      evaluateFocusGuard(
        { pid: 30, processName: 'firefox.exe', title: 'Funny Video - YouTube', url: '' },
        cfg,
      ),
    ).toEqual({
      action: 'block',
      reason: 'web_blocked',
      kind: 'website',
      target: 'Funny Video - YouTube',
    });
    expect(
      evaluateFocusGuard(
        { pid: 30, processName: 'firefox.exe', title: 'Linear Algebra Notes', url: '' },
        cfg,
      ),
    ).toEqual({ action: 'allow', reason: 'web_allowed' });
  });

  it('allows internal browser pages when URL is an internal scheme', () => {
    const cfg = baseConfig({ appMode: 'off', webMode: 'allowlist' });
    expect(
      evaluateFocusGuard(
        { pid: 30, processName: 'chrome.exe', title: 'New Tab', url: 'chrome://newtab' },
        cfg,
      ),
    ).toEqual({ action: 'allow', reason: 'web_allowed' });
  });
});
