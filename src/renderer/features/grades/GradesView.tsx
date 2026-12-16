import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AssessmentType, GradesSummaryDto, IbCoreGrade } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import {
  AnimatedNumber,
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  Input,
  Modal,
  Select,
  SkeletonList,
  Stagger,
  SubjectBadge,
} from '../../ui';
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

  if (!summary) return <SkeletonList count={4} />;

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'flex-end' }}>
        <Button
          variant="primary"
          disabled={summary.subjects.length === 0}
          onClick={() => setModalOpen(true)}
        >
          <Icon name="plus" size={16} />
          <span>{t('modules:grades.addAssessment')}</span>
        </Button>
      </div>

      {summary.showIbTotal ? (
        <Card>
          <div className="sp-stack">
            <div className="sp-stat-row">
              <div className="sp-stat-cell">
                <span className="sp-eyebrow">{t('modules:grades.title')}</span>
                <strong className="sp-stat-value num">
                  <AnimatedNumber value={summary.predictedTotal} suffix="/45" />
                </strong>
              </div>
              <div className="sp-stat-cell">
                <span className="sp-eyebrow">{t('common:labels.subject')}</span>
                <strong className="sp-stat-value num">{summary.subjectPointsTotal}</strong>
                <span className="sp-caption num">
                  {t('modules:grades.subjectPoints', {
                    points: summary.subjectPointsTotal,
                    count: summary.enteredSubjectsCount,
                  })}
                </span>
              </div>
              <div className="sp-stat-cell">
                <span className="sp-eyebrow">{t('modules:grades.eeGrade')} / {t('modules:grades.tokGrade')}</span>
                <strong className="sp-stat-value num">+{summary.coreBonusPoints}</strong>
                <span className="sp-caption num">
                  {t('modules:grades.coreBonus', { bonus: summary.coreBonusPoints })}
                </span>
              </div>
            </div>

            {summary.countedSubjectsWarning ? (
              <div
                className="sp-row"
                style={{
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--warning-tint)',
                  color: 'var(--warning)',
                }}
              >
                <Icon name="warning" size={16} />
                <span>
                  {t('modules:grades.countedWarning', { count: summary.countedSubjectsCount })}
                </span>
              </div>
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
              <p className="sp-error-text" style={{ margin: 0 }}>
                <Icon name="warning" size={14} />
                {t('modules:grades.coreFailingWarning')}
              </p>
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
        <Stagger className="sp-grid-3">
          {summary.subjects.map(
            ({ subject, entries, averagePercentage, predictedIbGrade, convertedGrade }) => (
              <Card
                key={subject.id}
                title={subject.name}
                actions={
                  <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
                    <SubjectBadge
                      name={subject.name}
                      shortName={subject.shortName}
                      color={subject.color}
                      level={subject.level}
                      compact
                      showLevel
                    />
                    {averagePercentage !== null ? (
                      <Badge>
                        <span className="num">
                          {t('modules:grades.averagePct', { pct: averagePercentage })}
                        </span>
                      </Badge>
                    ) : null}
                    {summary.showIbTotal || summary.gradingScale === 'ib_1_7' ? (
                      <Badge tone="accent">
                        <span className="num">
                          {t('modules:grades.predictedShort', { grade: predictedIbGrade ?? '—' })}
                        </span>
                      </Badge>
                    ) : (
                      <Badge tone="accent">
                        <span className="num">
                          {convertedGrade !== null
                            ? `${convertedGrade} / ${summary.customMaxGrade}`
                            : '—'}
                        </span>
                      </Badge>
                    )}
                  </div>
                }
              >
                {entries.length === 0 ? (
                  <EmptyState icon="grades" title={t('modules:grades.empty')} />
                ) : (
                  <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
                    {entries.map((entry) => (
                      <div key={entry.id} className="sp-list-item">
                        <div className="sp-stack" style={{ gap: 2, minWidth: 0 }}>
                          <strong>{entry.title}</strong>
                          <span className="sp-caption">
                            {t(`modules:grades.types.${entry.assessmentType}`)}
                          </span>
                        </div>
                        <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
                          <strong className="num">
                            {entry.ibGrade !== null ? `IB ${entry.ibGrade}` : ''}
                            {entry.score !== null && entry.maxScore !== null
                              ? ` (${entry.score}/${entry.maxScore})`
                              : ''}
                          </strong>
                          <Button
                            variant="ghost"
                            iconOnly
                            aria-label={t('common:actions.delete')}
                            onClick={async () => {
                              await window.studyPlanner.grades.delete({ id: entry.id });
                              bumpDataRevision();
                            }}
                          >
                            <Icon name="close" size={14} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ),
          )}
        </Stagger>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('modules:grades.addAssessment')}
        closeLabel={t('common:actions.close')}
        size="md"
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
