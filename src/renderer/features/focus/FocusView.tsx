import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTimeLocal } from '../../../shared/i18n/formatters';
import type {
  FocusMode,
  FocusSessionDto,
  SubjectDto,
  SupportedLocale,
  TaskWithSubtasksDto,
} from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { useTimerStore } from '../../store/useTimerStore';
import { Badge, Button, Card, EmptyState, Select, SubjectBadge } from '../../ui';

function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FocusView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const timer = useTimerStore();
  const [history, setHistory] = useState<FocusSessionDto[]>([]);
  const [tasks, setTasks] = useState<TaskWithSubtasksDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);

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

  return (
    <div className="sp-stack">
      <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>{t('modules:focus.title')}</h1>

      <Card>
        <div className="sp-stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <div className="sp-row">
            {(['work', 'short_break', 'long_break'] as FocusMode[]).map((m) => (
              <Button
                key={m}
                size="sm"
                variant={timer.mode === m ? 'primary' : 'secondary'}
                onClick={() => timer.setMode(m, minutesForMode(m))}
              >
                {m === 'work'
                  ? t('modules:focus.work')
                  : m === 'short_break'
                    ? t('modules:focus.shortBreak')
                    : t('modules:focus.longBreak')}
              </Button>
            ))}
          </div>

          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '3.5rem',
              fontWeight: 700,
              margin: 'var(--space-4) 0',
            }}
          >
            {formatMmSs(timer.remainingSeconds)}
          </div>

          <div className="sp-row">
            {timer.running ? (
              <Button variant="primary" onClick={timer.pause}>
                {t('modules:focus.pause')}
              </Button>
            ) : (
              <Button variant="primary" onClick={timer.start}>
                {t('modules:focus.start')}
              </Button>
            )}
            <Button onClick={() => timer.reset(minutesForMode(timer.mode))}>
              {t('modules:focus.reset')}
            </Button>
            <Button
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
              {t('modules:focus.completeNow')}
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
      </Card>

      <Card title={t('modules:focus.history')}>
        {history.length === 0 ? (
          <EmptyState title={t('modules:focus.emptyHistory')} />
        ) : (
          <div className="sp-stack">
            {history.map((s) => {
              const subj = s.subjectId ? subjects.find((x) => x.id === s.subjectId) : undefined;
              return (
                <div key={s.id} className="sp-row" style={{ justifyContent: 'space-between' }}>
                  <span className="sp-row">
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
                    <span>{t('modules:focus.minutesUnit', { count: s.actualMinutes })}</span>
                  </span>
                  <span className="sp-muted">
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
    </div>
  );
}
