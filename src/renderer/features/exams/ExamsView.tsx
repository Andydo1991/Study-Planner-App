import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTimeLocal, formatRelativeDaysLocal } from '../../../shared/i18n/formatters';
import type { ExamWithChecklistDto, SubjectDto, SupportedLocale } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  Input,
  Modal,
  ProgressBar,
  Select,
  SkeletonList,
  Stagger,
  SubjectBadge,
} from '../../ui';
import { ZeroSubjectsEmptyState } from '../subjects/ZeroSubjectsEmptyState';

function daysBetween(targetIso: string, todayIso: string): number {
  const t0 = Date.parse(todayIso.slice(0, 10));
  const t1 = Date.parse(targetIso.slice(0, 10));
  return Math.round((t1 - t0) / 86400000);
}

export function ExamsView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common', 'errors']);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const [exams, setExams] = useState<ExamWithChecklistDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [loading, setLoading] = useState(true);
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
    setLoading(false);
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
  const locale = (i18n.language as SupportedLocale) || 'en';
  const todayIso = bootstrap?.todayIso ?? new Date().toISOString().slice(0, 10);
  const upcoming = exams.filter((e) => e.status === 'upcoming');
  const completed = exams.filter((e) => e.status === 'completed');

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'flex-end' }}>
        <Button
          variant="primary"
          disabled={subjects.length === 0}
          onClick={() => setModalOpen(true)}
        >
          <Icon name="plus" size={16} />
          <span>{t('modules:exams.addExam')}</span>
        </Button>
      </div>

      {loading ? (
        <SkeletonList count={3} />
      ) : subjects.length === 0 ? (
        <ZeroSubjectsEmptyState />
      ) : exams.length === 0 ? (
        <Card>
          <EmptyState
            icon="exams"
            title={t('modules:exams.empty')}
            action={
              <Button variant="primary" onClick={() => setModalOpen(true)}>
                <Icon name="plus" size={16} />
                <span>{t('modules:exams.addExam')}</span>
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="sp-stack">
          {upcoming.length > 0 ? (
            <Stagger className="sp-grid-2">
              {upcoming.map((exam) => {
                const subj = subjectMap.get(exam.subjectId);
                const days = daysBetween(exam.examAt, todayIso);
                const cdTone = days <= 0 ? 'danger' : days <= 3 ? 'warning' : 'accent';
                const examMeta = [
                  formatDateTimeLocal(
                    exam.examAt,
                    locale,
                    settings?.general.dateFormat ?? 'auto',
                    settings?.general.timeFormat ?? '24h',
                  ),
                  `${exam.durationMinutes}m`,
                  exam.paperName,
                  exam.location,
                ]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <Card
                    key={exam.id}
                    title={exam.title}
                    actions={
                      <div className="sp-row-nowrap">
                        <Badge tone={cdTone}>
                          <span className="num">
                            {formatRelativeDaysLocal(exam.examAt, todayIso, locale)}
                          </span>
                        </Badge>
                        <Button
                          variant="ghost"
                          iconOnly
                          aria-label={t('common:actions.delete')}
                          onClick={async () => {
                            await window.studyPlanner.exams.delete({ id: exam.id });
                            bumpDataRevision();
                          }}
                        >
                          <Icon name="trash" size={16} />
                        </Button>
                      </div>
                    }
                  >
                    <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
                      <div className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
                        {subj ? (
                          <SubjectBadge
                            name={subj.name}
                            shortName={subj.shortName}
                            color={subj.color}
                            compact
                          />
                        ) : (
                          <span />
                        )}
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
                          <Icon name="check" size={14} />
                          <span>{t('modules:exams.markCompleted')}</span>
                        </Button>
                      </div>
                      <div className="sp-meta-row" title={examMeta}>
                        <span className="sp-caption num" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                          {formatDateTimeLocal(
                            exam.examAt,
                            locale,
                            settings?.general.dateFormat ?? 'auto',
                            settings?.general.timeFormat ?? '24h',
                          )}{' '}
                          · {exam.durationMinutes}m
                        </span>
                        {exam.paperName ? (
                          <>
                            <span className="sp-meta-sep" aria-hidden="true">
                              ·
                            </span>
                            <span className="sp-caption sp-meta-flex" dir="auto">
                              {exam.paperName}
                            </span>
                          </>
                        ) : null}
                        {exam.location ? (
                          <>
                            <span className="sp-meta-sep" aria-hidden="true">
                              ·
                            </span>
                            <span className="sp-caption sp-meta-keep num" dir="auto">
                              {exam.location}
                            </span>
                          </>
                        ) : null}
                      </div>
                      <ProgressBar
                        percent={exam.readinessPercent}
                        label={t('modules:exams.readiness', { percent: exam.readinessPercent })}
                      />
                      <strong>{t('modules:exams.revisionChecklist')}</strong>
                      {exam.revisionItems.map((item) => (
                        <div key={item.id} className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
                          <label className="sp-row-nowrap" style={{ cursor: 'pointer', flex: 1, minWidth: 0 }}>
                            <input
                              type="checkbox"
                              style={{ width: 16, height: 16, flexShrink: 0 }}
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
                            <span
                              className="sp-truncate"
                              dir="auto"
                              title={item.title}
                              style={{
                                textDecoration: item.isCompleted ? 'line-through' : 'none',
                                color: item.isCompleted ? 'var(--text-muted)' : 'var(--text)',
                              }}
                            >
                              {item.title}
                            </span>
                          </label>
                          <Button
                            variant="ghost"
                            iconOnly
                            aria-label={t('common:actions.delete')}
                            onClick={async () => {
                              await window.studyPlanner.exams.deleteRevisionItem({ id: item.id });
                              bumpDataRevision();
                            }}
                          >
                            <Icon name="close" size={14} />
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
            </Stagger>
          ) : null}

          {completed.length > 0 ? (
            <Card title={t('modules:homework.filterCompleted')}>
              <table className="sp-table">
                <colgroup>
                  <col style={{ width: '42%' }} />
                  <col style={{ width: '24%' }} />
                  <col style={{ width: '24%' }} />
                  <col style={{ width: '56px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>{t('modules:exams.examTitle')}</th>
                    <th>{t('common:labels.subject')}</th>
                    <th>{t('common:labels.date')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {completed.map((exam) => {
                    const subj = subjectMap.get(exam.subjectId);
                    return (
                      <tr key={exam.id}>
                        <td title={exam.title}>{exam.title}</td>
                        <td>
                          {subj ? (
                            <SubjectBadge
                              name={subj.name}
                              shortName={subj.shortName}
                              color={subj.color}
                              compact
                            />
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="num">
                          {formatDateTimeLocal(
                            exam.examAt,
                            locale,
                            settings?.general.dateFormat ?? 'auto',
                            settings?.general.timeFormat ?? '24h',
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <Button
                            variant="ghost"
                            iconOnly
                            aria-label={t('common:actions.delete')}
                            onClick={async () => {
                              await window.studyPlanner.exams.delete({ id: exam.id });
                              bumpDataRevision();
                            }}
                          >
                            <Icon name="trash" size={16} />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          ) : null}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('modules:exams.addExam')}
        closeLabel={t('common:actions.close')}
        size="md"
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
