import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTimeLocal } from '../../shared/i18n/formatters';
import type { SubjectDto, SupportedLocale } from '../../shared/types/dto';
import type { ProgramRecordDto } from '../../shared/types/programs';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useAppStore } from '../store/useAppStore';
import { useTimerStore } from '../store/useTimerStore';
import {
  Card,
  Toast,
  finishSplash,
  startSplashSlowTimer,
  updateSplashStatus,
  useMotion,
  type IconName,
} from '../ui';
import { RouterShell, type NavItem } from './RouterShell';
import { ExamsView } from '../features/exams/ExamsView';
import { FocusView } from '../features/focus/FocusView';
import { GradesView } from '../features/grades/GradesView';
import { HomeworkView } from '../features/homework/HomeworkView';
import { TaskFormModal } from '../features/homework/TaskFormModal';
import { CalendarView } from '../features/calendar/CalendarView';
import { IbTrackerView } from '../features/ib-tracker/IbTrackerView';
import { OnboardingWizard } from '../features/onboarding/OnboardingWizard';
import { RecoveryScreen } from '../features/onboarding/RecoveryScreen';
import { QuickSearchModal } from '../features/search/QuickSearchModal';
import { SettingsView } from '../features/settings/SettingsView';
import { TimetableView } from '../features/timetable/TimetableView';
import { TodayDashboard } from '../features/today/TodayDashboard';

function applyTheme(theme: 'light' | 'dark' | 'system'): void {
  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme;
  document.documentElement.setAttribute('data-theme', resolved);
}

const APP_NS = ['common', 'modules', 'settings'] as const;

