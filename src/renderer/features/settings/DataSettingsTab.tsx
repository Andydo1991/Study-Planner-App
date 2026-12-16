import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DataPathsDto } from '../../../shared/types/api';
import type { AppSettings, BackupFileInfo } from '../../../shared/types/dto';
import { Button, Card, Input } from '../../ui';

interface DataSettingsTabProps {
  settings: AppSettings;
  backups: BackupFileInfo[];
  paths: DataPathsDto | null;
  onPatch: (patch: Partial<AppSettings>) => Promise<void>;
  onRefreshBackups: () => Promise<void>;
  onToast: (msg: string, tone?: 'info' | 'success' | 'danger') => void;
  onDataMutated: () => void;
}

export function DataSettingsTab({
  settings,
  backups,
  paths,
  onPatch,
  onRefreshBackups,
  onToast,
  onDataMutated,
}: DataSettingsTabProps): JSX.Element {
  const { t } = useTranslation(['settings', 'common']);
  const d = settings.data;
  const isIbDpActive =
    settings.profile.primaryProgramId === 'ib-dp' ||
    settings.profile.enabledProgramIds.includes('ib-dp');
  const [hasSample, setHasSample] = useState(false);

  useEffect(() => {
    void window.studyPlanner.app.hasSampleData().then((res) => {
      if (res.ok) setHasSample(res.data);
    });
  }, [backups]);

  return (
    <Card title={t('settings:groups.data')}>
      <div className="sp-stack">
        <label className="sp-row">
          <input
            type="checkbox"
            checked={d.autoBackupEnabled}
            onChange={(e) => void onPatch({ data: { ...d, autoBackupEnabled: e.target.checked } })}
          />
          <span>{t('settings:data.autoBackupEnabled')}</span>
        </label>
        <div className="sp-grid-2">
          <Input
            label={t('settings:data.backupRetentionCount')}
            type="number"
            min={1}
            max={30}
            value={String(d.backupRetentionCount)}
            onChange={(e) =>
              void onPatch({
                data: { ...d, backupRetentionCount: Number(e.target.value) || 7 },
              })
            }
          />
          {isIbDpActive ? (
            <Input
              label={t('settings:data.casTargetHours')}
              type="number"
              min={1}
              max={500}
              value={String(d.casTargetHoursPerStrand)}
              onChange={(e) =>
                void onPatch({
                  data: { ...d, casTargetHoursPerStrand: Number(e.target.value) || 50 },
                })
              }
            />
          ) : null}
        </div>

        <div className="sp-row" style={{ flexWrap: 'wrap' }}>
          <Button
            onClick={async () => {
              const res = await window.studyPlanner.data.exportJson();
              if (res.ok && !res.data.canceled && res.data.filePath) {
                onToast(t('settings:data.exportSuccess', { path: res.data.filePath }), 'success');
              }
            }}
          >
            {t('settings:data.exportJson')}
          </Button>
          <Button
            onClick={async () => {
              const res = await window.studyPlanner.data.importJson();
              if (res.ok && !res.data.canceled) {
                onToast(t('settings:data.importSuccess'), 'success');
                onDataMutated();
              } else if (!res.ok) {
                onToast(t(res.error.messageKey), 'danger');
              }
            }}
          >
            {t('settings:data.importJson')}
          </Button>
          <Button
            variant="primary"
            onClick={async () => {
              const res = await window.studyPlanner.data.createBackup();
              if (res.ok) {
                onToast(t('settings:data.backupCreated', { name: res.data.fileName }), 'success');
                await onRefreshBackups();
              }
            }}
          >
            {t('settings:data.createBackup')}
          </Button>
          <Button
            onClick={async () => {
              await window.studyPlanner.app.loadSeedData({ resetExisting: false });
              setHasSample(true);
              onDataMutated();
            }}
          >
            {t('settings:data.loadSampleData')}
          </Button>
          {hasSample ? (
            <Button
              variant="danger-outline"
              onClick={async () => {
                const res = await window.studyPlanner.app.removeSampleData();
                if (res.ok) {
                  setHasSample(false);
                  onToast(t('settings:data.sampleRemoved'), 'success');
                  onDataMutated();
                }
              }}
            >
              {t('settings:data.removeSampleData')}
            </Button>
          ) : null}
        </div>

        {paths ? (
          <div className="sp-muted">
            <strong>{t('settings:data.dataFolder')}:</strong>{' '}
            <code className="sp-caption">{paths.userDataPath}</code>
          </div>
        ) : null}

        <strong>{t('settings:data.backupsList')}</strong>
        <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
          {backups.map((b) => (
            <div key={b.fileName} className="sp-list-item">
              <span className="sp-muted num">
                {b.fileName} ({Math.round(b.sizeBytes / 1024)} KB)
              </span>
              <Button
                size="sm"
                onClick={async () => {
                  const res = await window.studyPlanner.data.restoreBackup({
                    fileName: b.fileName,
                  });
                  if (res.ok) {
                    onToast(t('settings:data.backupRestored'), 'success');
                    onDataMutated();
                  } else {
                    onToast(t(res.error.messageKey), 'danger');
                  }
                }}
              >
                {t('settings:data.restoreBackup')}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
