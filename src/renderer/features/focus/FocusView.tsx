import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTimeLocal } from '../../../shared/i18n/formatters';
import type {
  AppSettings,
  FocusMode,
  FocusSessionDto,
  SubjectDto,
  SupportedLocale,
  TaskWithSubtasksDto,
} from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { useTimerStore } from '../../store/useTimerStore';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  Modal,
  ProgressBar,
  ProgressRing,
  SegmentedControl,
  Select,
  SubjectBadge,
} from '../../ui';
import { FocusBlockerPanel } from './FocusBlockerPanel';

function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')} : ${String(s).padStart(2, '0')}`;
}

export function FocusView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const timer = useTimerStore();
  const [livePct, setLivePct] = useState<number | null>(null);
  const [history, setHistory] = useState<FocusSessionDto[]>([]);
  const [tasks, setTasks] = useState<TaskWithSubtasksDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [shieldModalOpen, setShieldModalOpen] = useState(false);

  const patchSettings = useCallback(async (patch: Partial<AppSettings>): Promise<void> => {
    const res = await window.studyPlanner.settings.update(patch);
    if (res.ok) {
      useAppStore.getState().setSettings(res.data);
    }
  }, []);

  const load = useCallback(async () => {
    const [histRes, taskRes, subjRes] = await Promise.all([
      window.studyPlanner.focus.listHistory({ limit: 20 }),
      window.studyPlanner.tasks.list({ status: 'pending' }),
      window.studyPlanner.subjects.list({ includeArchived: false }),
    ]);
    if (histRes.ok) setHistory(histRes.data);
    if (taskRes.ok) setTasks(taskRes.data);
    if (subjRes.ok) setSubjects(subjRes.data);
  }, []);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  useEffect(() => {
    if (
      !timer.running ||
      timer.targetEndMs === null ||
      document.documentElement.dataset['motion'] === 'off'
    ) {
      setLivePct(null);
      return;
    }
    const endMs = timer.targetEndMs;
    const totalMs = Math.max(1000, timer.plannedMinutes * 60 * 1000);
    let rafId = 0;
    const frame = (): void => {
      const remainingMs = Math.max(0, endMs - Date.now());
      const pct = Math.max(0, Math.min(100, ((totalMs - remainingMs) / totalMs) * 100));
      setLivePct(pct);
      if (remainingMs > 0) {
        rafId = requestAnimationFrame(frame);
      }
    };
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [timer.running, timer.targetEndMs, timer.plannedMinutes]);

  const cfg = settings?.focus ?? {
    workMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakInterval: 4,
    autoStartNext: false,
  };

  const minutesForMode = (m: FocusMode): number => {
    if (m === 'work') return cfg.workMinutes;
    if (m === 'short_break') return cfg.shortBreakMinutes;
    return cfg.longBreakMinutes;
  };

  const blocker = settings?.focus.blocker;
  const guardStatus = timer.guardStatus;
  const isPaused = !timer.running && timer.startedAtIso !== null;
  const isSessionStarted = timer.running || isPaused;

  const modeSummary = (mode: 'allowlist' | 'blocklist' | 'off', count: number): string => {
    if (mode === 'off') return t('modules:focus.shield.modeOff');
    if (mode === 'allowlist') return t('modules:focus.shield.modeAllow', { count });
    return t('modules:focus.shield.modeBlock', { count });
  };

  const totalSec = Math.max(1, timer.plannedMinutes * 60);
  const elapsedPct = Math.max(0, Math.min(100, ((totalSec - timer.remainingSeconds) / totalSec) * 100));
  const isSmoothLive = timer.running && livePct !== null;
  const displayPct = isSmoothLive ? livePct : elapsedPct;

  return (
    <div className="sp-stack" style={{ maxWidth: 720, margin: '0 auto' }}>
      <section className="sp-chapter-night">
        <div className="sp-stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <span className="sp-eyebrow">{t('modules:focus.title')}</span>
          <h2 key={timer.mode} className="sp-display anim-fade-up" style={{ color: 'var(--night-title)' }}>
            {timer.mode === 'work'
              ? t('modules:focus.work')
              : timer.mode === 'short_break'
                ? t('modules:focus.shortBreak')
                : t('modules:focus.longBreak')}
          </h2>
          <SegmentedControl
            activeId={timer.mode}
            onChange={(id) => timer.setMode(id as FocusMode, minutesForMode(id as FocusMode))}
            items={[
              { id: 'work', label: t('modules:focus.work') },
              { id: 'short_break', label: t('modules:focus.shortBreak') },
              { id: 'long_break', label: t('modules:focus.longBreak') },
            ]}
          />

          <div
            className={timer.remainingSeconds === 0 ? 'anim-pulse-once' : undefined}
            style={{ margin: 'var(--space-2) 0' }}
          >
            <ProgressRing percent={displayPct} size={280} strokeWidth={10} smooth={isSmoothLive}>
              <div
                className="num"
                aria-live="off"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '56px',
                  fontWeight: 500,
                  lineHeight: 1,
                  color: '#F2EFE8',
                }}
              >
                {formatMmSs(timer.remainingSeconds)}
              </div>
            </ProgressRing>
          </div>

          <div style={{ width: '100%', maxWidth: 320 }}>
            <ProgressBar variant="stripe" percent={displayPct} smooth={isSmoothLive} />
          </div>

          <div className="sp-row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            {timer.running ? (
              <Button variant="primary" size="lg" onClick={timer.pause}>
                <Icon name="pause" size={18} />
                <span>{t('modules:focus.pause')}</span>
              </Button>
            ) : (
              <Button variant="primary" size="lg" onClick={timer.start}>
                <Icon name="play" size={18} />
                <span>{isPaused ? t('modules:focus.resume') : t('modules:focus.start')}</span>
              </Button>
            )}
            <Button
              variant="secondary"
              size="lg"
              onClick={() => timer.reset(minutesForMode(timer.mode))}
            >
              <Icon name={isSessionStarted ? 'stop' : 'reset'} size={16} />
              <span>{isSessionStarted ? t('modules:focus.stop') : t('modules:focus.reset')}</span>
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={async () => {
                const nowIso = new Date().toISOString();
                await window.studyPlanner.focus.logSession({
                  taskId: timer.taskId,
                  subjectId: timer.subjectId,
                  mode: timer.mode,
                  plannedMinutes: timer.plannedMinutes,
                  actualMinutes: timer.plannedMinutes,
                  startedAt: timer.startedAtIso ?? nowIso,
                  endedAt: nowIso,
                  status: 'completed',
                });
                await window.studyPlanner.focus.notifyComplete({ mode: timer.mode });
                timer.reset(minutesForMode(timer.mode));
                bumpDataRevision();
              }}
            >
              <Icon name="check" size={16} />
              <span>{t('modules:focus.completeNow')}</span>
            </Button>
          </div>

          <div className="sp-grid-2" style={{ width: '100%', textAlign: 'left' }}>
            <Select
              label={t('modules:focus.linkTask')}
              value={timer.taskId ?? ''}
              onChange={(e) => timer.setLink(e.target.value || null, timer.subjectId)}
              options={[
                { value: '', label: t('common:labels.none') },
                ...tasks.map((tk) => ({ value: tk.id, label: tk.title })),
              ]}
            />
            <Select
              label={t('modules:focus.linkSubject')}
              value={timer.subjectId ?? ''}
              onChange={(e) => timer.setLink(timer.taskId, e.target.value || null)}
              options={[
                { value: '', label: t('common:labels.none') },
                ...subjects.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
          </div>
        </div>
      </section>

      {blocker && settings ? (
        <Card title={t('modules:focus.shield.title')}>
          <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
            <div className="sp-blocker-status-bar">
              <div className="sp-row" style={{ gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <Icon name="shield" size={18} />
                <Badge
                  tone={
                    guardStatus?.active
                      ? 'success'
                      : blocker.enabled
                        ? 'accent'
                        : 'neutral'
                  }
                >
                  {guardStatus?.active
                    ? t('modules:focus.shield.active')
                    : blocker.enabled
                      ? t('modules:focus.shield.standby')
                      : t('modules:focus.shield.off')}
                </Badge>
                {guardStatus && guardStatus.blockedCount > 0 ? (
                  <Badge tone="warning">
                    {t('modules:focus.shield.blockedCount', { count: guardStatus.blockedCount })}
                  </Badge>
                ) : null}
              </div>
              <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
                <label className="sp-row" style={{ gap: 'var(--space-2)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={blocker.enabled}
                    onChange={(e) =>
                      void patchSettings({
                        focus: {
                          ...settings.focus,
                          blocker: { ...blocker, enabled: e.target.checked },
                        },
                      })
                    }
                  />
                  <span>{t('modules:focus.shield.enableToggle')}</span>
                </label>
                <Button variant="secondary" size="sm" onClick={() => setShieldModalOpen(true)}>
                  {t('modules:focus.shield.configure')}
                </Button>
              </div>
            </div>

            <div className="sp-row" style={{ gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              <span className="sp-caption">
                {t('modules:focus.shield.appsSummary', {
                  summary: modeSummary(
                    blocker.appMode,
                    blocker.appMode === 'blocklist'
                      ? blocker.blockedApps.length
                      : blocker.allowedApps.length,
                  ),
                })}
              </span>
              <span className="sp-caption">
                {t('modules:focus.shield.webSummary', {
                  summary: modeSummary(
                    blocker.webMode,
                    blocker.webMode === 'allowlist'
                      ? blocker.allowedSites.length
                      : blocker.blockedSites.length,
                  ),
                })}
              </span>
            </div>

            {guardStatus?.lastBlocked ? (
              <span className="sp-muted" style={{ fontSize: 'var(--text-xs)' }}>
                {t('modules:focus.shield.lastBlocked', { target: guardStatus.lastBlocked.target })}
              </span>
            ) : null}

            {guardStatus?.permissionWarning === 'macos_automation' ? (
              <div
                className="sp-row"
                style={{
                  gap: 'var(--space-2)',
                  alignItems: 'flex-start',
                  color: 'var(--warning)',
                  fontSize: 'var(--text-xs)',
                }}
              >
                <Icon name="warning" size={14} />
                <span>{t('modules:focus.shield.macosAutomationWarning')}</span>
              </div>
            ) : null}
          </div>
        </Card>
      ) : null}

      <Card title={t('modules:focus.history')}>
        {history.length === 0 ? (
          <EmptyState icon="focus" title={t('modules:focus.emptyHistory')} />
        ) : (
          <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
            {history.map((s) => {
              const subj = s.subjectId ? subjects.find((x) => x.id === s.subjectId) : undefined;
              return (
                <div key={s.id} className="sp-list-item" style={{ flexWrap: 'nowrap' }}>
                  <span className="sp-row-nowrap" style={{ flex: 1, minWidth: 0 }}>
                    <Badge tone={s.mode === 'work' ? 'accent' : 'success'}>
                      {s.mode === 'work'
                        ? t('modules:focus.work')
                        : s.mode === 'short_break'
                          ? t('modules:focus.shortBreak')
                          : t('modules:focus.longBreak')}
                    </Badge>
                    {subj ? (
                      <SubjectBadge
                        name={subj.name}
                        shortName={subj.shortName}
                        color={subj.color}
                        compact
                      />
                    ) : null}
                    <span className="num sp-truncate">
                      {t('modules:focus.minutesUnit', { count: s.actualMinutes })}
                    </span>
                  </span>
                  <span className="sp-caption num" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                    {formatDateTimeLocal(
                      s.endedAt,
                      (i18n.language as SupportedLocale) || 'en',
                      settings?.general.dateFormat ?? 'auto',
                      settings?.general.timeFormat ?? '24h',
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {settings ? (
        <Modal
          open={shieldModalOpen}
          onClose={() => setShieldModalOpen(false)}
          title={t('modules:focus.shield.title')}
          closeLabel={t('common:actions.close')}
          size="md"
        >
          <FocusBlockerPanel settings={settings} onPatch={patchSettings} />
        </Modal>
      ) : null}
    </div>
  );
}