export function App(): JSX.Element {
  useMotion();
  const { t, i18n } = useTranslation(APP_NS);
  const {
    bootstrap,
    settings,
    activeRoute,
    wizardOpen,
    searchOpen,
    quickAddOpen,
    dataRevision,
    toast,
    setBootstrap,
    setActiveRoute,
    setWizardOpen,
    setSearchOpen,
    setQuickAddOpen,
    bumpDataRevision,
    dismissToast,
  } = useAppStore();

  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [programs, setPrograms] = useState<ProgramRecordDto[]>([]);
  const [hasTrackerItems, setHasTrackerItems] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    const stopSlow = startSplashSlowTimer(i18n.t('common:splash.status.slow'));
    updateSplashStatus(i18n.t('common:splash.status.data'));
    const res = await window.studyPlanner.app.getBootstrap();
    if (!res.ok) {
      stopSlow();
      setErrorMsg(res.error.messageKey);
      finishSplash(true);
      return;
    }
    setBootstrap(res.data);
    document.documentElement.lang = res.data.locale;
    void i18n.changeLanguage(res.data.locale);
    applyTheme(res.data.settings.general?.theme ?? 'system');
    const subRes = await window.studyPlanner.subjects.list({ includeArchived: false });
    if (subRes.ok) setSubjects(subRes.data);
    if (res.data.programs) setPrograms(res.data.programs);
    stopSlow();
    updateSplashStatus(i18n.t('common:splash.status.ready'));
    finishSplash(res.data.dbHealth === 'corrupted');
  }, [i18n, setBootstrap]);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    document.documentElement.lang = i18n.language || 'en';
  }, [i18n.language]);

  useEffect(() => {
    const theme = settings?.general?.theme ?? 'system';
    applyTheme(theme);
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (): void => applyTheme('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [settings?.general?.theme]);

  useEffect(() => {
    if (!bootstrap) return;
    void window.studyPlanner.subjects.list({ includeArchived: false }).then((subRes) => {
      if (subRes.ok) setSubjects(subRes.data);
    });
    void window.studyPlanner.programs.listInstalled({ enabledOnly: true }).then((pRes) => {
      if (pRes.ok) setPrograms(pRes.data);
    });
    void window.studyPlanner.programs.listTrackerItems().then((trRes) => {
      if (trRes.ok) setHasTrackerItems(trRes.data.length > 0);
    });
  }, [bootstrap, dataRevision]);

  // Global Pomodoro wall-clock sync ticker
  useEffect(() => {
    const id = setInterval(() => {
      const focusCfg = settings?.focus ?? {
        workMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        longBreakInterval: 4,
        autoStartNext: false,
      };
      useTimerStore.getState().syncTick(focusCfg, (finished) => {
        const timerState = useTimerStore.getState();
        void window.studyPlanner.focus.logSession({
          taskId: timerState.taskId,
          subjectId: timerState.subjectId,
          mode: finished.mode,
          plannedMinutes: finished.plannedMinutes,
          actualMinutes: finished.actualMinutes,
          startedAt: finished.startedAtIso,
          endedAt: finished.endedAtIso,
          status: 'completed',
        });
        void window.studyPlanner.focus.notifyComplete({ mode: finished.mode });
        bumpDataRevision();
      });
    }, 500);
    return () => clearInterval(id);
  }, [settings, bumpDataRevision]);

  // Main-process push events
  useEffect(() => {
    const unsubNav = window.studyPlanner.events.onNavigate(({ route }) => setActiveRoute(route));
    const unsubQuick = window.studyPlanner.events.onOpenQuickAdd(() => setQuickAddOpen(true));
    const unsubData = window.studyPlanner.events.onDataChanged(() => bumpDataRevision());
    const unsubLoc = window.studyPlanner.events.onLocaleChanged(({ locale }) => {
      document.documentElement.lang = locale;
      void i18n.changeLanguage(locale);
    });
    return () => {
      unsubNav();
      unsubQuick();
      unsubData();
      unsubLoc();
    };
  }, [i18n, setActiveRoute, setQuickAddOpen, bumpDataRevision]);

  useKeyboardShortcuts({
    onNavigate: setActiveRoute,
    onOpenSearch: () => setSearchOpen(true),
    onOpenQuickAdd: () => setQuickAddOpen(true),
  });

  if (errorMsg) {
    return (
      <div style={{ padding: 'var(--space-6)' }}>
        <Card title={t('common:app.name')}>
          <p className="sp-error-text">{t(errorMsg)}</p>
        </Card>
      </div>
    );
  }

  if (!bootstrap) {
    return <div style={{ padding: 'var(--space-6)' }}>{t('common:labels.loading')}</div>;
  }

  if (bootstrap.dbHealth === 'corrupted') {
    return (
      <RecoveryScreen
        quarantinedPath={bootstrap.quarantinedDbPath}
        onRecovered={() => void loadBootstrap()}
      />
    );
  }

  if (bootstrap.isFirstRun || wizardOpen) {
    return (
      <OnboardingWizard
        isFirstRun={bootstrap.isFirstRun}
        initialLocale={bootstrap.locale}
        initialWeekStart={bootstrap.settings.timetable.weekAbStartDate}
        initialIbCore={bootstrap.settings.ibCore}
        onCompleted={() => {
          setWizardOpen(false);
          void loadBootstrap();
          bumpDataRevision();
        }}
        onCancel={() => setWizardOpen(false)}
      />
    );
  }

  const modKey = bootstrap.osPlatform === 'darwin' ? '⌘' : 'Ctrl+';

  const primaryProgram =
    programs.find((p) => p.id === settings?.profile.primaryProgramId) ?? programs[0] ?? null;
  const showProgramTracker =
    !primaryProgram ||
    primaryProgram.presetId === 'ib-dp' ||
    primaryProgram.definition.trackerTemplates.length > 0 ||
    hasTrackerItems;
  const trackerLabel = primaryProgram
    ? t(primaryProgram.definition.terminology.trackerTitleKey)
    : t('common:nav.ibTracker');
  const trackerIcon = ((primaryProgram?.definition.terminology.trackerIcon as IconName) ||
    'ib-tracker');

  const navItems: NavItem[] = [
    { id: 'today', label: t('common:nav.today'), icon: 'today', shortcut: `${modKey}1` },
    {
      id: 'timetable',
      label: t('common:nav.timetable'),
      icon: 'timetable',
      shortcut: `${modKey}2`,
    },
    {
      id: 'calendar',
      label: t('common:nav.calendar'),
      icon: 'calendar',
      shortcut: `${modKey}8`,
    },
    { id: 'homework', label: t('common:nav.homework'), icon: 'homework', shortcut: `${modKey}3` },
    { id: 'exams', label: t('common:nav.exams'), icon: 'exams', shortcut: `${modKey}4` },
    { id: 'grades', label: t('common:nav.grades'), icon: 'grades', shortcut: `${modKey}5` },
    { id: 'focus', label: t('common:nav.focus'), icon: 'focus', shortcut: `${modKey}6` },
    ...(showProgramTracker
      ? [
          {
            id: 'ib-tracker' as const,
            label: trackerLabel,
            icon: trackerIcon,
            shortcut: `${modKey}7`,
          },
        ]
      : []),
    { id: 'settings', label: t('common:nav.settings'), icon: 'settings', shortcut: `${modKey},` },
  ];

  const activeNav = navItems.find((item) => item.id === activeRoute);

  const renderView = (): JSX.Element => {
    switch (activeRoute) {
      case 'today':
        return <TodayDashboard />;
      case 'timetable':
        return <TimetableView />;
      case 'calendar':
        return <CalendarView />;
      case 'homework':
        return <HomeworkView />;
      case 'exams':
        return <ExamsView />;
      case 'grades':
        return <GradesView />;
      case 'focus':
        return <FocusView />;
      case 'ib-tracker':
        return <IbTrackerView />;
      case 'settings':
        return <SettingsView />;
    }
  };

  const currentLocale = (i18n.language as SupportedLocale) || bootstrap.locale;
  const formattedTopDate = formatDateTimeLocal(
    bootstrap.todayIso,
    currentLocale,
    settings?.general.dateFormat ?? 'auto',
    settings?.general.timeFormat ?? '24h',
    false,
  );

  return (
    <>
      <RouterShell
        appTitle={t('common:app.name')}
        navItems={navItems}
        activeRoute={activeRoute}
        onNavigate={setActiveRoute}
        pageTitle={activeNav?.label ?? t('common:nav.today')}
        formattedDate={formattedTopDate}
        weekBadgeLabel={t('modules:today.weekBadge', { week: bootstrap.weekType })}
        weekType={bootstrap.weekType}
        searchPlaceholder={t('common:actions.search').replace(/\s*\([^)]*\)\s*$/, '')}
        searchShortcut={`${modKey}K`}
        quickAddLabel={t('common:actions.quickAdd')}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenQuickAdd={() => setQuickAddOpen(true)}
      >
        {renderView()}
      </RouterShell>

      <QuickSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectRoute={setActiveRoute}
      />
      <TaskFormModal
        open={quickAddOpen}
        subjects={subjects}
        onClose={() => setQuickAddOpen(false)}
        onSaved={bumpDataRevision}
      />
      {toast ? (
        <Toast
          message={toast.message}
          tone={toast.tone}
          dismissLabel={t('common:actions.close')}
          onDismiss={dismissToast}
        />
      ) : null}
    </>
  );
}
