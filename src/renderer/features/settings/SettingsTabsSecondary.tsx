import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BootstrapState, DataPathsDto } from '../../../shared/types/api';
import type { AppSettings, BackupFileInfo, IbCoreGrade } from '../../../shared/types/dto';
import { Badge, Button, Card, Input, Modal, Select } from '../../ui';

interface SecondaryTabProps {
  settings: AppSettings;
  bootstrap: BootstrapState;
  backups: BackupFileInfo[];
  paths: DataPathsDto | null;
  onPatch: (patch: Partial<AppSettings>) => Promise<void>;
  onRefreshBackups: () => Promise<void>;
  onToast: (msg: string, tone?: 'info' | 'success' | 'danger') => void;
  onDataMutated: () => void;
}

export function FocusSettingsTab({ settings, onPatch }: SecondaryTabProps): JSX.Element {
  const { t } = useTranslation(['settings']);
  const f = settings.focus;
  return (
    <Card title={t('settings:groups.focus')}>
      <div className="sp-stack">
        <div className="sp-grid-2">
          <Input
            label={t('settings:focus.workMinutes')}
            type="number"
            min={5}
            max={120}
            value={String(f.workMinutes)}
            onChange={(e) =>
              void onPatch({ focus: { ...f, workMinutes: Number(e.target.value) || 25 } })
            }
          />
          <Input
            label={t('settings:focus.shortBreakMinutes')}
            type="number"
            min={1}
            max={30}
            value={String(f.shortBreakMinutes)}
            onChange={(e) =>
              void onPatch({ focus: { ...f, shortBreakMinutes: Number(e.target.value) || 5 } })
            }
          />
          <Input
            label={t('settings:focus.longBreakMinutes')}
            type="number"
            min={5}
            max={60}
            value={String(f.longBreakMinutes)}
            onChange={(e) =>
              void onPatch({ focus: { ...f, longBreakMinutes: Number(e.target.value) || 15 } })
            }
          />
          <Input
            label={t('settings:focus.longBreakInterval')}
            type="number"
            min={2}
            max={8}
            value={String(f.longBreakInterval)}
            onChange={(e) =>
              void onPatch({ focus: { ...f, longBreakInterval: Number(e.target.value) || 4 } })
            }
          />
        </div>
        <label className="sp-row">
          <input
            type="checkbox"
            checked={f.autoStartNext}
            onChange={(e) => void onPatch({ focus: { ...f, autoStartNext: e.target.checked } })}
          />
          <span>{t('settings:focus.autoStartNext')}</span>
        </label>
      </div>
    </Card>
  );
}

export function GradesSettingsTab({ settings, onPatch }: SecondaryTabProps): JSX.Element {
  const { t } = useTranslation(['settings', 'modules']);
  const g = settings.grades;
  const grades: IbCoreGrade[] = ['A', 'B', 'C', 'D', 'E'];
  return (
    <Card title={t('settings:groups.grades')}>
      <div className="sp-grid-2">
        <Select
          label={t('modules:grades.eeGrade')}
          value={g.eeGrade}
          onChange={(e) =>
            void onPatch({ grades: { ...g, eeGrade: e.target.value as IbCoreGrade } })
          }
          options={grades.map((x) => ({ value: x, label: x }))}
        />
        <Select
          label={t('modules:grades.tokGrade')}
          value={g.tokGrade}
          onChange={(e) =>
            void onPatch({ grades: { ...g, tokGrade: e.target.value as IbCoreGrade } })
          }
          options={grades.map((x) => ({ value: x, label: x }))}
        />
        <Input
          label={t('settings:grades.targetTotal')}
          type="number"
          min={24}
          max={45}
          value={String(g.targetTotal)}
          onChange={(e) =>
            void onPatch({ grades: { ...g, targetTotal: Number(e.target.value) || 38 } })
          }
        />
      </div>
    </Card>
  );
}

export function DataSettingsTab({
  settings,
  backups,
  paths,
  onPatch,
  onRefreshBackups,
  onToast,
  onDataMutated,
}: SecondaryTabProps): JSX.Element {
  const { t } = useTranslation(['settings', 'common']);
  const d = settings.data;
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
        </div>

        <div className="sp-row">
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
              await window.studyPlanner.app.loadSeedData({ resetExisting: true });
              onDataMutated();
            }}
          >
            {t('settings:data.resetAndLoadSample')}
          </Button>
        </div>

        {paths ? (
          <div className="sp-muted">
            <strong>{t('settings:data.dataFolder')}:</strong> <code>{paths.userDataPath}</code>
          </div>
        ) : null}

        <strong>{t('settings:data.backupsList')}</strong>
        <div className="sp-stack">
          {backups.map((b) => (
            <div key={b.fileName} className="sp-row" style={{ justifyContent: 'space-between' }}>
              <span className="sp-muted">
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

export function ShortcutsSettingsTab({ settings, onPatch }: SecondaryTabProps): JSX.Element {
  const { t } = useTranslation(['settings']);
  const [accel, setAccel] = useState(settings.shortcuts.globalQuickAdd ?? '');
  return (
    <Card title={t('settings:groups.shortcuts')}>
      <div className="sp-stack">
        <Input
          label={t('settings:shortcuts.globalQuickAdd')}
          value={accel}
          placeholder="CommandOrControl+Shift+Space"
          onChange={(e) => setAccel(e.target.value)}
          onBlur={() =>
            void onPatch({ shortcuts: { globalQuickAdd: accel.trim() ? accel.trim() : null } })
          }
        />
        <strong>{t('settings:shortcuts.inAppList')}</strong>
        <ul style={{ margin: 0, paddingLeft: 'var(--space-4)' }}>
          <li>{t('settings:shortcuts.searchShortcut')}</li>
          <li>{t('settings:shortcuts.newTaskShortcut')}</li>
          <li>{t('settings:shortcuts.navShortcut')}</li>
          <li>{t('settings:shortcuts.settingsShortcut')}</li>
        </ul>
      </div>
    </Card>
  );
}

export function AboutSettingsTab({ bootstrap }: SecondaryTabProps): JSX.Element {
  const { t } = useTranslation(['settings', 'common', 'modules']);
  const [manualOpen, setManualOpen] = useState(false);

  return (
    <Card title={t('settings:groups.about')}>
      <div className="sp-stack">
        <div className="sp-row">
          <strong>{t('common:app.name')}</strong>
          <Badge tone="success">{t('common:app.offlineBadge')}</Badge>
        </div>
        <span>{t('settings:about.version', { version: bootstrap.appVersion })}</span>
        <span className="sp-muted">
          {t('settings:about.runtime', {
            electron: bootstrap.electronVersion,
            node: bootstrap.nodeVersion,
          })}
        </span>
        <span>{t('settings:about.offlineStatus')}</span>
        <span className="sp-muted">{t('settings:about.license')}</span>
        <div>
          <Button onClick={() => setManualOpen(true)}>{t('settings:about.openManual')}</Button>
        </div>
      </div>

      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title={t('settings:about.openManual')}
        closeLabel={t('common:actions.close')}
      >
        <div className="sp-stack">
          <p>{t('modules:onboarding.subtitle')}</p>
          <p>{t('settings:shortcuts.searchShortcut')}</p>
          <p>{t('settings:shortcuts.newTaskShortcut')}</p>
          <p>{t('settings:shortcuts.navShortcut')}</p>
          <p>{t('settings:about.offlineStatus')}</p>
        </div>
      </Modal>
    </Card>
  );
}
