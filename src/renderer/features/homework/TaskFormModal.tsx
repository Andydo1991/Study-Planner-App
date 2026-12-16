import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SubjectDto, TaskPriority, TaskWithSubtasksDto } from '../../../shared/types/dto';
import { Button, Input, Modal, Select, TextArea } from '../../ui';

interface TaskFormModalProps {
  open: boolean;
  subjects: SubjectDto[];
  editingTask?: TaskWithSubtasksDto | null;
  onClose: () => void;
  onSaved: () => void;
}

export function TaskFormModal({
  open,
  subjects,
  editingTask,
  onClose,
  onSaved,
}: TaskFormModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueLocal, setDueLocal] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setSubjectId(editingTask.subjectId ?? '');
      setPriority(editingTask.priority);
      setDueLocal(editingTask.dueAt ? editingTask.dueAt.slice(0, 16) : '');
      setEstimatedMinutes(editingTask.estimatedMinutes ? String(editingTask.estimatedMinutes) : '');
      setDescription(editingTask.description ?? '');
    } else {
      setTitle('');
      setSubjectId('');
      setPriority('medium');
      setDueLocal('');
      setEstimatedMinutes('');
      setDescription('');
    }
    setError(null);
  }, [open, editingTask]);

  const handleSave = async (): Promise<void> => {
    const dueAt = dueLocal ? new Date(dueLocal).toISOString() : null;
    const est = estimatedMinutes ? Number(estimatedMinutes) : null;
    const res = await window.studyPlanner.tasks.upsert({
      ...(editingTask ? { id: editingTask.id } : {}),
      title,
      subjectId: subjectId || null,
      priority,
      dueAt,
      estimatedMinutes: est && est > 0 ? est : null,
      description: description.trim() || null,
    });
    if (!res.ok) {
      setError(t(res.error.messageKey));
      return;
    }
    onSaved();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? t('modules:homework.editTask') : t('modules:homework.addTask')}
      closeLabel={t('common:actions.close')}
      size="md"
      footer={
        <>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button variant="primary" onClick={() => void handleSave()}>
            {t('common:actions.save')}
          </Button>
        </>
      }
    >
      <div className="sp-stack">
        <Input
          label={t('modules:homework.taskTitle')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="sp-grid-2">
          <Select
            label={t('common:labels.subject')}
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            options={[
              { value: '', label: t('common:labels.none') },
              ...subjects.map((s) => ({
                value: s.id,
                label: s.shortName ? `${s.shortName} — ${s.name}` : s.name,
              })),
            ]}
          />
          <Select
            label={t('modules:homework.priorityLabel')}
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            options={[
              { value: 'low', label: t('modules:homework.priority.low') },
              { value: 'medium', label: t('modules:homework.priority.medium') },
              { value: 'high', label: t('modules:homework.priority.high') },
            ]}
          />
          <Input
            label={t('modules:homework.dueDateTime')}
            type="datetime-local"
            value={dueLocal}
            onChange={(e) => setDueLocal(e.target.value)}
          />
          <Input
            label={t('modules:homework.estimatedMinutes')}
            type="number"
            min={1}
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(e.target.value)}
          />
        </div>
        <TextArea
          label={t('modules:homework.description')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {error ? <p className="sp-error-text">{error}</p> : null}
      </div>
    </Modal>
  );
}
