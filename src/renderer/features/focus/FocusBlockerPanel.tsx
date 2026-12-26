import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  SUGGESTED_DISTRACTION_SITES,
  SUGGESTED_STUDY_SITES,
  normalizeAppIdentifier,
  normalizeSiteRule,
} from '../../../shared/focus/focusBlockerShared';
import type {
  AppSettings,
  FocusBlockerSettings,
  FocusFilterMode,
  RunningAppDto,
} from '../../../shared/types/dto';
import { Badge, Button, Icon, Input, SegmentedControl } from '../../ui';

interface FocusBlockerPanelProps {
  settings: AppSettings;
  onPatch: (patch: Partial<AppSettings>) => Promise<void>;
}

export function FocusBlockerPanel({ settings, onPatch }: FocusBlockerPanelProps): JSX.Element {
  const { t } = useTranslation(['settings', 'common']);
  const blocker = settings.focus.blocker;

  const [appDraft, setAppDraft] = useState('');
  const [siteDraft, setSiteDraft] = useState('');
  const [siteError, setSiteError] = useState<string | null>(null);
  const [runningApps, setRunningApps] = useState<RunningAppDto[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);

  const patchBlocker = useCallback(
    async (partial: Partial<FocusBlockerSettings>): Promise<void> => {
      await onPatch({
        focus: {
          ...settings.focus,
          blocker: {
            ...blocker,
            ...partial,
          },
        },
      });
    },
    [blocker, onPatch, settings.focus],
  );

  const loadRunningApps = useCallback(async () => {
    setLoadingApps(true);
    try {
      const res = await window.studyPlanner.focus.listRunningApps();
      if (res.ok) {
        setRunningApps(res.data);
      }
    } finally {
      setLoadingApps(false);
    }
  }, []);

  useEffect(() => {
    void loadRunningApps();
  }, [loadRunningApps]);

  const activeAppList =
    blocker.appMode === 'blocklist' ? blocker.blockedApps : blocker.allowedApps;
  const activeSiteList =
    blocker.webMode === 'allowlist' ? blocker.allowedSites : blocker.blockedSites;

  const addApp = (raw: string): void => {
    const normalized = normalizeAppIdentifier(raw);
    if (!normalized) return;
    if (blocker.appMode === 'allowlist') {
      if (blocker.allowedApps.some((a) => normalizeAppIdentifier(a) === normalized)) return;
      void patchBlocker({ allowedApps: [...blocker.allowedApps, normalized] });
    } else if (blocker.appMode === 'blocklist') {
      if (blocker.blockedApps.some((a) => normalizeAppIdentifier(a) === normalized)) return;
      void patchBlocker({ blockedApps: [...blocker.blockedApps, normalized] });
    }
    setAppDraft('');
  };

  const removeApp = (name: string): void => {
    const norm = normalizeAppIdentifier(name);
    if (blocker.appMode === 'allowlist') {
      void patchBlocker({
        allowedApps: blocker.allowedApps.filter((a) => normalizeAppIdentifier(a) !== norm),
      });
    } else if (blocker.appMode === 'blocklist') {
      void patchBlocker({
        blockedApps: blocker.blockedApps.filter((a) => normalizeAppIdentifier(a) !== norm),
      });
    }
  };

  const toggleRunningApp = (procName: string): void => {
    const norm = normalizeAppIdentifier(procName);
    const exists = activeAppList.some((a) => normalizeAppIdentifier(a) === norm);
    if (exists) {
      removeApp(norm);
    } else {
      addApp(norm);
    }
  };

  const addSite = (raw: string): void => {
    const normalized = normalizeSiteRule(raw);
    if (!normalized) {
      setSiteError(t('settings:focus.blocker.invalidSite'));
      return;
    }
    setSiteError(null);
    if (blocker.webMode === 'allowlist') {
      if (blocker.allowedSites.includes(normalized)) return;
      void patchBlocker({ allowedSites: [...blocker.allowedSites, normalized] });
    } else if (blocker.webMode === 'blocklist') {
      if (blocker.blockedSites.includes(normalized)) return;
      void patchBlocker({ blockedSites: [...blocker.blockedSites, normalized] });
    }
    setSiteDraft('');
  };

  const removeSite = (site: string): void => {
    if (blocker.webMode === 'allowlist') {
      void patchBlocker({ allowedSites: blocker.allowedSites.filter((s) => s !== site) });
    } else if (blocker.webMode === 'blocklist') {
      void patchBlocker({ blockedSites: blocker.blockedSites.filter((s) => s !== site) });
    }
  };

  const modeItems = [
    { id: 'allowlist', label: t('settings:focus.blocker.modes.allowlist') },
    { id: 'blocklist', label: t('settings:focus.blocker.modes.blocklist') },
    { id: 'off', label: t('settings:focus.blocker.modes.off') },
  ];

  const suggestedSites =
    blocker.webMode === 'allowlist' ? SUGGESTED_STUDY_SITES : SUGGESTED_DISTRACTION_SITES;

  return (
    <div className="sp-stack" style={{ gap: 'var(--space-5)' }}>
      <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
        <label className="sp-row">
          <input
            type="checkbox"
            checked={blocker.enabled}
            onChange={(e) => void patchBlocker({ enabled: e.target.checked })}
          />
          <strong>{t('settings:focus.blocker.enabled')}</strong>
        </label>
        <p className="sp-muted" style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
          {t('settings:focus.blocker.description')}
        </p>
        <label className="sp-row">
          <input
            type="checkbox"
            checked={blocker.blockDuringPause}
            onChange={(e) => void patchBlocker({ blockDuringPause: e.target.checked })}
          />
          <span>{t('settings:focus.blocker.blockDuringPause')}</span>
        </label>
        <label className="sp-row">
          <input
            type="checkbox"
            checked={blocker.showBlockNotification}
            onChange={(e) => void patchBlocker({ showBlockNotification: e.target.checked })}
          />
          <span>{t('settings:focus.blocker.showBlockNotification')}</span>
        </label>
      </div>

      {/* Apps Filtering Section */}
      <div className="sp-blocker-section">
        <div className="sp-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
            <Icon name="shield" size={16} />
            <strong>{t('settings:focus.blocker.appsTitle')}</strong>
          </div>
          <SegmentedControl
            activeId={blocker.appMode}
            onChange={(id) => void patchBlocker({ appMode: id as FocusFilterMode })}
            items={modeItems}
          />
        </div>

        {blocker.appMode !== 'off' ? (
          <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
            <p className="sp-muted" style={{ margin: 0, fontSize: 'var(--text-xs)' }}>
              {blocker.appMode === 'allowlist'
                ? t('settings:focus.blocker.appsAllowHint')
                : t('settings:focus.blocker.appsBlockHint')}
            </p>

            <div className="sp-blocker-chips">
              {activeAppList.length === 0 ? (
                <span className="sp-muted" style={{ fontSize: 'var(--text-xs)' }}>
                  {blocker.appMode === 'allowlist'
                    ? t('settings:focus.blocker.emptyAllowedApps')
                    : t('settings:focus.blocker.emptyBlockedApps')}
                </span>
              ) : (
                activeAppList.map((appName) => (
                  <span key={appName} className="sp-blocker-chip">
                    <span>{appName}</span>
                    <button
                      type="button"
                      className="sp-blocker-chip-remove"
                      aria-label={t('common:actions.delete')}
                      onClick={() => removeApp(appName)}
                    >
                      <Icon name="close" size={12} />
                    </button>
                  </span>
                ))
              )}
            </div>

            <div className="sp-row" style={{ alignItems: 'flex-end' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Input
                  label={t('settings:focus.blocker.addAppLabel')}
                  placeholder={t('settings:focus.blocker.addAppPlaceholder')}
                  value={appDraft}
                  onChange={(e) => setAppDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addApp(appDraft);
                    }
                  }}
                />
              </div>
              <Button variant="secondary" onClick={() => addApp(appDraft)}>
                <Icon name="plus" size={14} />
                <span>{t('settings:focus.blocker.add')}</span>
              </Button>
            </div>

            <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
              <div className="sp-row" style={{ justifyContent: 'space-between' }}>
                <span className="sp-caption">{t('settings:focus.blocker.runningAppsTitle')}</span>
                <Button variant="ghost" size="sm" onClick={() => void loadRunningApps()} disabled={loadingApps}>
                  <Icon name="refresh" size={13} />
                  <span>{t('settings:focus.blocker.refreshApps')}</span>
                </Button>
              </div>
              <div className="sp-blocker-chips">
                {runningApps.length === 0 ? (
                  <span className="sp-muted" style={{ fontSize: 'var(--text-xs)' }}>
                    {t('settings:focus.blocker.noRunningApps')}
                  </span>
                ) : (
                  runningApps.map((app) => {
                    const selected = activeAppList.some(
                      (a) => normalizeAppIdentifier(a) === app.processName,
                    );
                    return (
                      <button
                        key={app.processName}
                        type="button"
                        className={`sp-blocker-pick ${selected ? 'is-selected' : ''}`}
                        onClick={() => toggleRunningApp(app.processName)}
                        title={app.windowTitle}
                      >
                        <Icon name={selected ? 'check' : 'plus'} size={12} />
                        <span>{app.displayName}</span>
                        {app.isBrowser ? (
                          <Badge tone="info">{t('settings:focus.blocker.browserTag')}</Badge>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Websites Filtering Section */}
      <div className="sp-blocker-section">
        <div className="sp-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
            <Icon name="globe" size={16} />
            <strong>{t('settings:focus.blocker.webTitle')}</strong>
          </div>
          <SegmentedControl
            activeId={blocker.webMode}
            onChange={(id) => {
              setSiteError(null);
              void patchBlocker({ webMode: id as FocusFilterMode });
            }}
            items={modeItems}
          />
        </div>

        {blocker.webMode !== 'off' ? (
          <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
            <p className="sp-muted" style={{ margin: 0, fontSize: 'var(--text-xs)' }}>
              {blocker.webMode === 'allowlist'
                ? t('settings:focus.blocker.webAllowHint')
                : t('settings:focus.blocker.webBlockHint')}
            </p>

            <div className="sp-blocker-chips">
              {activeSiteList.length === 0 ? (
                <span className="sp-muted" style={{ fontSize: 'var(--text-xs)' }}>
                  {blocker.webMode === 'allowlist'
                    ? t('settings:focus.blocker.emptyAllowedSites')
                    : t('settings:focus.blocker.emptyBlockedSites')}
                </span>
              ) : (
                activeSiteList.map((site) => (
                  <span key={site} className="sp-blocker-chip">
                    <span className="num">{site}</span>
                    <button
                      type="button"
                      className="sp-blocker-chip-remove"
                      aria-label={t('common:actions.delete')}
                      onClick={() => removeSite(site)}
                    >
                      <Icon name="close" size={12} />
                    </button>
                  </span>
                ))
              )}
            </div>

            <div className="sp-row" style={{ alignItems: 'flex-end' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Input
                  label={t('settings:focus.blocker.addSiteLabel')}
                  placeholder={t('settings:focus.blocker.addSitePlaceholder')}
                  value={siteDraft}
                  error={siteError ?? undefined}
                  onChange={(e) => {
                    setSiteDraft(e.target.value);
                    if (siteError) setSiteError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSite(siteDraft);
                    }
                  }}
                />
              </div>
              <Button variant="secondary" onClick={() => addSite(siteDraft)}>
                <Icon name="plus" size={14} />
                <span>{t('settings:focus.blocker.add')}</span>
              </Button>
            </div>

            <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
              <span className="sp-caption">{t('settings:focus.blocker.quickAddSites')}</span>
              <div className="sp-blocker-chips">
                {suggestedSites
                  .filter((site) => !activeSiteList.includes(site))
                  .map((site) => (
                    <button
                      key={site}
                      type="button"
                      className="sp-blocker-pick"
                      onClick={() => addSite(site)}
                    >
                      <Icon name="plus" size={12} />
                      <span>{site}</span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <p className="sp-muted" style={{ margin: 0, fontSize: 'var(--text-xs)' }}>
        <Icon name="info" size={13} /> {t('settings:focus.blocker.offlineNote')}
      </p>
    </div>
  );
}
