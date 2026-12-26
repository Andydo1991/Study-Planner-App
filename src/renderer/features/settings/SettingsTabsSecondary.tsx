import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BootstrapState, DataPathsDto } from '../../../shared/types/api';
import type {
  AppSettings,
  BackupFileInfo,
  GradingScale,
  IbCoreGrade,
} from '../../../shared/types/dto';
import { Badge, Button, Card, Input, Modal, Select } from '../../ui';
import { FocusBlockerPanel } from '../focus/FocusBlockerPanel';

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
    <div className="sp-stack">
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

      <Card title={t('settings:focus.blocker.title')}>
        <FocusBlockerPanel settings={settings} onPatch={onPatch} />
      </Card>
    </div>
  );
}

export function GradesSettingsTab({ settings, onPatch }: SecondaryTabProps): JSX.Element {
  const { t } = useTranslation(['settings', 'modules']);
  const g = settings.grades;
  const ib = settings.ibCore;
  const grades: IbCoreGrade[] = ['A', 'B', 'C', 'D', 'E'];
  const isIbDpActive =
    settings.profile.primaryProgramId === 'ib-dp' ||
    settings.profile.enabledProgramIds.includes('ib-dp');

  if (!isIbDpActive) {
    return (
      <Card title={t('settings:groups.grades')}>
        <p className="sp-muted" style={{ margin: 0 }}>
          {t('settings:grades.managedByProgram')}
        </p>
      </Card>
    );
  }

  return (
    <Card title={t('settings:groups.grades')}>
      <div className="sp-stack">
        <div className="sp-grid-2">
          <Select
            label={t('settings:grades.gradingScale')}
            value={g.gradingScale}
            onChange={(e) =>
              void onPatch({
                grades: { ...g, gradingScale: e.target.value as GradingScale },
              })
            }
            options={[
              { value: 'ib_1_7', label: t('settings:grades.scaleIb') },
              { value: 'percentage', label: t('settings:grades.scalePercentage') },
              { value: 'custom_max', label: t('settings:grades.scaleCustomMax') },
            ]}
          />
          {g.gradingScale === 'custom_max' ? (
            <Input
              label={t('settings:grades.customMaxGrade')}
              type="number"
              min={1}
              max={1000}
              value={String(g.customMaxGrade)}
              onChange={(e) =>
                void onPatch({
                  grades: { ...g, customMaxGrade: Math.max(1, Number(e.target.value) || 100) },
                })
              }
            />
          ) : (
            <div />
          )}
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
            min={1}
            max={45}
            value={String(g.targetTotal)}
            onChange={(e) =>
              void onPatch({ grades: { ...g, targetTotal: Number(e.target.value) || 38 } })
            }
          />
        </div>

        <label className="sp-row">
          <input
            type="checkbox"
            checked={g.showIbTotal}
            onChange={(e) =>
              void onPatch({ grades: { ...g, showIbTotal: e.target.checked } })
            }
          />
          <span>{t('settings:grades.showIbTotal')}</span>
        </label>

        <strong>{t('settings:grades.ibCoreSection')}</strong>
        <div className="sp-row" style={{ flexWrap: 'wrap' }}>
          <label className="sp-row">
            <input
              type="checkbox"
              checked={ib.eeEnabled}
              onChange={(e) => void onPatch({ ibCore: { ...ib, eeEnabled: e.target.checked } })}
            />
            <span>{t('modules:ibTracker.tabs.ee')}</span>
          </label>
          <label className="sp-row">
            <input
              type="checkbox"
              checked={ib.tokEnabled}
              onChange={(e) => void onPatch({ ibCore: { ...ib, tokEnabled: e.target.checked } })}
            />
            <span>{t('modules:ibTracker.tabs.tok')}</span>
          </label>
          <label className="sp-row">
            <input
              type="checkbox"
              checked={ib.casEnabled}
              onChange={(e) => void onPatch({ ibCore: { ...ib, casEnabled: e.target.checked } })}
            />
            <span>{t('modules:ibTracker.tabs.cas')}</span>
          </label>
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
        <div className="sp-stack" style={{ gap: 0 }}>
          {(
            [
              ['Ctrl/Cmd + K', 'settings:shortcuts.searchShortcut'],
              ['Ctrl/Cmd + N', 'settings:shortcuts.newTaskShortcut'],
              ['Ctrl/Cmd + 1..7', 'settings:shortcuts.navShortcut'],
              ['Ctrl/Cmd + ,', 'settings:shortcuts.settingsShortcut'],
            ] as const
          ).map(([combo, key]) => (
            <div key={key} className="sp-setting-row">
              <span>{t(key)}</span>
              <kbd className="sp-kbd">{combo}</kbd>
            </div>
          ))}
        </div>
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
