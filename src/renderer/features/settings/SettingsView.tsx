import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DataPathsDto, NotificationStatusDto } from '../../../shared/types/api';
import type { AppSettings, BackupFileInfo } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { SubjectsManager } from '../subjects/SubjectsManager';
import { DataSettingsTab } from './DataSettingsTab';
import {
  GeneralSettingsTab,
  NotificationsSettingsTab,
  StartupSettingsTab,
  TimetableSettingsTab,
} from './SettingsTabsPrimary';
import {
  AboutSettingsTab,
  FocusSettingsTab,
  GradesSettingsTab,
  ShortcutsSettingsTab,
} from './SettingsTabsSecondary';

type SettingsGroup =
  | 'general'
  | 'subjects'
  | 'startup'
  | 'notifications'
  | 'timetable'
  | 'focus'
  | 'grades'
  | 'data'
  | 'shortcuts'
  | 'about';

const GROUPS: SettingsGroup[] = [
  'general',
  'subjects',
  'startup',
  'notifications',
  'timetable',
  'focus',
  'grades',
  'data',
  'shortcuts',
  'about',
];

export function SettingsView(): JSX.Element {
  const { t, i18n } = useTranslation(['settings']);
  const {
    bootstrap,
    settings,
    settingsTab,
    setSettingsTab,
    setSettings,
    showToast,
    bumpDataRevision,
  } = useAppStore();

  const activeGroup: SettingsGroup = GROUPS.includes(settingsTab as SettingsGroup)
    ? (settingsTab as SettingsGroup)
    : 'general';
  const [notifStatus, setNotifStatus] = useState<NotificationStatusDto | null>(null);
  const [backups, setBackups] = useState<BackupFileInfo[]>([]);
  const [paths, setPaths] = useState<DataPathsDto | null>(null);

  const refreshBackups = useCallback(async () => {
    const res = await window.studyPlanner.data.listBackups();
    if (res.ok) setBackups(res.data);
  }, []);

  useEffect(() => {
    void window.studyPlanner.notifications.getStatus().then((r) => {
      if (r.ok) setNotifStatus(r.data);
    });
    void window.studyPlanner.data.getPaths().then((r) => {
      if (r.ok) setPaths(r.data);
    });
    void refreshBackups();
  }, [refreshBackups]);

  if (!settings || !bootstrap) return <div />;

  const handlePatch = async (patch: Partial<AppSettings>): Promise<void> => {
    const res = await window.studyPlanner.settings.update(patch);
    if (res.ok) {
      setSettings(res.data);
      if (patch.general?.language) {
        void i18n.changeLanguage(res.data.general.language);
      }
      if (patch.general?.theme) {
        const theme = res.data.general.theme;
        const resolved =
          theme === 'system'
            ? window.matchMedia('(prefers-color-scheme: dark)').matches
              ? 'dark'
              : 'light'
            : theme;
        document.documentElement.setAttribute('data-theme', resolved);
      }
      bumpDataRevision();
      showToast(t('settings:saved'), 'success');
    } else {
      showToast(t(res.error.messageKey), 'danger');
    }
  };

  const handleTestNotification = async (): Promise<void> => {
    const res = await window.studyPlanner.notifications.sendTest();
    if (res.ok) {
      showToast(t('settings:notifications.testSent'), 'success');
    }
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '200px minmax(0, 720px)',
        gap: 'var(--space-6)',
        alignItems: 'start',
      }}
    >
      <nav className="sp-stack" style={{ gap: 'var(--space-1)' }} aria-label={t('settings:title')}>
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            aria-current={activeGroup === g ? 'true' : undefined}
            className={`sp-nav-btn ${activeGroup === g ? 'is-active' : ''}`}
            onClick={() => setSettingsTab(g)}
          >
            <span className="sp-nav-label">{t(`settings:groups.${g}`)}</span>
          </button>
        ))}
      </nav>

      <div key={activeGroup} className="anim-page-enter">
          {activeGroup === 'general' ? (
            <GeneralSettingsTab
              settings={settings}
              hasTray={bootstrap.hasTray}
              notifStatus={notifStatus}
              onPatch={handlePatch}
              onTestNotification={handleTestNotification}
            />
          ) : null}
          {activeGroup === 'subjects' ? <SubjectsManager /> : null}
          {activeGroup === 'startup' ? (
            <StartupSettingsTab
              settings={settings}
              hasTray={bootstrap.hasTray}
              notifStatus={notifStatus}
              onPatch={handlePatch}
              onTestNotification={handleTestNotification}
            />
          ) : null}
          {activeGroup === 'notifications' ? (
            <NotificationsSettingsTab
              settings={settings}
              hasTray={bootstrap.hasTray}
              notifStatus={notifStatus}
              onPatch={handlePatch}
              onTestNotification={handleTestNotification}
            />
          ) : null}
          {activeGroup === 'timetable' ? (
            <TimetableSettingsTab
              settings={settings}
              hasTray={bootstrap.hasTray}
              notifStatus={notifStatus}
              onPatch={handlePatch}
              onTestNotification={handleTestNotification}
            />
          ) : null}
          {activeGroup === 'focus' ? (
            <FocusSettingsTab
              settings={settings}
              bootstrap={bootstrap}
              backups={backups}
              paths={paths}
              onPatch={handlePatch}
              onRefreshBackups={refreshBackups}
              onToast={showToast}
              onDataMutated={bumpDataRevision}
            />
          ) : null}
          {activeGroup === 'grades' ? (
            <GradesSettingsTab
              settings={settings}
              bootstrap={bootstrap}
              backups={backups}
              paths={paths}
              onPatch={handlePatch}
              onRefreshBackups={refreshBackups}
              onToast={showToast}
              onDataMutated={bumpDataRevision}
            />
          ) : null}
          {activeGroup === 'data' ? (
            <DataSettingsTab
              settings={settings}
              backups={backups}
              paths={paths}
              onPatch={handlePatch}
              onRefreshBackups={refreshBackups}
              onToast={showToast}
              onDataMutated={bumpDataRevision}
            />
          ) : null}
          {activeGroup === 'shortcuts' ? (
            <ShortcutsSettingsTab
              settings={settings}
              bootstrap={bootstrap}
              backups={backups}
              paths={paths}
              onPatch={handlePatch}
              onRefreshBackups={refreshBackups}
              onToast={showToast}
              onDataMutated={bumpDataRevision}
            />
          ) : null}
          {activeGroup === 'about' ? (
            <AboutSettingsTab
              settings={settings}
              bootstrap={bootstrap}
              backups={backups}
              paths={paths}
              onPatch={handlePatch}
              onRefreshBackups={refreshBackups}
              onToast={showToast}
              onDataMutated={bumpDataRevision}
            />
          ) : null}
      </div>
    </div>
  );
}
