import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Icon, Modal } from '../../ui';
import { INSTANT_TRANSITION, REDUCED_FADE, SPRING_SMOOTH, useMotion } from '../../ui/motion';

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

export function UpdateBanner(): JSX.Element | null {
  const { t } = useTranslation(['settings', 'common']);
  const { updateStatus, settings, setSettings, showToast } = useAppStore();
  const motionLevel = useMotion();
  const [notesOpen, setNotesOpen] = useState(false);

  const release = updateStatus?.release ?? null;
  const phase = updateStatus?.phase ?? 'idle';
  const isVisible =
    Boolean(release) &&
    (phase === 'available' ||
      phase === 'downloading' ||
      phase === 'downloaded' ||
      phase === 'installing') &&
    !(phase === 'available' && settings?.updates.dismissedVersion === release?.version);

  const platform = updateStatus?.platform ?? 'win32';
  const downloadedBytes = updateStatus?.downloadedBytes ?? 0;
  const totalBytes = updateStatus?.totalBytes ?? 0;
  const progressPercent = updateStatus?.progressPercent ?? 0;

  const isWinZip =
    platform === 'win32' && Boolean(release?.asset?.name.toLowerCase().endsWith('.zip'));
  const installLabel =
    platform === 'win32' && !isWinZip
      ? t('settings:updates.installAndRestart')
      : t('settings:updates.openInstaller');

  const handleDismiss = async (): Promise<void> => {
    if (!settings || !release) return;
    const res = await window.studyPlanner.settings.update({
      updates: { ...settings.updates, dismissedVersion: release.version },
    });
    if (res.ok) setSettings(res.data);
  };

  const handleDownload = async (): Promise<void> => {
    const res = await window.studyPlanner.updates.download();
    if (!res.ok) {
      showToast(t(res.error.messageKey), 'danger');
    }
  };

  const handleInstall = async (): Promise<void> => {
    const res = await window.studyPlanner.updates.install();
    if (!res.ok) {
      showToast(t(res.error.messageKey), 'danger');
    }
  };

  const handleCancel = (): void => {
    void window.studyPlanner.updates.cancelDownload();
  };

  const handleReveal = (): void => {
    void window.studyPlanner.updates.revealDownloaded();
  };

  const handleOpenReleasePage = (): void => {
    if (!release) return;
    void window.studyPlanner.updates.openReleasePage({ url: release.htmlUrl });
  };

  return (
    <>
      <AnimatePresence initial={false}>
        {isVisible && release ? (
          <motion.div
            key={`upd-banner-${release.version}`}
            className="sp-update-banner"
            role="status"
            aria-live="polite"
            initial={
              motionLevel === 'off'
                ? false
                : motionLevel === 'reduced'
                  ? { opacity: 0 }
                  : { opacity: 0, y: -12, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            {...(motionLevel === 'off'
              ? {}
              : {
                  exit:
                    motionLevel === 'reduced'
                      ? { opacity: 0 }
                      : { opacity: 0, y: -10, scale: 0.98 },
                })}
            transition={
              motionLevel === 'off'
                ? INSTANT_TRANSITION
                : motionLevel === 'reduced'
                  ? REDUCED_FADE
                  : SPRING_SMOOTH
            }
          >
            <div className="sp-update-banner-main">
              <Icon name="download" size={16} />
              <div className="sp-update-banner-text">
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
                {phase === 'downloading' ? (
                  <div className="sp-update-progress-wrap">
                    <span className="sp-muted" style={{ fontSize: 'var(--text-xs)' }}>
                      {t('settings:updates.downloading', { percent: progressPercent })} (
                      {formatBytes(downloadedBytes)} / {formatBytes(totalBytes)})
                    </span>
                    <div className="sp-update-progress-track" aria-hidden="true">
                      <div
                        className="sp-update-progress-fill"
                        style={{ width: `${Math.max(2, Math.min(100, progressPercent))}%` }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="sp-update-banner-actions">
              {release.notes ? (
                <Button size="sm" variant="ghost" onClick={() => setNotesOpen(true)}>
                  {t('settings:updates.viewNotes')}
                </Button>
              ) : null}

              {phase === 'available' ? (
                <>
                  {release.asset ? (
                    <Button size="sm" variant="primary" onClick={() => void handleDownload()}>
                      {t('settings:updates.download')}
                    </Button>
                  ) : (
                    <Button size="sm" variant="primary" onClick={handleOpenReleasePage}>
                      {t('settings:updates.openReleasePage')}
                    </Button>
                  )}
                  <button
                    type="button"
                    className="sp-update-banner-close"
                    aria-label={t('common:actions.close')}
                    onClick={() => void handleDismiss()}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </>
              ) : null}

              {phase === 'downloading' ? (
                <Button size="sm" variant="secondary" onClick={handleCancel}>
                  {t('settings:updates.cancel')}
                </Button>
              ) : null}

              {phase === 'downloaded' || phase === 'installing' ? (
                <>
                  <Button size="sm" variant="secondary" onClick={handleReveal}>
                    {t('settings:updates.showInFolder')}
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={phase === 'installing'}
                    onClick={() => void handleInstall()}
                  >
                    {installLabel}
                  </Button>
                </>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {release ? (
        <Modal
          open={notesOpen}
          onClose={() => setNotesOpen(false)}
          title={t('settings:updates.releaseNotesTitle', { version: release.version })}
          closeLabel={t('common:actions.close')}
        >
          <div className="sp-stack">
            <pre className="sp-update-notes">{release.notes}</pre>
            <div className="sp-row" style={{ justifyContent: 'flex-end' }}>
              <Button size="sm" variant="secondary" onClick={handleOpenReleasePage}>
                {t('settings:updates.openReleasePage')}
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
