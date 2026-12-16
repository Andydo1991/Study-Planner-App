import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BackupFileInfo } from '../../../shared/types/dto';
import { Button, Card, ErrorBanner, Icon } from '../../ui';

interface RecoveryScreenProps {
  quarantinedPath: string | null;
  onRecovered: () => void;
}

export function RecoveryScreen({ quarantinedPath, onRecovered }: RecoveryScreenProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [backups, setBackups] = useState<BackupFileInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void window.studyPlanner.data.listBackups().then((res) => {
      if (res.ok) setBackups(res.data);
    });
  }, []);

  const handleRestore = async (backupFileName?: string): Promise<void> => {
    setBusy(true);
    const res = await window.studyPlanner.app.recoverDb({
      action: 'restore_backup',
      ...(backupFileName ? { backupFileName } : {}),
    });
    setBusy(false);
    if (res.ok) {
      onRecovered();
    } else {
      setError(t(res.error.messageKey));
    }
  };

  const handleReset = async (): Promise<void> => {
    setBusy(true);
    const res = await window.studyPlanner.app.recoverDb({ action: 'reset_empty' });
    setBusy(false);
    if (res.ok) {
      onRecovered();
    } else {
      setError(t(res.error.messageKey));
    }
  };

  return (
    <div className="sp-centered-page">
      <div style={{ width: '100%', maxWidth: 600 }}>
        <Card title={t('modules:recovery.title')}>
          <div className="sp-stack">
            <div className="sp-row" style={{ color: 'var(--warning)' }}>
              <Icon name="warning" size={20} />
              <p style={{ margin: 0, color: 'var(--text)' }}>{t('modules:recovery.description')}</p>
            </div>
            {quarantinedPath ? (
              <code
                className="sp-caption"
                style={{
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--surface-2)',
                  overflowWrap: 'anywhere',
                }}
              >
                {t('modules:recovery.quarantinedAt', { path: quarantinedPath })}
              </code>
            ) : null}
            {error ? (
              <ErrorBanner
                message={error}
                retryLabel={t('common:actions.reload')}
                onRetry={() => setError(null)}
              />
            ) : null}

            <div className="sp-row">
              <Button
                variant="primary"
                disabled={backups.length === 0}
                loading={busy}
                onClick={() => void handleRestore(backups[0]?.fileName)}
              >
                {t('modules:recovery.restoreBackup')}
              </Button>
              <Button variant="danger-outline" loading={busy} onClick={() => void handleReset()}>
                {t('modules:recovery.startFresh')}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
