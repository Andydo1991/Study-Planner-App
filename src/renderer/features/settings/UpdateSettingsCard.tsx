import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BootstrapState } from '../../../shared/types/api';
import type { AppSettings } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, Icon, ToggleSwitch } from '../../ui';

interface UpdateSettingsCardProps {
  settings: AppSettings;
  bootstrap: BootstrapState;
  onPatch: (patch: Partial<AppSettings>) => Promise<void>;
  onToast: (msg: string, tone?: 'info' | 'success' | 'danger') => void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function UpdateSettingsCard({
  settings,
  bootstrap,
  onPatch,
  onToast,
}: UpdateSettingsCardProps): JSX.Element {
  const { t, i18n } = useTranslation(['settings']);
  const updateStatus = useAppStore((s) => s.updateStatus);
  const setUpdateStatus = useAppStore((s) => s.setUpdateStatus);
  const [checkingLocal, setCheckingLocal] = useState(false);

  const u = settings.updates;
  const phase = updateStatus?.phase ?? 'idle';
  const release = updateStatus?.release ?? null;
  const isChecking = checkingLocal || phase === 'checking';
  const isWinZip =
    bootstrap.osPlatform === 'win32' &&
    Boolean(release?.asset?.name.toLowerCase().endsWith('.zip'));

  const handleCheckNow = async (): Promise<void> => {
    setCheckingLocal(true);
    try {
      const res = await window.studyPlanner.updates.check({ manual: true });
      if (res.ok) {
        setUpdateStatus(res.data);
        if (res.data.phase === 'error' && res.data.errorKey) {
          onToast(t(res.data.errorKey), 'danger');
        }
      } else {
        onToast(t(res.error.messageKey), 'danger');
      }
    } finally {
      setCheckingLocal(false);
    }
  };

  const handleDownload = async (): Promise<void> => {
    const res = await window.studyPlanner.updates.download();
    if (res.ok) {
      setUpdateStatus(res.data);
      if (res.data.phase === 'error' && res.data.errorKey) {
        onToast(t(res.data.errorKey), 'danger');
      }
    } else {
      onToast(t(res.error.messageKey), 'danger');
    }
  };

  const handleInstall = async (): Promise<void> => {
    const res = await window.studyPlanner.updates.install();
    if (!res.ok) {
      onToast(t(res.error.messageKey), 'danger');
    }
  };

  const handleCancel = (): void => {
    void window.studyPlanner.updates.cancelDownload();
  };

  const handleReveal = (): void => {
    void window.studyPlanner.updates.revealDownloaded();
  };

  const handleOpenReleasePage = (): void => {
    void window.studyPlanner.updates.openReleasePage(
      release?.htmlUrl ? { url: release.htmlUrl } : undefined,
    );
  };

  const lastCheckedIso = updateStatus?.checkedAt ?? u.lastCheckedAt;
  const lastCheckedLabel = lastCheckedIso
    ? t('settings:updates.lastChecked', {
        time: new Intl.DateTimeFormat(i18n.language, {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(lastCheckedIso)),
      })
    : t('settings:updates.neverChecked');

  const platformHintKey =
    bootstrap.osPlatform === 'darwin'
      ? 'settings:updates.platformHintMac'
      : bootstrap.osPlatform === 'linux'
        ? 'settings:updates.platformHintLinux'
        : 'settings:updates.platformHintWin';

  return (
    <Card title={t('settings:updates.title')}>
      <div className="sp-stack">
        <ToggleSwitch
          checked={u.autoCheckEnabled}
          label={t('settings:updates.autoCheck')}
          onChange={(checked) =>
            void onPatch({
              updates: { ...u, autoCheckEnabled: checked },
            })
          }
        />

        <ToggleSwitch
          checked={u.includePrereleases}
          label={t('settings:updates.includePrereleases')}
          onChange={(checked) =>
            void onPatch({
              updates: { ...u, includePrereleases: checked },
            })
          }
        />

        <div className="sp-row" style={{ flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <Button
            size="sm"
            variant="secondary"
            disabled={isChecking || phase === 'downloading'}
            onClick={() => void handleCheckNow()}
          >
            <Icon name="refresh" size={14} />
            {isChecking ? t('settings:updates.checking') : t('settings:updates.checkNow')}
          </Button>
          <Button size="sm" variant="ghost" onClick={handleOpenReleasePage}>
            <Icon name="external-link" size={14} />
            {t('settings:updates.openReleasePage')}
          </Button>
          <span className="sp-muted" style={{ fontSize: 'var(--text-xs)' }}>
            {lastCheckedLabel}
          </span>
        </div>

        {phase === 'up_to_date' ? (
          <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
            <Badge tone="success">
              {t('settings:updates.upToDate', { version: bootstrap.appVersion })}
            </Badge>
          </div>
        ) : null}

        {phase === 'error' && updateStatus?.errorKey ? (
          <p className="sp-error-text" style={{ margin: 0 }}>
            {t(updateStatus.errorKey)}
          </p>
        ) : null}

        {release ? (
          <div className="sp-update-detail-box">
            <div className="sp-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div className="sp-row" style={{ gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <strong>
                  {phase === 'downloaded' || phase === 'installing'
                    ? t('settings:updates.downloaded', { version: release.version })
                    : t('settings:updates.availableTitle', { version: release.version })}
                </strong>
                {release.prerelease ? (
                  <Badge tone="warning">{t('settings:updates.prereleaseBadge')}</Badge>
                ) : null}
                {updateStatus?.checksumVerified ? (
                  <Badge tone="success">{t('settings:updates.checksumVerified')}</Badge>
                ) : null}
              </div>
            </div>

            {release.asset ? (
              <span className="sp-muted" style={{ fontSize: 'var(--text-xs)' }}>
                {t('settings:updates.platformAsset', {
                  file: release.asset.name,
                  size: formatBytes(release.asset.size),
                })}
              </span>
            ) : (
              <span className="sp-muted" style={{ fontSize: 'var(--text-xs)' }}>
                {t('settings:updates.noAssetFallback')}
              </span>
            )}

            {phase === 'downloading' && updateStatus ? (
              <div className="sp-update-progress-wrap">
                <span className="sp-muted" style={{ fontSize: 'var(--text-xs)' }}>
                  {t('settings:updates.downloading', { percent: updateStatus.progressPercent })} (
                  {formatBytes(updateStatus.downloadedBytes)} /{' '}
                  {formatBytes(updateStatus.totalBytes)})
                </span>
                <div className="sp-update-progress-track" aria-hidden="true">
                  <div
                    className="sp-update-progress-fill"
                    style={{
                      width: `${Math.max(2, Math.min(100, updateStatus.progressPercent))}%`,
                    }}
                  />
                </div>
              </div>
            ) : null}

            {release.notes ? <pre className="sp-update-notes">{release.notes}</pre> : null}

            <div className="sp-row" style={{ flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              {phase === 'available' || (phase === 'error' && release.asset) ? (
                release.asset ? (
                  <Button size="sm" variant="primary" onClick={() => void handleDownload()}>
                    <Icon name="download" size={14} />
                    {t('settings:updates.download')}
                  </Button>
                ) : (
                  <Button size="sm" variant="primary" onClick={handleOpenReleasePage}>
                    {t('settings:updates.openReleasePage')}
                  </Button>
                )
              ) : null}

              {phase === 'downloading' ? (
                <Button size="sm" variant="secondary" onClick={handleCancel}>
                  {t('settings:updates.cancel')}
                </Button>
              ) : null}

              {phase === 'downloaded' || phase === 'installing' ? (
                <>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={phase === 'installing'}
                    onClick={() => void handleInstall()}
                  >
                    {bootstrap.osPlatform === 'win32' && !isWinZip
                      ? t('settings:updates.installAndRestart')
                      : t('settings:updates.openInstaller')}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={handleReveal}>
                    {t('settings:updates.showInFolder')}
                  </Button>
                </>
              ) : null}
            </div>
          </div>
        ) : null}

        <p className="sp-muted" style={{ margin: 0, fontSize: 'var(--text-xs)' }}>
          {t(platformHintKey)}
        </p>
        <p className="sp-muted" style={{ margin: 0, fontSize: 'var(--text-xs)' }}>
          {t('settings:updates.offlineNote')}
        </p>
      </div>
    </Card>
  );
}
