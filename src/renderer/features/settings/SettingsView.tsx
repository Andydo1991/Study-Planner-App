import gsap from 'gsap';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DataPathsDto, NotificationStatusDto } from '../../../shared/types/api';
import type { AppSettings, BackupFileInfo } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { useMotion } from '../../ui/motion';
import { SubjectsManager } from '../subjects/SubjectsManager';
import { DataSettingsTab } from './DataSettingsTab';
import { ProgramSettingsTab } from './ProgramSettingsTab';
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
  | 'programs'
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
  'programs',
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

  const motionLevel = useMotion();
  const ready = Boolean(settings && bootstrap);
  const activeGroup: SettingsGroup = GROUPS.includes(settingsTab as SettingsGroup)
    ? (settingsTab as SettingsGroup)
    : 'general';
  const [notifStatus, setNotifStatus] = useState<NotificationStatusDto | null>(null);
  const [backups, setBackups] = useState<BackupFileInfo[]>([]);
  const [paths, setPaths] = useState<DataPathsDto | null>(null);

  const navRef = useRef<HTMLElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const indicatorInitRef = useRef(false);
  const btnRefs = useRef<Map<SettingsGroup, HTMLButtonElement>>(new Map());
  const panelRef = useRef<HTMLDivElement | null>(null);
  const prevGroupRef = useRef<SettingsGroup | null>(null);

  const refreshBackups = useCallback(async () => {
    const res = await window.studyPlanner.data.listBackups();
    if (res.ok) setBackups(res.data);
  }, []);

  const positionIndicator = useCallback(
    (animateSlide: boolean) => {
      const btn = btnRefs.current.get(activeGroup);
      const pill = indicatorRef.current;
      if (!btn || !pill) return;

      pill.style.opacity = '1';
      if (!animateSlide || !indicatorInitRef.current || motionLevel === 'off') {
        gsap.set(pill, { y: btn.offsetTop, height: btn.offsetHeight });
        indicatorInitRef.current = true;
        return;
      }
      gsap.to(pill, {
        y: btn.offsetTop,
        height: btn.offsetHeight,
        duration: motionLevel === 'reduced' ? 0.18 : 0.34,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    },
    [activeGroup, motionLevel],
  );

  useLayoutEffect(() => {
    if (!ready) return;
    positionIndicator(true);
  }, [positionIndicator, ready]);

  useEffect(() => {
    if (!ready) return;
    const navEl = navRef.current;
    if (!navEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => positionIndicator(false));
    ro.observe(navEl);
    return () => ro.disconnect();
  }, [positionIndicator, ready]);

  useLayoutEffect(() => {
    if (!ready) return;
    if (prevGroupRef.current === null) {
      prevGroupRef.current = activeGroup;
      return;
    }
    if (prevGroupRef.current === activeGroup) return;
    prevGroupRef.current = activeGroup;
    if (motionLevel === 'off' || !panelRef.current) return;

    const el = panelRef.current;
    const ctx = gsap.context(() => {
      if (motionLevel === 'reduced') {
        gsap.fromTo(
          el,
          { opacity: 0 },
          { opacity: 1, duration: 0.18, ease: 'power2.out', clearProps: 'opacity' },
        );
      } else {
        gsap.fromTo(
          el,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.34,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
        );
      }
    });
    return () => ctx.revert();
  }, [activeGroup, motionLevel, ready]);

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
      <nav
        ref={navRef}
        className="sp-nav sp-stack"
        style={{ gap: 'var(--space-1)' }}
        aria-label={t('settings:title')}
      >
        <span
          ref={indicatorRef}
          className="sp-nav-indicator"
          aria-hidden="true"
          style={{ opacity: 0 }}
        />
        {GROUPS.map((g) => (
          <button
            key={g}
            ref={(el) => {
              if (el) btnRefs.current.set(g, el);
              else btnRefs.current.delete(g);
            }}
            type="button"
            aria-current={activeGroup === g ? 'true' : undefined}
            className={`sp-nav-btn ${activeGroup === g ? 'is-active' : ''}`}
            onClick={() => setSettingsTab(g)}
          >
            <span className="sp-nav-label">{t(`settings:groups.${g}`)}</span>
          </button>
        ))}
      </nav>

      <div ref={panelRef} key={activeGroup}>
          {activeGroup === 'general' ? (
            <GeneralSettingsTab
              settings={settings}
              hasTray={bootstrap.hasTray}
              notifStatus={notifStatus}
              onPatch={handlePatch}
              onTestNotification={handleTestNotification}
            />
          ) : null}
          {activeGroup === 'programs' ? (
            <ProgramSettingsTab settings={settings} onPatch={handlePatch} />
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
