import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTimeLocal } from '../../../shared/i18n/formatters';
import type { SubjectDto, SupportedLocale, TaskWithSubtasksDto } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { AnimatedCheckbox, Badge, Button, Icon, Input, Modal, StrikeText, SubjectBadge } from '../../ui';

export interface TaskDetailModalProps {
  task: TaskWithSubtasksDto | null;
  subject?: SubjectDto | undefined;
  onClose: () => void;
  onEdit: (task: TaskWithSubtasksDto) => void;
  onChanged: () => void;
}

export function TaskDetailModal({
  task,
  subject,
  onClose,
  onEdit,
  onChanged,
}: TaskDetailModalProps): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const settings = useAppStore((s) => s.settings);
  const [subtaskDraft, setSubtaskDraft] = useState('');

  useEffect(() => {
    setSubtaskDraft('');
  }, [task?.id]);

  const locale = (i18n.language as SupportedLocale) || 'en';
  const dateFormat = settings?.general.dateFormat ?? 'auto';
  const timeFormat = settings?.general.timeFormat ?? '24h';
  const nowIso = new Date().toISOString();

  const handleToggleStatus = async (): Promise<void> => {
    if (!task) return;
    const next = task.status === 'pending' ? 'completed' : 'pending';
    const res = await window.studyPlanner.tasks.toggleStatus({ id: task.id, status: next });
    if (res.ok) onChanged();
  };

  const handleAddSubtask = async (): Promise<void> => {
    if (!task) return;
    const title = subtaskDraft.trim();
    if (!title) return;
    const res = await window.studyPlanner.tasks.upsertSubtask({ taskId: task.id, title });
    if (res.ok) {
      setSubtaskDraft('');
      onChanged();
    }
  };

  const handleDelete = async (): Promise<void> => {
    if (!task) return;
    const res = await window.studyPlanner.tasks.delete({ id: task.id });
    if (res.ok) {
      onChanged();
      onClose();
    }
  };

  const isCompleted = task?.status === 'completed';
  const isOverdue = Boolean(task && task.status === 'pending' && task.dueAt && task.dueAt < nowIso);
  const doneCount = task ? task.subtasks.filter((st) => st.isCompleted).length : 0;

  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      title={t('modules:homework.taskDetails')}
      closeLabel={t('common:actions.close')}
      size="md"
      footer={
        task ? (
          <>
            <Button
              variant="danger"
              style={{ marginRight: 'auto' }}
              onClick={() => void handleDelete()}
            >
              <Icon name="trash" size={14} />
              <span>{t('common:actions.delete')}</span>
            </Button>
            <Button onClick={() => onEdit(task)}>
              <Icon name="edit" size={14} />
              <span>{t('common:actions.edit')}</span>
            </Button>
            <Button variant="primary" onClick={onClose}>
              {t('common:actions.close')}
            </Button>
          </>
        ) : undefined
      }
    >
      {task ? (
        <div className="sp-stack" style={{ gap: 'var(--space-4)' }}>
          <div className="sp-row" style={{ alignItems: 'flex-start', gap: 'var(--space-2)' }}>
            <span style={{ marginTop: 3, flexShrink: 0, display: 'inline-flex' }}>
              <AnimatedCheckbox
                checked={isCompleted}
                ariaLabel={
                  isCompleted ? t('modules:homework.markPending') : t('modules:homework.markComplete')
                }
                onChange={() => void handleToggleStatus()}
              />
            </span>
            <StrikeText checked={isCompleted}>
              <strong
                style={{
                  fontSize: 'var(--text-lg)',
                  lineHeight: 1.35,
                  wordBreak: 'break-word',
                }}
              >
                {task.title}
              </strong>
            </StrikeText>
          </div>

          <div className="sp-task-detail-meta">
            {subject ? (
              <SubjectBadge
                name={subject.name}
                shortName={subject.shortName}
                color={subject.color}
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
            {isOverdue ? <Badge tone="danger">{t('modules:homework.filterOverdue')}</Badge> : null}
            {task.dueAt ? (
              <span
                className="sp-caption num"
                style={{ color: isOverdue ? 'var(--danger)' : 'var(--text-muted)' }}
              >
                {formatDateTimeLocal(task.dueAt, locale, dateFormat, timeFormat)}
              </span>
            ) : (
              <span className="sp-caption">{t('modules:homework.noDueDate')}</span>
            )}
            {task.estimatedMinutes ? (
              <Badge tone="neutral">
                <span className="num">
                  {t('modules:homework.estimatedValue', { minutes: task.estimatedMinutes })}
                </span>
              </Badge>
            ) : null}
          </div>

          <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
            <span className="sp-eyebrow">{t('modules:homework.description')}</span>
            {task.description && task.description.trim() ? (
              <div className="sp-task-detail-desc" dir="auto">
                {task.description}
              </div>
            ) : (
              <p className="sp-muted" style={{ margin: 0 }}>
                {t('modules:homework.noDescription')}
              </p>
            )}
          </div>

          <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
            <div className="sp-row" style={{ justifyContent: 'space-between' }}>
              <span className="sp-eyebrow">{t('modules:homework.subtasks')}</span>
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
            </div>
            {task.subtasks.map((st) => (
              <div key={st.id} className="sp-row" style={{ justifyContent: 'space-between' }}>
                <div
                  className="sp-row"
                  style={{ gap: 'var(--space-2)', flex: 1, minWidth: 0 }}
                >
                  <AnimatedCheckbox
                    size="sm"
                    checked={st.isCompleted}
                    ariaLabel={st.title}
                    onChange={async () => {
                      await window.studyPlanner.tasks.upsertSubtask({
                        id: st.id,
                        taskId: task.id,
                        title: st.title,
                        isCompleted: !st.isCompleted,
                      });
                      onChanged();
                    }}
                  />
                  <StrikeText checked={st.isCompleted}>
                    {st.title}
                  </StrikeText>
                </div>
                <Button
                  variant="ghost"
                  iconOnly
                  aria-label={t('common:actions.delete')}
                  onClick={async () => {
                    await window.studyPlanner.tasks.deleteSubtask({ id: st.id });
                    onChanged();
                  }}
                >
                  <Icon name="close" size={14} />
                </Button>
              </div>
            ))}
            <div className="sp-row">
              <Input
                placeholder={t('modules:homework.addSubtaskPlaceholder')}
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleAddSubtask();
                }}
              />
              <Button size="sm" onClick={() => void handleAddSubtask()}>
                {t('common:actions.add')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
