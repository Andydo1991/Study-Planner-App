import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DataPathsDto } from '../../../shared/types/api';
import type { AppSettings, BackupFileInfo } from '../../../shared/types/dto';
import { Button, Card, Input, Modal } from '../../ui';
import { useAppStore } from '../../store/useAppStore';
import { useTimerStore } from '../../store/useTimerStore';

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
  const { t } = useTranslation(['settings', 'common', 'errors']);
  const d = settings.data;
  const isIbDpActive =
    settings.profile.primaryProgramId === 'ib-dp' ||
    settings.profile.enabledProgramIds.includes('ib-dp');
  const [hasSample, setHasSample] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportPassword, setExportPassword] = useState('');
  const [exportPasswordConfirm, setExportPasswordConfirm] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [importPwdModalOpen, setImportPwdModalOpen] = useState(false);
  const [importPassword, setImportPassword] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [reopenWizard, setReopenWizard] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleConfirmExport = async (): Promise<void> => {
    if (exportPassword && exportPassword !== exportPasswordConfirm) {
      setExportError(t('settings:data.exportPasswordMismatch'));
      return;
    }
    setExportError(null);
    setExporting(true);
    try {
      const res = await window.studyPlanner.data.exportJson(
        exportPassword ? { password: exportPassword } : undefined,
      );
      if (res.ok && !res.data.canceled && res.data.filePath) {
        setExportModalOpen(false);
        setExportPassword('');
        setExportPasswordConfirm('');
        onToast(t('settings:data.exportSuccess', { path: res.data.filePath }), 'success');
      } else if (!res.ok) {
        setExportError(t(res.error.messageKey));
      }
    } finally {
      setExporting(false);
    }
  };

  const handleStartImport = async (): Promise<void> => {
    setImportError(null);
    setImporting(true);
    try {
      const res = await window.studyPlanner.data.importJson();
      if (res.ok && res.data.needsPassword) {
        setImportPassword('');
        setImportError(null);
        setImportPwdModalOpen(true);
        return;
      }
      if (res.ok && !res.data.canceled) {
        const bootRes = await window.studyPlanner.app.getBootstrap();
        if (bootRes.ok) {
          useAppStore.getState().setBootstrap(bootRes.data);
        }
        onToast(t('settings:data.importSuccess'), 'success');
        onDataMutated();
      } else if (!res.ok) {
        onToast(t(res.error.messageKey), 'danger');
      }
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmImportPassword = async (): Promise<void> => {
    if (!importPassword) {
      setImportError(t('errors:data.passwordRequired'));
      return;
    }
    setImportError(null);
    setImporting(true);
    try {
      const res = await window.studyPlanner.data.importJson({ password: importPassword });
      if (res.ok && !res.data.canceled && !res.data.needsPassword) {
        setImportPwdModalOpen(false);
        setImportPassword('');
        const bootRes = await window.studyPlanner.app.getBootstrap();
        if (bootRes.ok) {
          useAppStore.getState().setBootstrap(bootRes.data);
        }
        onToast(t('settings:data.importSuccess'), 'success');
        onDataMutated();
      } else if (!res.ok) {
        setImportError(t(res.error.messageKey));
      }
    } finally {
      setImporting(false);
    }
  };

  const handleCancelImportPassword = async (): Promise<void> => {
    if (importing) return;
    setImportPwdModalOpen(false);
    setImportPassword('');
    setImportError(null);
    await window.studyPlanner.data.importJson({ cancelPending: true });
  };

  const handleConfirmReset = async (): Promise<void> => {
    setResetting(true);
    try {
      const res = await window.studyPlanner.data.resetAll({ reopenWizard });
      if (res.ok) {
        useTimerStore.getState().setLink(null, null);
        useTimerStore.getState().setMode('work', 25);
        setHasSample(false);
        setResetModalOpen(false);
        const bootRes = await window.studyPlanner.app.getBootstrap();
        if (bootRes.ok) {
          useAppStore.getState().setBootstrap(bootRes.data);
        }
        onDataMutated();
        onToast(t('settings:data.resetAllSuccess'), 'success');
      } else {
        onToast(t(res.error.messageKey), 'danger');
      }
    } finally {
      setResetting(false);
    }
  };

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
            onClick={() => {
              setExportPassword('');
              setExportPasswordConfirm('');
              setExportError(null);
              setExportModalOpen(true);
            }}
          >
            {t('settings:data.exportJson')}
          </Button>
          <Button loading={importing} onClick={() => void handleStartImport()}>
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
          <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
            <div className="sp-muted">
              <strong>{t('settings:data.dataFolder')}:</strong>{' '}
              <code className="sp-caption">{paths.userDataPath}</code>
            </div>
            <div
              className="sp-row"
              style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-2)' }}
            >
              <div className="sp-muted" style={{ minWidth: 0, flex: '1 1 260px' }}>
                <strong>{t('settings:data.libraryFolder')}:</strong>{' '}
                <code className="sp-caption">{paths.libraryDir}</code>
              </div>
              <div className="sp-row-nowrap">
                <Button
                  size="sm"
                  onClick={async () => {
                    const res = await window.studyPlanner.library.openRootFolder();
                    if (!res.ok) onToast(t(res.error.messageKey), 'danger');
                  }}
                >
                  {t('settings:data.openLibraryFolder')}
                </Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    const res = await window.studyPlanner.library.changeRootFolder();
                    if (!res.ok) {
                      onToast(t(res.error.messageKey), 'danger');
                      return;
                    }
                    if (!res.data.canceled) {
                      const sRes = await window.studyPlanner.settings.getAll();
                      if (sRes.ok) useAppStore.getState().setSettings(sRes.data);
                      onToast(t('settings:data.libraryFolderChanged'), 'success');
                      onDataMutated();
                    }
                  }}
                >
                  {t('settings:data.changeLibraryFolder')}
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        <strong>{t('settings:data.backupsList')}</strong>
        <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
          {backups.map((b) => (
            <div key={b.fileName} className="sp-list-item" style={{ flexWrap: 'nowrap' }}>
              <span
                className="sp-muted num sp-truncate"
                style={{ flex: 1 }}
                title={`${b.fileName} (${Math.round(b.sizeBytes / 1024)} KB)`}
              >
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

        <div
          className="sp-stack"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 'var(--space-4)',
            marginTop: 'var(--space-2)',
            gap: 'var(--space-2)',
          }}
        >
          <strong style={{ color: 'var(--danger)' }}>{t('settings:data.dangerZoneTitle')}</strong>
          <p className="sp-muted" style={{ margin: 0 }}>
            {t('settings:data.resetAllHint')}
          </p>
          <div>
            <Button
              variant="danger"
              onClick={() => {
                setReopenWizard(false);
                setResetModalOpen(true);
              }}
            >
              {t('settings:data.resetAllButton')}
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={exportModalOpen}
        onClose={() => {
          if (!exporting) setExportModalOpen(false);
        }}
        title={t('settings:data.exportModalTitle')}
        closeLabel={t('common:actions.close')}
        footer={
          <div className="sp-row" style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button
              variant="secondary"
              disabled={exporting}
              onClick={() => setExportModalOpen(false)}
            >
              {t('common:actions.cancel')}
            </Button>
            <Button
              variant="primary"
              loading={exporting}
              onClick={() => void handleConfirmExport()}
            >
              {t('settings:data.exportConfirmAction')}
            </Button>
          </div>
        }
      >
        <div className="sp-stack">
          <p className="sp-muted" style={{ margin: 0 }}>
            {t('settings:data.exportModalHint')}
          </p>
          <Input
            label={t('settings:data.exportPasswordLabel')}
            type="password"
            placeholder={t('settings:data.exportPasswordPlaceholder')}
            value={exportPassword}
            disabled={exporting}
            onChange={(e) => {
              setExportPassword(e.target.value);
              setExportError(null);
            }}
          />
          {exportPassword ? (
            <Input
              label={t('settings:data.exportPasswordConfirmLabel')}
              type="password"
              value={exportPasswordConfirm}
              disabled={exporting}
              onChange={(e) => {
                setExportPasswordConfirm(e.target.value);
                setExportError(null);
              }}
            />
          ) : null}
          {exportError ? <p className="sp-error-text">{exportError}</p> : null}
        </div>
      </Modal>

      <Modal
        open={importPwdModalOpen}
        onClose={() => void handleCancelImportPassword()}
        title={t('settings:data.importPasswordTitle')}
        closeLabel={t('common:actions.close')}
        footer={
          <div className="sp-row" style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button
              variant="secondary"
              disabled={importing}
              onClick={() => void handleCancelImportPassword()}
            >
              {t('common:actions.cancel')}
            </Button>
            <Button
              variant="primary"
              loading={importing}
              onClick={() => void handleConfirmImportPassword()}
            >
              {t('settings:data.importPasswordAction')}
            </Button>
          </div>
        }
      >
        <div className="sp-stack">
          <p className="sp-muted" style={{ margin: 0 }}>
            {t('settings:data.importPasswordHint')}
          </p>
          <Input
            label={t('settings:data.importPasswordLabel')}
            type="password"
            value={importPassword}
            disabled={importing}
            error={importError ?? undefined}
            onChange={(e) => {
              setImportPassword(e.target.value);
              setImportError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleConfirmImportPassword();
              }
            }}
          />
        </div>
      </Modal>

      <Modal
        open={resetModalOpen}
        onClose={() => {
          if (!resetting) setResetModalOpen(false);
        }}
        title={t('settings:data.resetAllConfirmTitle')}
        closeLabel={t('common:actions.close')}
        footer={
          <div className="sp-row" style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button
              variant="secondary"
              disabled={resetting}
              onClick={() => setResetModalOpen(false)}
            >
              {t('common:actions.cancel')}
            </Button>
            <Button variant="danger" loading={resetting} onClick={() => void handleConfirmReset()}>
              {t('settings:data.resetAllConfirmAction')}
            </Button>
          </div>
        }
      >
        <div className="sp-stack">
          <p style={{ margin: 0 }}>{t('settings:data.resetAllConfirmBody')}</p>
          <p className="sp-muted" style={{ margin: 0 }}>
            {t('settings:data.resetAllBackupNote')}
          </p>
          <label className="sp-row">
            <input
              type="checkbox"
              checked={reopenWizard}
              disabled={resetting}
              onChange={(e) => setReopenWizard(e.target.checked)}
            />
            <span>{t('settings:data.resetAllReopenWizard')}</span>
          </label>
        </div>
      </Modal>
    </Card>
  );
}
