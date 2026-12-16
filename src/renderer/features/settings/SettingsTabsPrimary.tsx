import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LOCALES } from '../../../shared/i18n/locales';
import type { NotificationStatusDto } from '../../../shared/types/api';
import type {
  AppScreen,
  AppSettings,
  DateFormat,
  SupportedLocale,
  ThemeMode,
  TimeFormat,
  WeekType,
} from '../../../shared/types/dto';
import {
  Badge,
  Button,
  Card,
  Input,
  SegmentedControl,
  Select,
  getStartupAnimationEnabled,
  setMotionLevel,
  setStartupAnimationEnabled,
  triggerThemeTransition,
  useMotion,
  type MotionLevel,
} from '../../ui';

interface TabProps {
  settings: AppSettings;
  hasTray: boolean;
  notifStatus: NotificationStatusDto | null;
  onPatch: (patch: Partial<AppSettings>) => Promise<void>;
  onTestNotification: () => Promise<void>;
}

function parseIntList(raw: string): number[] {
  return raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export function GeneralSettingsTab({ settings, onPatch }: TabProps): JSX.Element {
  const { t } = useTranslation(['settings', 'common', 'modules']);
  const motionLevel = useMotion();
  const [startupAnim, setStartupAnim] = useState<boolean>(() => getStartupAnimationEnabled());
  const g = settings.general;
  const screens: AppScreen[] = [
    'today',
    'timetable',
    'calendar',
    'homework',
    'exams',
    'grades',
    'focus',
    'ib-tracker',
  ];
  const toggleableModules: Array<{ id: AppScreen; labelKey: string }> = [
    { id: 'timetable', labelKey: 'common:nav.timetable' },
    { id: 'calendar', labelKey: 'common:nav.calendar' },
    { id: 'homework', labelKey: 'common:nav.homework' },
    { id: 'exams', labelKey: 'common:nav.exams' },
    { id: 'grades', labelKey: 'common:nav.grades' },
    { id: 'focus', labelKey: 'common:nav.focus' },
    { id: 'ib-tracker', labelKey: 'modules:programs.trackerTitles.programTracker' },
  ];
  const enabledModules = settings.features?.enabledModules ?? screens;
  const toggleModule = (mod: AppScreen): void => {
    const exists = enabledModules.includes(mod);
    const next = exists
      ? enabledModules.filter((m) => m !== mod)
      : [...enabledModules, mod];
    void onPatch({ features: { enabledModules: Array.from(new Set(['today' as AppScreen, ...next])) } });
  };

  return (
    <Card title={t('settings:groups.general')}>
      <div className="sp-stack">
        <div className="sp-grid-2">
          <Select
            label={t('settings:general.language')}
            value={g.language}
            onChange={(e) =>
              void onPatch({ general: { ...g, language: e.target.value as SupportedLocale } })
            }
            options={SUPPORTED_LOCALES.map((l) => ({ value: l.code, label: l.nativeLabel }))}
          />
          <div className="sp-field">
            <span className="sp-label">{t('settings:general.theme')}</span>
            <SegmentedControl
              activeId={g.theme}
              onChange={(id) => {
                triggerThemeTransition();
                void onPatch({ general: { ...g, theme: id as ThemeMode } });
              }}
              items={[
                { id: 'light', label: t('settings:general.themes.light') },
                { id: 'dark', label: t('settings:general.themes.dark') },
                { id: 'system', label: t('settings:general.themes.system') },
              ]}
            />
          </div>
          <Select
            label={t('settings:general.firstDayOfWeek')}
            value={String(g.firstDayOfWeek)}
            onChange={(e) =>
              void onPatch({ general: { ...g, firstDayOfWeek: Number(e.target.value) as 1 | 7 } })
            }
            options={[
              { value: '1', label: t('settings:general.monday') },
              { value: '7', label: t('settings:general.sunday') },
            ]}
          />
          <Select
            label={t('settings:general.timeFormat')}
            value={g.timeFormat}
            onChange={(e) =>
              void onPatch({ general: { ...g, timeFormat: e.target.value as TimeFormat } })
            }
            options={[
              { value: '24h', label: '24h' },
              { value: '12h', label: '12h' },
            ]}
          />
          <Select
            label={t('settings:general.dateFormat')}
            value={g.dateFormat}
            onChange={(e) =>
              void onPatch({ general: { ...g, dateFormat: e.target.value as DateFormat } })
            }
            options={[
              { value: 'auto', label: 'Auto (Intl)' },
              { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
              { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
              { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
            ]}
          />
          <Select
            label={t('settings:general.defaultScreen')}
            value={enabledModules.includes(g.defaultScreen) ? g.defaultScreen : 'today'}
            onChange={(e) =>
              void onPatch({ general: { ...g, defaultScreen: e.target.value as AppScreen } })
            }
            options={screens
              .filter((s) => s === 'today' || enabledModules.includes(s))
              .map((s) => ({
                value: s,
                label:
                  s === 'ib-tracker'
                    ? settings.profile.primaryProgramId === 'ib-dp'
                      ? t('common:nav.ibTracker')
                      : t('modules:programs.trackerTitles.programTracker')
                    : t(`common:nav.${s}`),
              }))}
          />
        </div>

        <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
          <span className="sp-label">{t('settings:general.visibleModules')}</span>
          <span className="sp-caption">{t('settings:general.visibleModulesHelp')}</span>
          <div className="sp-row" style={{ gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            {toggleableModules.map((mod) => (
              <label key={mod.id} className="sp-row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={enabledModules.includes(mod.id)}
                  onChange={() => toggleModule(mod.id)}
                />
                <span>{t(mod.labelKey)}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="sp-setting-row">
          <div className="sp-stack" style={{ gap: 2 }}>
            <span className="sp-label">{t('settings:animations.title')}</span>
            <span className="sp-caption">{t('settings:animations.help')}</span>
          </div>
          <SegmentedControl
            activeId={motionLevel}
            onChange={(id) => setMotionLevel(id as MotionLevel)}
            items={[
              { id: 'full', label: t('settings:animations.full') },
              { id: 'reduced', label: t('settings:animations.reduced') },
              { id: 'off', label: t('settings:animations.off') },
            ]}
          />
        </div>

        <label className="sp-setting-row" style={{ cursor: 'pointer' }}>
          <div className="sp-stack" style={{ gap: 2 }}>
            <span className="sp-label">{t('settings:startupAnimation.title')}</span>
            <span className="sp-caption">{t('settings:startupAnimation.help')}</span>
          </div>
          <input
            type="checkbox"
            style={{ width: 18, height: 18 }}
            checked={startupAnim}
            onChange={(e) => {
              const next = e.target.checked;
              setStartupAnim(next);
              setStartupAnimationEnabled(next);
            }}
          />
        </label>
      </div>
    </Card>
  );
}

export function StartupSettingsTab({ settings, hasTray, onPatch }: TabProps): JSX.Element {
  const { t } = useTranslation(['settings']);
  const st = settings.startup;
  return (
    <Card title={t('settings:groups.startup')}>
      <div className="sp-stack">
        {!hasTray ? <Badge tone="warning">{t('settings:startup.noTrayWarning')}</Badge> : null}
        <label className="sp-row">
          <input
            type="checkbox"
            checked={st.launchAtLogin}
            onChange={(e) => void onPatch({ startup: { ...st, launchAtLogin: e.target.checked } })}
          />
          <span>{t('settings:startup.launchAtLogin')}</span>
        </label>
        <label className="sp-row">
          <input
            type="checkbox"
            checked={st.startMinimized}
            onChange={(e) => void onPatch({ startup: { ...st, startMinimized: e.target.checked } })}
          />
          <span>{t('settings:startup.startMinimized')}</span>
        </label>
        <label className="sp-row">
          <input
            type="checkbox"
            checked={st.closeToTray}
            disabled={!hasTray}
            onChange={(e) => void onPatch({ startup: { ...st, closeToTray: e.target.checked } })}
          />
          <span>{t('settings:startup.closeToTray')}</span>
        </label>
      </div>
    </Card>
  );
}

export function NotificationsSettingsTab({
  settings,
  notifStatus,
  onPatch,
  onTestNotification,
}: TabProps): JSX.Element {
  const { t } = useTranslation(['settings']);
  const n = settings.notifications;
  const [taskLeads, setTaskLeads] = useState(n.taskLeadMinutes.join(', '));
  const [examLeads, setExamLeads] = useState(n.examLeadMinutes.join(', '));
  const [snoozes, setSnoozes] = useState(n.snoozeDurations.join(', '));

  return (
    <Card
      title={t('settings:groups.notifications')}
      actions={
        <div className="sp-row">
          <Badge>
            {t('settings:notifications.permissionStatus', {
              status: notifStatus?.permissionStatus ?? 'unknown',
            })}
          </Badge>
          <Button size="sm" variant="primary" onClick={() => void onTestNotification()}>
            {t('settings:notifications.sendTest')}
          </Button>
        </div>
      }
    >
      <div className="sp-stack">
        <label className="sp-row">
          <input
            type="checkbox"
            checked={n.masterEnabled}
            onChange={(e) =>
              void onPatch({ notifications: { ...n, masterEnabled: e.target.checked } })
            }
          />
          <strong>{t('settings:notifications.masterEnabled')}</strong>
        </label>

        <div className="sp-grid-2">
          {(['tasks', 'exams', 'classes', 'ibMilestones', 'dailySummary', 'focusEnd'] as const).map(
            (key) => (
              <label key={key} className="sp-row">
                <input
                  type="checkbox"
                  checked={n.types[key]}
                  onChange={(e) =>
                    void onPatch({
                      notifications: { ...n, types: { ...n.types, [key]: e.target.checked } },
                    })
                  }
                />
                <span>{t(`settings:notifications.types.${key}`)}</span>
              </label>
            ),
          )}
        </div>

        <div className="sp-grid-2">
          <Input
            label={t('settings:notifications.taskLeadMinutes')}
            value={taskLeads}
            onChange={(e) => setTaskLeads(e.target.value)}
            onBlur={() => {
              const arr = parseIntList(taskLeads);
              if (arr.length > 0) void onPatch({ notifications: { ...n, taskLeadMinutes: arr } });
            }}
          />
          <Input
            label={t('settings:notifications.examLeadMinutes')}
            value={examLeads}
            onChange={(e) => setExamLeads(e.target.value)}
            onBlur={() => {
              const arr = parseIntList(examLeads);
              if (arr.length > 0) void onPatch({ notifications: { ...n, examLeadMinutes: arr } });
            }}
          />
          <Input
            label={t('settings:notifications.classReminderMinutes')}
            type="number"
            min={0}
            max={60}
            value={String(n.classReminderMinutes)}
            onChange={(e) =>
              void onPatch({
                notifications: { ...n, classReminderMinutes: Number(e.target.value) || 0 },
              })
            }
          />
          <Input
            label={t('settings:notifications.dailySummaryTime')}
            type="time"
            value={n.dailySummaryTime}
            onChange={(e) =>
              void onPatch({ notifications: { ...n, dailySummaryTime: e.target.value } })
            }
          />
          <Input
            label={t('settings:notifications.snoozeDurations')}
            value={snoozes}
            onChange={(e) => setSnoozes(e.target.value)}
            onBlur={() => {
              const arr = parseIntList(snoozes);
              if (arr.length > 0) void onPatch({ notifications: { ...n, snoozeDurations: arr } });
            }}
          />
        </div>

        <label className="sp-row">
          <input
            type="checkbox"
            checked={n.quietHoursEnabled}
            onChange={(e) =>
              void onPatch({ notifications: { ...n, quietHoursEnabled: e.target.checked } })
            }
          />
          <span>{t('settings:notifications.quietHoursEnabled')}</span>
        </label>
        <div className="sp-grid-2">
          <Input
            label={t('settings:notifications.quietHoursStart')}
            type="time"
            value={n.quietHoursStart}
            onChange={(e) =>
              void onPatch({ notifications: { ...n, quietHoursStart: e.target.value } })
            }
          />
          <Input
            label={t('settings:notifications.quietHoursEnd')}
            type="time"
            value={n.quietHoursEnd}
            onChange={(e) =>
              void onPatch({ notifications: { ...n, quietHoursEnd: e.target.value } })
            }
          />
        </div>

        <label className="sp-row">
          <input
            type="checkbox"
            checked={n.soundEnabled}
            onChange={(e) =>
              void onPatch({ notifications: { ...n, soundEnabled: e.target.checked } })
            }
          />
          <span>{t('settings:notifications.soundEnabled')}</span>
        </label>
      </div>
    </Card>
  );
}

export function TimetableSettingsTab({ settings, onPatch }: TabProps): JSX.Element {
  const { t } = useTranslation(['settings', 'modules']);
  const tt = settings.timetable;

  const toggleDay = (day: number): void => {
    const exists = tt.schoolDays.includes(day);
    const next = exists ? tt.schoolDays.filter((d) => d !== day) : [...tt.schoolDays, day].sort();
    if (next.length > 0) {
      void onPatch({ timetable: { ...tt, schoolDays: next } });
    }
  };

  return (
    <Card title={t('settings:groups.timetable')}>
      <div className="sp-stack">
        <label className="sp-row" style={{ cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={tt.useWeekAb !== false}
            onChange={(e) => void onPatch({ timetable: { ...tt, useWeekAb: e.target.checked } })}
          />
          <span>{t('settings:timetable.useWeekAb')}</span>
        </label>
        <div className="sp-grid-2">
          {tt.useWeekAb !== false ? (
            <>
              <Input
                label={t('settings:timetable.weekAbStartDate')}
                type="date"
                value={tt.weekAbStartDate}
                onChange={(e) =>
                  void onPatch({ timetable: { ...tt, weekAbStartDate: e.target.value } })
                }
              />
              <Select
                label={t('settings:timetable.weekAbStartType')}
                value={tt.weekAbStartType}
                onChange={(e) =>
                  void onPatch({ timetable: { ...tt, weekAbStartType: e.target.value as WeekType } })
                }
                options={[
                  { value: 'A', label: t('modules:timetable.weekA') },
                  { value: 'B', label: t('modules:timetable.weekB') },
                ]}
              />
            </>
          ) : null}
          <Input
            label={t('settings:timetable.defaultPeriodMinutes')}
            type="number"
            min={15}
            max={180}
            value={String(tt.defaultPeriodMinutes)}
            onChange={(e) =>
              void onPatch({
                timetable: { ...tt, defaultPeriodMinutes: Number(e.target.value) || 50 },
              })
            }
          />
        </div>
        <div>
          <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>
            {t('settings:timetable.schoolDays')}
          </span>
          <div className="sp-row" style={{ marginTop: 'var(--space-2)' }}>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <Button
                key={d}
                size="sm"
                variant={tt.schoolDays.includes(d) ? 'primary' : 'secondary'}
                onClick={() => toggleDay(d)}
              >
                {d}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
