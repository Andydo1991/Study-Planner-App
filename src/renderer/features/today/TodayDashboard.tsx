import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TodayDashboardDto } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, EmptyState, SubjectBadge } from '../../ui';
import { ZeroSubjectsEmptyState } from '../subjects/ZeroSubjectsEmptyState';

export function TodayDashboard(): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);
  const setActiveRoute = useAppStore((s) => s.setActiveRoute);
  const setQuickAddOpen = useAppStore((s) => s.setQuickAddOpen);

  const [data, setData] = useState<TodayDashboardDto | null>(null);
  const [hasSubjects, setHasSubjects] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!bootstrap) return;
    const [res, subjRes] = await Promise.all([
      window.studyPlanner.today.getDashboard({ dateIso: bootstrap.todayIso }),
      window.studyPlanner.subjects.list({ includeArchived: false }),
    ]);
    if (subjRes.ok) {
      setHasSubjects(subjRes.data.length > 0);
    }
    if (res.ok) {
      setData(res.data);
      setError(null);
    } else {
      setError(res.error.messageKey);
    }
  }, [bootstrap]);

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
      <Card title={t('modules:today.title')}>
        <p className="sp-error-text">{t(error)}</p>
        <Button onClick={() => void load()}>{t('common:actions.reload')}</Button>
      </Card>
    );
  }

  if (!data) {
    return <p className="sp-muted">{t('common:labels.loading')}</p>;
  }

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <div className="sp-row">
          <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>{t('modules:today.title')}</h1>
          <Badge tone="accent">{t('modules:today.weekBadge', { week: data.weekType })}</Badge>
        </div>
        <Button variant="primary" onClick={() => setQuickAddOpen(true)}>
          + {t('common:actions.quickAdd')}
        </Button>
      </div>

      {!hasSubjects ? <ZeroSubjectsEmptyState /> : null}

      <div className="sp-grid-2">
        <Card
          title={t('modules:today.classesTitle')}
          actions={
            <Button size="sm" variant="ghost" onClick={() => setActiveRoute('timetable')}>
              {t('common:nav.timetable')}
            </Button>
          }
        >
          {data.todayClasses.length === 0 ? (
            <EmptyState title={t('modules:today.noClassesToday')} />
          ) : (
            <div className="sp-stack">
              {data.todayClasses.map(({ slot, subject }) => (
                <div key={slot.id} className="sp-row" style={{ justifyContent: 'space-between' }}>
                  <span className="sp-row">
                    <SubjectBadge
                      name={subject.name}
                      shortName={subject.shortName}
                      color={subject.color}
                      compact
                    />
                    <span>{subject.name}</span>
                  </span>
                  <span className="sp-muted">
                    {slot.startTime}–{slot.endTime} ({slot.roomOverride ?? subject.room ?? '—'})
                  </span>
                </div>
              ))}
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
            <div className="sp-stack" style={{ marginBottom: 'var(--space-3)' }}>
              <Badge tone="danger">{t('modules:today.overdueTasks')}</Badge>
              {data.overdueTasks.map((task) => (
                <label key={task.id} className="sp-row" style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={task.status === 'completed'}
                    onChange={() => void toggleTask(task.id, task.status)}
                  />
                  <span>{task.title}</span>
                </label>
              ))}
            </div>
          ) : null}

          {data.dueTodayTasks.length === 0 ? (
            <EmptyState title={t('modules:today.noTasksDue')} />
          ) : (
            <div className="sp-stack">
              {data.dueTodayTasks.map((task) => (
                <label key={task.id} className="sp-row" style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={task.status === 'completed'}
                    onChange={() => void toggleTask(task.id, task.status)}
                  />
                  <span>{task.title}</span>
                </label>
              ))}
            </div>
          )}
        </Card>

        <Card
          title={t('modules:today.upcomingExams')}
          actions={
            <Button size="sm" variant="ghost" onClick={() => setActiveRoute('exams')}>
              {t('common:nav.exams')}
            </Button>
          }
        >
          {data.upcomingExams.length === 0 ? (
            <EmptyState title={t('modules:today.noUpcomingExams')} />
          ) : (
            <div className="sp-stack">
              {data.upcomingExams.map((exam) => (
                <div key={exam.id} className="sp-row" style={{ justifyContent: 'space-between' }}>
                  <span>{exam.title}</span>
                  <Badge tone="warning">
                    {t('modules:exams.readiness', { percent: exam.readinessPercent })}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          title={t('modules:today.ibMilestones')}
          actions={
            <Button size="sm" variant="ghost" onClick={() => setActiveRoute('ib-tracker')}>
              {t('common:nav.ibTracker')}
            </Button>
          }
        >
          {data.nearestMilestones.length === 0 ? (
            <EmptyState title={t('modules:today.noMilestones')} />
          ) : (
            <div className="sp-stack">
              {data.nearestMilestones.map(({ item, milestone }) => (
                <div
                  key={milestone.id}
                  className="sp-row"
                  style={{ justifyContent: 'space-between' }}
                >
                  <span>
                    <Badge>{item.category}</Badge> {milestone.title}
                  </span>
                  <span className="sp-muted">{milestone.dueAt?.slice(0, 10)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
