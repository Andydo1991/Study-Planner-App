import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRelativeDaysLocal } from '../../../shared/i18n/formatters';
import type {
  SubjectDto,
  SupportedLocale,
  TaskWithSubtasksDto,
  TodayDashboardDto,
} from '../../../shared/types/dto';
import type { ProgramTrackerItemDto } from '../../../shared/types/programs';
import { useAppStore } from '../../store/useAppStore';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Icon,
  ProgressBar,
  ProgressRing,
  SkeletonList,
  Stagger,
} from '../../ui';
import { TaskDetailModal } from '../homework/TaskDetailModal';
import { TaskFormModal } from '../homework/TaskFormModal';
import { ZeroSubjectsEmptyState } from '../subjects/ZeroSubjectsEmptyState';

function daysBetween(targetIso: string, todayIso: string): number {
  const t0 = Date.parse(todayIso.slice(0, 10));
  const t1 = Date.parse(targetIso.slice(0, 10));
  return Math.round((t1 - t0) / 86400000);
}

export function TodayDashboard(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);
  const setActiveRoute = useAppStore((s) => s.setActiveRoute);
  const setQuickAddOpen = useAppStore((s) => s.setQuickAddOpen);

  const [data, setData] = useState<TodayDashboardDto | null>(null);
  const [programMilestones, setProgramMilestones] = useState<
    Array<{ id: string; badge: string; title: string; date: string | null }>
  >([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [hasSubjects, setHasSubjects] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewingTaskId, setViewingTaskId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<TaskWithSubtasksDto | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const load = useCallback(async () => {
    if (!bootstrap) return;
    const primaryProgId = settings?.profile.primaryProgramId ?? 'ib-dp';
    const [res, subjRes, trRes] = await Promise.all([
      window.studyPlanner.today.getDashboard({ dateIso: bootstrap.todayIso }),
      window.studyPlanner.subjects.list({ includeArchived: false }),
      primaryProgId !== 'ib-dp'
        ? window.studyPlanner.programs.listTrackerItems({ programId: primaryProgId })
        : Promise.resolve({ ok: true as const, data: [] as ProgramTrackerItemDto[] }),
    ]);
    if (subjRes.ok) {
      setSubjects(subjRes.data);
      setHasSubjects(subjRes.data.length > 0);
    }
    if (trRes.ok) {
      const nextMs: Array<{ id: string; badge: string; title: string; date: string | null }> = [];
      for (const item of trRes.data) {
        if (item.status === 'completed') continue;
        const openSteps = item.milestones.filter((m) => !m.isCompleted);
        if (openSteps.length > 0) {
          for (const step of openSteps) {
            nextMs.push({
              id: `${item.id}-${step.id}`,
              badge: item.title,
              title: step.title,
              date: step.dueAt?.slice(0, 10) ?? item.targetDate?.slice(0, 10) ?? null,
            });
          }
        } else {
          nextMs.push({
            id: item.id,
            badge: t('modules:programs.milestonesLabel'),
            title: item.title,
            date: item.targetDate?.slice(0, 10) ?? null,
          });
        }
      }
      nextMs.sort((a, b) => (a.date ?? '9999-99-99').localeCompare(b.date ?? '9999-99-99'));
      setProgramMilestones(nextMs.slice(0, 5));
    }
    if (res.ok) {
      setData(res.data);
      setError(null);
    } else {
      setError(res.error.messageKey);
    }
  }, [bootstrap, settings?.profile.primaryProgramId, t]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const toggleTask = async (id: string, current: 'pending' | 'completed'): Promise<void> => {
    const next = current === 'pending' ? 'completed' : 'pending';
    const res = await window.studyPlanner.tasks.toggleStatus({ id, status: next });
    if (res.ok) bumpDataRevision();
  };

  if (error) {
    return (
      <ErrorBanner message={t(error)} retryLabel={t('common:actions.reload')} onRetry={() => void load()} />
    );
  }

  if (!data || !bootstrap) {
    return <SkeletonList count={4} />;
  }

  const locale = (i18n.language as SupportedLocale) || 'en';
  const totalToday = data.dueTodayTasks.length;
  const doneToday = data.dueTodayTasks.filter((tk) => tk.status === 'completed').length;
  const ringPct = totalToday > 0 ? (doneToday / totalToday) * 100 : 100;
  const nowDate = new Date();
  const hour = nowDate.getHours();
  const greetingKey =
    hour < 12
      ? 'modules:today.greetingMorning'
      : hour < 18
        ? 'modules:today.greetingAfternoon'
        : 'modules:today.greetingEvening';
  const nowHm = `${String(nowDate.getHours()).padStart(2, '0')}:${String(nowDate.getMinutes()).padStart(2, '0')}`;
  const urgentExam = data.upcomingExams.find((ex) => {
    const d = daysBetween(ex.examAt, bootstrap.todayIso);
    return d >= 0 && d <= 7;
  });
  const urgentExamDays = urgentExam ? daysBetween(urgentExam.examAt, bootstrap.todayIso) : null;
  const enabledModules = settings?.features?.enabledModules ?? [
    'today',
    'timetable',
    'calendar',
    'homework',
    'exams',
    'grades',
    'focus',
    'ib-tracker',
  ];
  const examsEnabled = enabledModules.includes('exams');
  const trackerEnabled = enabledModules.includes('ib-tracker');
  const primaryProgramId = settings?.profile.primaryProgramId ?? 'ib-dp';
  const primaryProgramObj = bootstrap.programs?.find((p) => p.id === primaryProgramId);
  const showMilestonesCard =
    trackerEnabled &&
    (primaryProgramId === 'ib-dp' ||
      (primaryProgramObj?.definition.trackerTemplates.length ?? 0) > 0 ||
      data.nearestMilestones.length > 0);
  const milestoneTitleKey =
    primaryProgramId === 'ib-dp'
      ? 'modules:today.ibMilestones'
      : 'modules:programs.milestonesLabel';

  return (
    <div className="sp-stack" style={{ gap: 'var(--space-6)' }}>
      <section className="sp-aurora-band">
        <div className="sp-row" style={{ justifyContent: 'space-between' }}>
          <div className="sp-row" style={{ gap: 'var(--space-4)' }}>
            <div className={totalToday > 0 && doneToday === totalToday ? 'anim-pulse-once' : undefined}>
              <ProgressRing percent={ringPct} size={68} strokeWidth={7}>
                <span className="sp-caption num" style={{ fontWeight: 700 }}>
                  {doneToday}/{totalToday}
                </span>
              </ProgressRing>
            </div>
            <div className="sp-stack" style={{ gap: 'var(--space-1)', minWidth: 240 }}>
              <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
                <Badge tone="accent">{t('modules:today.weekBadge', { week: data.weekType })}</Badge>
                {data.overdueTasks.length > 0 ? (
                  <Badge tone="danger">
                    <span className="sp-spark-dot" aria-hidden="true" />
                    {t('modules:today.overdueTasks')}:{' '}
                    <span className="num">{data.overdueTasks.length}</span>
                  </Badge>
                ) : null}
              </div>
              <h2 className="sp-display">{t(greetingKey)}</h2>
              <span className="sp-muted">{t('modules:onboarding.subtitle')}</span>
              <div style={{ maxWidth: 280, marginTop: 'var(--space-1)' }}>
                <ProgressBar variant="stripe" percent={ringPct} />
              </div>
            </div>
          </div>
          <div className="sp-row">
            <Button variant="primary" arrow onClick={() => setActiveRoute('focus')}>
              <Icon name="focus" size={16} />
              <span>{t('modules:focus.title')}</span>
            </Button>
            <Button variant="secondary" onClick={() => setQuickAddOpen(true)}>
              <Icon name="plus" size={16} />
              <span>{t('common:actions.quickAdd')}</span>
            </Button>
          </div>
        </div>
      </section>

      {examsEnabled && urgentExam && urgentExamDays !== null ? (
        <section className="sp-chapter-wine">
          <div className="sp-row" style={{ justifyContent: 'space-between' }}>
            <div className="sp-stack" style={{ gap: 'var(--space-2)', flex: '1 1 280px' }}>
              <span className="sp-eyebrow" style={{ color: 'var(--wine-title)' }}>
                {t('modules:today.upcomingExams')}
              </span>
              <h3 className="sp-display" style={{ color: 'var(--wine-title)' }}>
                {t('modules:today.examChapterTitle')}
              </h3>
              <p className="sp-muted sp-truncate" style={{ margin: 0 }} title={urgentExam.title}>
                {urgentExam.title} ·{' '}
                {formatRelativeDaysLocal(urgentExam.examAt, bootstrap.todayIso, locale)}
              </p>
              <div style={{ maxWidth: 320 }}>
                <ProgressBar
                  percent={urgentExam.readinessPercent}
                  label={t('modules:exams.readiness', { percent: urgentExam.readinessPercent })}
                />
              </div>
            </div>
            <div className="sp-row" style={{ gap: 'var(--space-4)' }}>
              <div style={{ textAlign: 'right' }}>
                <div className="sp-stat-value num" style={{ color: 'var(--wine-title)' }}>
                  {urgentExamDays}
                </div>
                <span className="sp-caption">
                  {formatRelativeDaysLocal(urgentExam.examAt, bootstrap.todayIso, locale)}
                </span>
              </div>
              <Button arrow onClick={() => setActiveRoute('exams')}>
                {t('modules:today.examChapterAction')}
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      {!hasSubjects ? <ZeroSubjectsEmptyState /> : null}

      <Stagger className="sp-grid-3">
        <Card
          title={t('modules:today.classesTitle')}
          actions={
            <Button size="sm" variant="ghost" onClick={() => setActiveRoute('timetable')}>
              {t('common:nav.timetable')}
            </Button>
          }
        >
          {data.todayClasses.length === 0 ? (
            <EmptyState icon="timetable" title={t('modules:today.noClassesToday')} />
          ) : (
            <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
              {data.todayClasses.map(({ slot, subject }) => {
                const isNow = slot.startTime <= nowHm && nowHm < slot.endTime;
                const room = slot.roomOverride ?? subject.room;
                const timeText = `${slot.startTime}–${slot.endTime}`;
                return (
                  <div
                    key={slot.id}
                    className="sp-list-item"
                    style={
                      {
                        flexWrap: 'nowrap',
                        '--subject-color': subject.color,
                        ...(isNow ? { background: 'var(--primary-tint)', borderColor: 'var(--primary)' } : {}),
                      } as CSSProperties
                    }
                  >
                    <div className="sp-row-nowrap" style={{ flex: 1, minWidth: 0 }}>
                      {isNow ? <span className="sp-spark-dot" aria-hidden="true" /> : <span className="subject-dot" />}
                      <strong dir="auto" className="sp-truncate" title={subject.name}>
                        {subject.name}
                      </strong>
                      {isNow ? <Badge tone="warning">{t('modules:today.nowLabel')}</Badge> : null}
                    </div>
                    <span
                      className="sp-row-nowrap"
                      style={{ gap: 4, flexShrink: 0, maxWidth: '52%' }}
                      title={room ? `${timeText} (${room})` : timeText}
                    >
                      <span className="sp-caption num" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                        {timeText}
                      </span>
                      {room ? (
                        <span className="sp-caption num sp-truncate" style={{ maxWidth: 96 }} dir="auto">
                          ({room})
                        </span>
                      ) : null}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card
          title={t('modules:today.dueToday')}
          actions={
            <Button size="sm" variant="ghost" onClick={() => setActiveRoute('homework')}>
              {t('common:nav.homework')}
            </Button>
          }
        >
          {data.overdueTasks.length > 0 ? (
            <div className="sp-stack" style={{ gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
              <Badge tone="danger">{t('modules:today.overdueTasks')}</Badge>
              {data.overdueTasks.map((task) => (
                <div
                  key={task.id}
                  className="sp-list-item"
                  style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}
                >
                  <div
                    className="sp-row"
                    style={{ gap: 'var(--space-2)', flex: 1, minWidth: 0, alignItems: 'flex-start', flexWrap: 'nowrap' }}
                  >
                    <input
                      type="checkbox"
                      style={{ width: 18, height: 18, marginTop: 2, flexShrink: 0, cursor: 'pointer' }}
                      aria-label={task.title}
                      checked={task.status === 'completed'}
                      onChange={() => void toggleTask(task.id, task.status)}
                    />
                    <button
                      type="button"
                      className="sp-task-trigger"
                      onClick={() => setViewingTaskId(task.id)}
                    >
                      <span dir="auto" className="sp-truncate" style={{ width: '100%' }} title={task.title}>
                        {task.title}
                      </span>
                      {task.description && task.description.trim() ? (
                        <span className="sp-task-desc-preview sp-task-desc-preview-1" dir="auto">
                          {task.description}
                        </span>
                      ) : null}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {data.dueTodayTasks.length === 0 ? (
            <EmptyState icon="homework" title={t('modules:today.noTasksDue')} />
          ) : (
            <div className="sp-divider-list">
              {data.dueTodayTasks.map((task) => (
                <div
                  key={task.id}
                  className="sp-divider-row"
                  style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}
                >
                  <div
                    className="sp-row"
                    style={{ gap: 'var(--space-2)', flex: 1, minWidth: 0, alignItems: 'flex-start', flexWrap: 'nowrap' }}
                  >
                    <input
                      type="checkbox"
                      style={{ width: 18, height: 18, marginTop: 2, flexShrink: 0, cursor: 'pointer' }}
                      aria-label={task.title}
                      checked={task.status === 'completed'}
                      onChange={() => void toggleTask(task.id, task.status)}
                    />
                    <button
                      type="button"
                      className="sp-task-trigger"
                      onClick={() => setViewingTaskId(task.id)}
                    >
                      <span
                        dir="auto"
                        className="sp-truncate"
                        title={task.title}
                        style={{
                          width: '100%',
                          textDecoration: task.status === 'completed' ? 'line-through' : 'none',
                          color: task.status === 'completed' ? 'var(--text-muted)' : 'var(--text)',
                        }}
                      >
                        {task.title}
                      </span>
                      {task.description && task.description.trim() ? (
                        <span className="sp-task-desc-preview sp-task-desc-preview-1" dir="auto">
                          {task.description}
                        </span>
                      ) : null}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {examsEnabled ? (
          <Card
            className="sp-card-exam"
            title={t('modules:today.upcomingExams')}
            actions={
              <Button size="sm" variant="ghost" onClick={() => setActiveRoute('exams')}>
                {t('common:nav.exams')}
              </Button>
            }
          >
            {data.upcomingExams.length === 0 ? (
              <EmptyState icon="exams" title={t('modules:today.noUpcomingExams')} />
            ) : (
              <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
                {data.upcomingExams.map((exam) => {
                  const days = daysBetween(exam.examAt, bootstrap.todayIso);
                  const tone = days <= 0 ? 'danger' : days <= 3 ? 'warning' : 'neutral';
                  return (
                    <div key={exam.id} className="sp-list-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                      <div className="sp-row-nowrap" style={{ justifyContent: 'space-between', width: '100%' }}>
                        <strong className="sp-truncate" dir="auto" title={exam.title}>
                          {exam.title}
                        </strong>
                        <Badge tone={tone}>
                          <span className="num">
                            {formatRelativeDaysLocal(exam.examAt, bootstrap.todayIso, locale)}
                          </span>
                        </Badge>
                      </div>
                      <ProgressBar
                        percent={exam.readinessPercent}
                        label={t('modules:exams.readiness', { percent: exam.readinessPercent })}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        ) : null}
      </Stagger>

      {showMilestonesCard ? (
        <Card
          className="sp-card-review"
          title={t(milestoneTitleKey)}
          actions={
            <Button size="sm" variant="ghost" onClick={() => setActiveRoute('ib-tracker')}>
              {primaryProgramObj
                ? t(primaryProgramObj.definition.terminology.trackerTitleKey)
                : t('common:nav.ibTracker')}
            </Button>
          }
        >
          {(() => {
            const rows =
              primaryProgramId === 'ib-dp'
                ? data.nearestMilestones.map(({ item, milestone }) => ({
                    id: milestone.id,
                    badge: item.category,
                    title: milestone.title,
                    date: milestone.dueAt?.slice(0, 10) ?? null,
                  }))
                : programMilestones;
            if (rows.length === 0) {
              return <EmptyState icon="ib-tracker" title={t('modules:today.noMilestones')} />;
            }
            return (
              <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
                {rows.map((row) => (
                  <div key={row.id} className="sp-list-item" style={{ flexWrap: 'nowrap' }}>
                    <span className="sp-row-nowrap" style={{ flex: 1, minWidth: 0 }}>
                      <Badge tone="accent">{row.badge}</Badge>
                      <strong className="sp-truncate" dir="auto" title={row.title}>
                        {row.title}
                      </strong>
                    </span>
                    <span className="sp-caption num" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                      {row.date ?? '—'}
                    </span>
                  </div>
                ))}
              </div>
            );
          })()}
        </Card>
      ) : null}

      {(() => {
        const viewingTask = viewingTaskId
          ? ([...data.overdueTasks, ...data.dueTodayTasks].find((tk) => tk.id === viewingTaskId) ??
            null)
          : null;
        const subjectMap = new Map(subjects.map((s) => [s.id, s]));
        return (
          <>
            <TaskDetailModal
              task={viewingTask}
              subject={viewingTask?.subjectId ? subjectMap.get(viewingTask.subjectId) : undefined}
              onClose={() => setViewingTaskId(null)}
              onEdit={(tk) => {
                setViewingTaskId(null);
                setEditingTask(tk);
                setTaskModalOpen(true);
              }}
              onChanged={bumpDataRevision}
            />
            <TaskFormModal
              open={taskModalOpen}
              subjects={subjects}
              editingTask={editingTask}
              onClose={() => setTaskModalOpen(false)}
              onSaved={bumpDataRevision}
            />
          </>
        );
      })()}
    </div>
  );
}
