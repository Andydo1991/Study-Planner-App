import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTimeLocal } from '../../../shared/i18n/formatters';
import type {
  SubjectDto,
  SupportedLocale,
  TaskPriority,
  TaskWithSubtasksDto,
} from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, EmptyState, Input, Select, SubjectBadge } from '../../ui';
import { TaskFormModal } from './TaskFormModal';

export function HomeworkView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);
  const setWizardOpen = useAppStore((s) => s.setWizardOpen);

  const [tasks, setTasks] = useState<TaskWithSubtasksDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'completed' | 'all'>('pending');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'' | TaskPriority>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskWithSubtasksDto | null>(null);
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const [tasksRes, subjRes] = await Promise.all([
      window.studyPlanner.tasks.list({
        status: statusFilter,
        ...(subjectFilter ? { subjectId: subjectFilter } : {}),
        ...(priorityFilter ? { priority: priorityFilter } : {}),
      }),
      window.studyPlanner.subjects.list({ includeArchived: false }),
    ]);
    if (tasksRes.ok) setTasks(tasksRes.data);
    if (subjRes.ok) setSubjects(subjRes.data);
  }, [statusFilter, subjectFilter, priorityFilter]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const handleToggle = async (task: TaskWithSubtasksDto): Promise<void> => {
    const next = task.status === 'pending' ? 'completed' : 'pending';
    await window.studyPlanner.tasks.toggleStatus({ id: task.id, status: next });
    bumpDataRevision();
  };

  const handleAddSubtask = async (taskId: string): Promise<void> => {
    const text = (subtaskDrafts[taskId] ?? '').trim();
    if (!text) return;
    const res = await window.studyPlanner.tasks.upsertSubtask({ taskId, title: text });
    if (res.ok) {
      setSubtaskDrafts((prev) => ({ ...prev, [taskId]: '' }));
      bumpDataRevision();
    }
  };

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>{t('modules:homework.title')}</h1>
        <Button
          variant="primary"
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          + {t('modules:homework.addTask')}
        </Button>
      </div>

      {subjects.length === 0 ? (
        <div className="sp-row" style={{ justifyContent: 'space-between' }}>
          <span className="sp-muted">{t('modules:subjects.emptyDescription')}</span>
          <Button size="sm" variant="secondary" onClick={() => setWizardOpen(true)}>
            {t('modules:subjects.setupCta')}
          </Button>
        </div>
      ) : null}

      <Card>
        <div className="sp-row">
          <Select
            label={t('modules:homework.filterStatus')}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'pending' | 'completed' | 'all')}
            options={[
              { value: 'pending', label: t('modules:homework.filterPending') },
              { value: 'completed', label: t('modules:homework.filterCompleted') },
              { value: 'all', label: t('modules:homework.filterAll') },
            ]}
          />
          <Select
            label={t('common:labels.subject')}
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            options={[
              { value: '', label: t('common:labels.all') },
              ...subjects.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
          <Select
            label={t('modules:homework.priorityLabel')}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as '' | TaskPriority)}
            options={[
              { value: '', label: t('common:labels.all') },
              { value: 'high', label: t('modules:homework.priority.high') },
              { value: 'medium', label: t('modules:homework.priority.medium') },
              { value: 'low', label: t('modules:homework.priority.low') },
            ]}
          />
        </div>
      </Card>

      {tasks.length === 0 ? (
        <Card>
          <EmptyState title={t('modules:homework.empty')} />
        </Card>
      ) : (
        <div className="sp-stack">
          {tasks.map((task) => {
            const subj = task.subjectId ? subjectMap.get(task.subjectId) : undefined;
            const doneCount = task.subtasks.filter((s) => s.isCompleted).length;
            return (
              <Card key={task.id}>
                <div className="sp-stack">
                  <div className="sp-row" style={{ justifyContent: 'space-between' }}>
                    <label className="sp-row" style={{ cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={task.status === 'completed'}
                        onChange={() => void handleToggle(task)}
                      />
                      <strong
                        style={{
                          textDecoration: task.status === 'completed' ? 'line-through' : 'none',
                        }}
                      >
                        {task.title}
                      </strong>
                    </label>
                    <div className="sp-row">
                      {subj ? (
                        <SubjectBadge
                          name={subj.name}
                          shortName={subj.shortName}
                          color={subj.color}
                          compact
                        />
                      ) : null}
                      <Badge
                        tone={
                          task.priority === 'high'
                            ? 'danger'
                            : task.priority === 'medium'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {t(`modules:homework.priority.${task.priority}`)}
                      </Badge>
                      {task.subtasks.length > 0 ? (
                        <Badge tone="accent">
                          {t('modules:homework.subtaskProgress', {
                            done: doneCount,
                            total: task.subtasks.length,
                          })}
                        </Badge>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingTask(task);
                          setModalOpen(true);
                        }}
                      >
                        {t('common:actions.edit')}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await window.studyPlanner.tasks.delete({ id: task.id });
                          bumpDataRevision();
                        }}
                      >
                        {t('common:actions.delete')}
                      </Button>
                    </div>
                  </div>

                  {task.dueAt ? (
                    <span className="sp-muted">
                      {formatDateTimeLocal(
                        task.dueAt,
                        (i18n.language as SupportedLocale) || 'en',
                        settings?.general.dateFormat ?? 'auto',
                        settings?.general.timeFormat ?? '24h',
                      )}
                    </span>
                  ) : null}

                  <div className="sp-stack" style={{ paddingLeft: 'var(--space-4)' }}>
                    {task.subtasks.map((st) => (
                      <div
                        key={st.id}
                        className="sp-row"
                        style={{ justifyContent: 'space-between' }}
                      >
                        <label className="sp-row" style={{ cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={st.isCompleted}
                            onChange={async () => {
                              await window.studyPlanner.tasks.upsertSubtask({
                                id: st.id,
                                taskId: task.id,
                                title: st.title,
                                isCompleted: !st.isCompleted,
                              });
                              bumpDataRevision();
                            }}
                          />
                          <span>{st.title}</span>
                        </label>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await window.studyPlanner.tasks.deleteSubtask({ id: st.id });
                            bumpDataRevision();
                          }}
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                    <div className="sp-row">
                      <Input
                        placeholder={t('modules:homework.addSubtaskPlaceholder')}
                        value={subtaskDrafts[task.id] ?? ''}
                        onChange={(e) =>
                          setSubtaskDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleAddSubtask(task.id);
                        }}
                      />
                      <Button size="sm" onClick={() => void handleAddSubtask(task.id)}>
                        {t('common:actions.add')}
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <TaskFormModal
        open={modalOpen}
        subjects={subjects}
        editingTask={editingTask}
        onClose={() => setModalOpen(false)}
        onSaved={bumpDataRevision}
      />
    </div>
  );
}
