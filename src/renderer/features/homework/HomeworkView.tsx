import { AnimatePresence, motion } from 'motion/react';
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
import {
  AnimatedCheckbox,
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  Input,
  SegmentedControl,
  Select,
  SkeletonList,
  StrikeText,
  SubjectBadge,
  EASE_OUT_EXPO,
  SPRING_SMOOTH,
  useMotion,
} from '../../ui';
import { TaskDetailModal } from './TaskDetailModal';
import { TaskFormModal } from './TaskFormModal';

export function HomeworkView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);
  const setWizardOpen = useAppStore((s) => s.setWizardOpen);

  const [tasks, setTasks] = useState<TaskWithSubtasksDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'completed' | 'all'>('pending');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'' | TaskPriority>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskWithSubtasksDto | null>(null);
  const [viewingTaskId, setViewingTaskId] = useState<string | null>(null);
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});
  const motionLevel = useMotion();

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
    setLoading(false);
  }, [statusFilter, subjectFilter, priorityFilter]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const viewingTask = viewingTaskId ? (tasks.find((item) => item.id === viewingTaskId) ?? null) : null;
  const nowIso = new Date().toISOString();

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
        <SegmentedControl
          activeId={statusFilter}
          onChange={(id) => setStatusFilter(id as 'pending' | 'completed' | 'all')}
          items={[
            { id: 'pending', label: t('modules:homework.filterPending') },
            { id: 'completed', label: t('modules:homework.filterCompleted') },
            { id: 'all', label: t('modules:homework.filterAll') },
          ]}
        />
        <Button
          variant="primary"
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          <Icon name="plus" size={16} />
          <span>{t('modules:homework.addTask')}</span>
        </Button>
      </div>

      {subjects.length === 0 ? (
        <Card>
          <div className="sp-row" style={{ justifyContent: 'space-between' }}>
            <span className="sp-muted">{t('modules:subjects.emptyDescription')}</span>
            <Button size="sm" variant="secondary" onClick={() => setWizardOpen(true)}>
              {t('modules:subjects.setupCta')}
            </Button>
          </div>
        </Card>
      ) : null}

      <Card>
        <div className="sp-grid-2">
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

      {loading ? (
        <SkeletonList count={4} />
      ) : tasks.length === 0 ? (
        <Card>
          <EmptyState
            icon="homework"
            title={t('modules:homework.empty')}
            action={
              <Button
                variant="primary"
                onClick={() => {
                  setEditingTask(null);
                  setModalOpen(true);
                }}
              >
                <Icon name="plus" size={16} />
                <span>{t('modules:homework.addTask')}</span>
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="sp-stack">
          <AnimatePresence initial={false}>
          {tasks.map((task) => {
            const subj = task.subjectId ? subjectMap.get(task.subjectId) : undefined;
            const doneCount = task.subtasks.filter((s) => s.isCompleted).length;
            const isOverdue = task.status === 'pending' && Boolean(task.dueAt && task.dueAt < nowIso);
            return (
              <motion.div
                key={task.id}
                layout={motionLevel === 'full' ? 'position' : false}
                initial={motionLevel === 'full' ? { opacity: 0, y: 10 } : false}
                animate={{ opacity: 1, y: 0 }}
                {...(motionLevel === 'full' ? { exit: { opacity: 0, scale: 0.98, y: -6 } } : {})}
                transition={motionLevel === 'full' ? SPRING_SMOOTH : { duration: 0.14, ease: EASE_OUT_EXPO }}
              >
              <Card>
                <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
                  <div
                    className="sp-row"
                    style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'nowrap' }}
                  >
                    <div
                      className="sp-row"
                      style={{ flex: 1, minWidth: 0, alignItems: 'flex-start', flexWrap: 'nowrap' }}
                    >
                      <span style={{ marginTop: 2, flexShrink: 0, display: 'inline-flex' }}>
                        <AnimatedCheckbox
                          checked={task.status === 'completed'}
                          ariaLabel={task.title}
                          onChange={() => void handleToggle(task)}
                        />
                      </span>
                      <button
                        type="button"
                        className="sp-task-trigger"
                        onClick={() => setViewingTaskId(task.id)}
                      >
                        <StrikeText
                          checked={task.status === 'completed'}
                          className="sp-truncate"
                          title={task.title}
                        >
                          <strong>{task.title}</strong>
                        </StrikeText>
                        {task.description && task.description.trim() ? (
                          <span className="sp-task-desc-preview" dir="auto">
                            {task.description}
                          </span>
                        ) : null}
                      </button>
                    </div>
                    <div className="sp-row-nowrap" style={{ flexShrink: 0 }}>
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
                          <span className="num">
                            {t('modules:homework.subtaskProgress', {
                              done: doneCount,
                              total: task.subtasks.length,
                            })}
                          </span>
                        </Badge>
                      ) : null}
                      <Button
                        variant="ghost"
                        iconOnly
                        aria-label={t('common:actions.edit')}
                        title={t('common:actions.edit')}
                        onClick={() => {
                          setEditingTask(task);
                          setModalOpen(true);
                        }}
                      >
                        <Icon name="edit" size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        iconOnly
                        aria-label={t('common:actions.delete')}
                        title={t('common:actions.delete')}
                        onClick={async () => {
                          await window.studyPlanner.tasks.delete({ id: task.id });
                          bumpDataRevision();
                        }}
                      >
                        <Icon name="trash" size={16} />
                      </Button>
                    </div>
                  </div>

                  {task.dueAt || task.estimatedMinutes ? (
                    <div className="sp-row" style={{ paddingLeft: 30, gap: 'var(--space-2)' }}>
                      {task.dueAt ? (
                        <span
                          className="sp-caption num"
                          style={{ color: isOverdue ? 'var(--danger)' : 'var(--text-muted)' }}
                        >
                          {formatDateTimeLocal(
                            task.dueAt,
                            (i18n.language as SupportedLocale) || 'en',
                            settings?.general.dateFormat ?? 'auto',
                            settings?.general.timeFormat ?? '24h',
                          )}
                        </span>
                      ) : null}
                      {isOverdue ? <Badge tone="danger">{t('modules:homework.filterOverdue')}</Badge> : null}
                      {task.estimatedMinutes ? (
                        <span className="sp-caption num">
                          {t('modules:homework.estimatedValue', { minutes: task.estimatedMinutes })}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="sp-stack" style={{ paddingLeft: 'var(--space-8)', gap: 'var(--space-2)' }}>
                    {task.subtasks.map((st) => (
                      <div key={st.id} className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
                        <label
                          className="sp-row-nowrap"
                          style={{ cursor: 'pointer', flex: 1, minWidth: 0 }}
                        >
                          <input
                            type="checkbox"
                            style={{ width: 16, height: 16, flexShrink: 0 }}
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
                          <span
                            className="sp-truncate"
                            dir="auto"
                            title={st.title}
                            style={{
                              textDecoration: st.isCompleted ? 'line-through' : 'none',
                              color: st.isCompleted ? 'var(--text-muted)' : 'var(--text)',
                            }}
                          >
                            {st.title}
                          </span>
                        </label>
                        <Button
                          variant="ghost"
                          iconOnly
                          aria-label={t('common:actions.delete')}
                          onClick={async () => {
                            await window.studyPlanner.tasks.deleteSubtask({ id: st.id });
                            bumpDataRevision();
                          }}
                        >
                          <Icon name="close" size={14} />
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
              </motion.div>
            );
          })}
          </AnimatePresence>
        </div>
      )}

      <TaskDetailModal
        task={viewingTask}
        subject={viewingTask?.subjectId ? subjectMap.get(viewingTask.subjectId) : undefined}
        onClose={() => setViewingTaskId(null)}
        onEdit={(tk) => {
          setViewingTaskId(null);
          setEditingTask(tk);
          setModalOpen(true);
        }}
        onChanged={bumpDataRevision}
      />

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
