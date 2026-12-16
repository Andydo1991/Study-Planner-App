import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AssessmentType, GradesSummaryDto, IbCoreGrade } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, Input, Modal, Select, SubjectBadge } from '../../ui';
import { ZeroSubjectsEmptyState } from '../subjects/ZeroSubjectsEmptyState';

const CORE_GRADES: IbCoreGrade[] = ['A', 'B', 'C', 'D', 'E'];

export function GradesView(): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const [summary, setSummary] = useState<GradesSummaryDto | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [assessmentType, setAssessmentType] = useState<AssessmentType>('test');
  const [ibGrade, setIbGrade] = useState('');
  const [score, setScore] = useState('');
  const [maxScore, setMaxScore] = useState('100');
  const [isPredicted, setIsPredicted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await window.studyPlanner.grades.getSummary();
    if (res.ok) {
      setSummary(res.data);
      if (!subjectId && res.data.subjects[0]) {
        setSubjectId(res.data.subjects[0].subject.id);
      }
    }
  }, [subjectId]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const handleCoreBonus = async (eeGrade: IbCoreGrade, tokGrade: IbCoreGrade): Promise<void> => {
    await window.studyPlanner.grades.setCoreBonus({ eeGrade, tokGrade });
    bumpDataRevision();
  };

  const handleSaveGrade = async (): Promise<void> => {
    const res = await window.studyPlanner.grades.upsert({
      subjectId,
      title,
      assessmentType,
      ibGrade: ibGrade ? Number(ibGrade) : null,
      score: score ? Number(score) : null,
      maxScore: score && maxScore ? Number(maxScore) : null,
      isPredicted,
    });
    if (!res.ok) {
      setError(t(res.error.messageKey));
      return;
    }
    setModalOpen(false);
    setTitle('');
    setIbGrade('');
    setScore('');
    setError(null);
    bumpDataRevision();
  };

  if (!summary) return <p className="sp-muted">{t('common:labels.loading')}</p>;

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>{t('modules:grades.title')}</h1>
        <Button
          variant="primary"
          disabled={summary.subjects.length === 0}
          onClick={() => setModalOpen(true)}
        >
          + {t('modules:grades.addAssessment')}
        </Button>
      </div>

      {summary.showIbTotal ? (
        <Card>
          <div className="sp-stack">
            <div className="sp-row" style={{ justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 'var(--text-xl)' }}>
                {t('modules:grades.predictedTotal', { score: summary.predictedTotal })}
              </strong>
              <div className="sp-row">
                <Badge tone="accent">
                  {t('modules:grades.subjectPoints', {
                    points: summary.subjectPointsTotal,
                    count: summary.enteredSubjectsCount,
                  })}
                </Badge>
                <Badge tone="success">
                  {t('modules:grades.coreBonus', { bonus: summary.coreBonusPoints })}
                </Badge>
              </div>
            </div>

            {summary.countedSubjectsWarning ? (
              <p className="sp-muted" style={{ margin: 0, color: 'var(--status-warning)' }}>
                {t('modules:grades.countedWarning', { count: summary.countedSubjectsCount })}
              </p>
            ) : null}

            <div className="sp-grid-2">
              <Select
                label={t('modules:grades.eeGrade')}
                value={summary.eeGrade}
                onChange={(e) =>
                  void handleCoreBonus(e.target.value as IbCoreGrade, summary.tokGrade)
                }
                options={CORE_GRADES.map((g) => ({ value: g, label: g }))}
              />
              <Select
                label={t('modules:grades.tokGrade')}
                value={summary.tokGrade}
                onChange={(e) =>
                  void handleCoreBonus(summary.eeGrade, e.target.value as IbCoreGrade)
                }
                options={CORE_GRADES.map((g) => ({ value: g, label: g }))}
              />
            </div>

            {summary.isCoreFailingCondition ? (
              <p className="sp-error-text">{t('modules:grades.coreFailingWarning')}</p>
            ) : null}
          </div>
        </Card>
      ) : (
        <Card>
          <div className="sp-row" style={{ justifyContent: 'space-between' }}>
            <strong>{t('modules:grades.customScaleHeader')}</strong>
            <Badge tone="accent">
              {summary.gradingScale === 'percentage'
                ? t('settings:grades.scalePercentage')
                : t('modules:grades.customMaxLabel', { max: summary.customMaxGrade })}
            </Badge>
          </div>
        </Card>
      )}

      {summary.subjects.length === 0 ? (
        <ZeroSubjectsEmptyState />
      ) : (
        <div className="sp-grid-2">
          {summary.subjects.map(
            ({ subject, entries, averagePercentage, predictedIbGrade, convertedGrade }) => (
              <Card
                key={subject.id}
                title={subject.name}
                actions={
                  <div className="sp-row">
                    <SubjectBadge
                      name={subject.name}
                      shortName={subject.shortName}
                      color={subject.color}
                      level={subject.level}
                      compact
                      showLevel
                    />
                    {averagePercentage !== null ? (
                      <Badge>{t('modules:grades.averagePct', { pct: averagePercentage })}</Badge>
                    ) : null}
                    {summary.showIbTotal || summary.gradingScale === 'ib_1_7' ? (
                      <Badge tone="accent">
                        {t('modules:grades.predictedShort', { grade: predictedIbGrade ?? '—' })}
                      </Badge>
                    ) : (
                      <Badge tone="accent">
                        {convertedGrade !== null
                          ? `${convertedGrade} / ${summary.customMaxGrade}`
                          : '—'}
                      </Badge>
                    )}
                  </div>
                }
              >
              <div className="sp-stack">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="sp-row"
                    style={{ justifyContent: 'space-between' }}
                  >
                    <span>
                      {entry.title}{' '}
                      <span className="sp-muted">
                        ({t(`modules:grades.types.${entry.assessmentType}`)})
                      </span>
                    </span>
                    <div className="sp-row">
                      <strong>
                        {entry.ibGrade !== null ? `IB ${entry.ibGrade}` : ''}
                        {entry.score !== null && entry.maxScore !== null
                          ? ` (${entry.score}/${entry.maxScore})`
                          : ''}
                      </strong>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await window.studyPlanner.grades.delete({ id: entry.id });
                          bumpDataRevision();
                        }}
                      >
                        ×
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              </Card>
            ),
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('modules:grades.addAssessment')}
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setModalOpen(false)}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleSaveGrade()}>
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
            options={summary.subjects.map((s) => ({
              value: s.subject.id,
              label: s.subject.name,
            }))}
          />
          <Input
            label={t('modules:grades.assessmentTitle')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="sp-grid-2">
            <Select
              label={t('modules:grades.assessmentType')}
              value={assessmentType}
              onChange={(e) => setAssessmentType(e.target.value as AssessmentType)}
              options={(['ia', 'test', 'mock', 'predicted', 'other'] as AssessmentType[]).map(
                (at) => ({ value: at, label: t(`modules:grades.types.${at}`) }),
              )}
            />
            <Input
              label={t('modules:grades.ibGrade')}
              type="number"
              min={1}
              max={7}
              value={ibGrade}
              onChange={(e) => setIbGrade(e.target.value)}
            />
            <Input
              label={t('modules:grades.score')}
              type="number"
              step="0.1"
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
            <Input
              label={t('modules:grades.maxScore')}
              type="number"
              step="0.1"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
            />
          </div>
          <label className="sp-row">
            <input
              type="checkbox"
              checked={isPredicted}
              onChange={(e) => setIsPredicted(e.target.checked)}
            />
            <span>{t('modules:grades.isPredicted')}</span>
          </label>
          {error ? <p className="sp-error-text">{error}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
