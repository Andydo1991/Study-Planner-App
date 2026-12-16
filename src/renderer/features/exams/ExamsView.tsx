import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTimeLocal, formatRelativeDaysLocal } from '../../../shared/i18n/formatters';
import type { ExamWithChecklistDto, SubjectDto, SupportedLocale } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, EmptyState, Input, Modal, Select, SubjectBadge } from '../../ui';
import { ZeroSubjectsEmptyState } from '../subjects/ZeroSubjectsEmptyState';

export function ExamsView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const [exams, setExams] = useState<ExamWithChecklistDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [topicDrafts, setTopicDrafts] = useState<Record<string, string>>({});

  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [paperName, setPaperName] = useState('');
  const [examLocal, setExamLocal] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('90');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [examRes, subjRes] = await Promise.all([
      window.studyPlanner.exams.list({ includeCompleted: true }),
      window.studyPlanner.subjects.list({ includeArchived: false }),
    ]);
    if (examRes.ok) setExams(examRes.data);
    if (subjRes.ok) {
      setSubjects(subjRes.data);
      if (!subjectId && subjRes.data[0]) setSubjectId(subjRes.data[0].id);
    }
  }, [subjectId]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const handleSaveExam = async (): Promise<void> => {
    if (!subjectId || !examLocal) {
      setError(t('errors:validation.invalidInput'));
      return;
    }
    const res = await window.studyPlanner.exams.upsert({
      subjectId,
      title,
      paperName: paperName.trim() || null,
      examAt: new Date(examLocal).toISOString(),
      durationMinutes: Number(durationMinutes) || 90,
      location: location.trim() || null,
    });
    if (!res.ok) {
      setError(t(res.error.messageKey));
      return;
    }
    setModalOpen(false);
    setTitle('');
    setPaperName('');
    setLocation('');
    setError(null);
    bumpDataRevision();
  };

  const handleAddTopic = async (examId: string): Promise<void> => {
    const text = (topicDrafts[examId] ?? '').trim();
    if (!text) return;
    await window.studyPlanner.exams.upsertRevisionItem({ examId, title: text });
    setTopicDrafts((p) => ({ ...p, [examId]: '' }));
    bumpDataRevision();
  };

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>{t('modules:exams.title')}</h1>
        <Button
          variant="primary"
          disabled={subjects.length === 0}
          onClick={() => setModalOpen(true)}
        >
          + {t('modules:exams.addExam')}
        </Button>
      </div>

      {subjects.length === 0 ? (
        <ZeroSubjectsEmptyState />
      ) : exams.length === 0 ? (
        <Card>
          <EmptyState title={t('modules:exams.empty')} />
        </Card>
      ) : (
        <div className="sp-stack">
          {exams.map((exam) => {
            const subj = subjectMap.get(exam.subjectId);
            return (
              <Card
                key={exam.id}
                title={exam.title}
                actions={
                  <div className="sp-row">
                    {subj ? (
                      <SubjectBadge
                        name={subj.name}
                        shortName={subj.shortName}
                        color={subj.color}
                        compact
                      />
                    ) : null}
                    <Badge tone="accent">
                      {t('modules:exams.readiness', { percent: exam.readinessPercent })}
                    </Badge>
                    {exam.status === 'upcoming' ? (
                      <Button
                        size="sm"
                        onClick={async () => {
                          await window.studyPlanner.exams.upsert({
                            id: exam.id,
                            subjectId: exam.subjectId,
                            title: exam.title,
                            examAt: exam.examAt,
                            status: 'completed',
                          });
                          bumpDataRevision();
                        }}
                      >
                        {t('modules:exams.markCompleted')}
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await window.studyPlanner.exams.delete({ id: exam.id });
                        bumpDataRevision();
                      }}
                    >
                      {t('common:actions.delete')}
                    </Button>
                  </div>
                }
              >
                <div className="sp-stack">
                  <span className="sp-muted">
                    {formatDateTimeLocal(
                      exam.examAt,
                      (i18n.language as SupportedLocale) || 'en',
                      settings?.general.dateFormat ?? 'auto',
                      settings?.general.timeFormat ?? '24h',
                    )}{' '}
                    (
                    {formatRelativeDaysLocal(
                      exam.examAt,
                      new Date().toISOString(),
                      (i18n.language as SupportedLocale) || 'en',
                    )}
                    ) · {exam.durationMinutes}m{exam.paperName ? ` · ${exam.paperName}` : ''}
                    {exam.location ? ` · ${exam.location}` : ''}
                  </span>
                  <strong>{t('modules:exams.revisionChecklist')}</strong>
                  {exam.revisionItems.map((item) => (
                    <div
                      key={item.id}
                      className="sp-row"
                      style={{ justifyContent: 'space-between' }}
                    >
                      <label className="sp-row" style={{ cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={item.isCompleted}
                          onChange={async () => {
                            await window.studyPlanner.exams.upsertRevisionItem({
                              id: item.id,
                              examId: exam.id,
                              title: item.title,
                              isCompleted: !item.isCompleted,
                            });
                            bumpDataRevision();
                          }}
                        />
                        <span>{item.title}</span>
                      </label>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await window.studyPlanner.exams.deleteRevisionItem({ id: item.id });
                          bumpDataRevision();
                        }}
                      >
                        ×
                      </Button>
                    </div>
                  ))}
                  <div className="sp-row">
                    <Input
                      placeholder={t('modules:exams.addTopicPlaceholder')}
                      value={topicDrafts[exam.id] ?? ''}
                      onChange={(e) => setTopicDrafts((p) => ({ ...p, [exam.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleAddTopic(exam.id);
                      }}
                    />
                    <Button size="sm" onClick={() => void handleAddTopic(exam.id)}>
                      {t('common:actions.add')}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('modules:exams.addExam')}
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setModalOpen(false)}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleSaveExam()}>
              {t('common:actions.save')}
            </Button>
          </>
        }
      >
        <div className="sp-stack">
          <Select
            label={t('common:labels.subject')}
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            options={subjects.map((s) => ({ value: s.id, label: s.name }))}
          />
          <Input
            label={t('modules:exams.examTitle')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="sp-grid-2">
            <Input
              label={t('modules:exams.paper')}
              value={paperName}
              onChange={(e) => setPaperName(e.target.value)}
            />
            <Input
              label={t('modules:exams.examDateTime')}
              type="datetime-local"
              value={examLocal}
              onChange={(e) => setExamLocal(e.target.value)}
            />
            <Input
              label={t('modules:exams.durationMinutes')}
              type="number"
              min={1}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
            />
            <Input
              label={t('modules:exams.location')}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          {error ? <p className="sp-error-text">{error}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
