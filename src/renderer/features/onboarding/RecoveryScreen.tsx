import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BackupFileInfo } from '../../../shared/types/dto';
import { Button, Card } from '../../ui';

interface RecoveryScreenProps {
  quarantinedPath: string | null;
  onRecovered: () => void;
}

export function RecoveryScreen({ quarantinedPath, onRecovered }: RecoveryScreenProps): JSX.Element {
  const { t } = useTranslation(['modules', 'errors']);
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
            <p>{t('modules:recovery.description')}</p>
            {quarantinedPath ? (
              <p className="sp-muted">
                {t('modules:recovery.quarantinedAt', { path: quarantinedPath })}
              </p>
            ) : null}
            {error ? <p className="sp-error-text">{error}</p> : null}

            <div className="sp-row">
              <Button
                variant="primary"
                disabled={backups.length === 0}
                loading={busy}
                onClick={() => void handleRestore(backups[0]?.fileName)}
              >
                {t('modules:recovery.restoreBackup')}
              </Button>
              <Button variant="danger" loading={busy} onClick={() => void handleReset()}>
                {t('modules:recovery.startFresh')}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
