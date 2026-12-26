import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  AssessmentType,
  GradesSummaryDto,
  IbCoreGrade,
} from '../../../shared/types/dto';
import type {
  ProgramGradesSummaryDto,
  ProgramSubjectSummary,
  TermDto,
} from '../../../shared/types/programs';
import { useAppStore } from '../../store/useAppStore';
import {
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
import { ProgramSummaryCards } from './ProgramSummaryCards';

function inferAssessmentType(catId: string): AssessmentType {
  if (catId === 'ia') return 'ia';
  if (catId === 'mock') return 'mock';
  if (catId === 'predicted') return 'predicted';
  if (catId === 'test' || catId === 'midterm' || catId === 'final' || catId === 'exam') return 'test';
  return 'other';
}

export function GradesView(): JSX.Element {
  const { t } = useTranslation(['modules', 'common', 'settings']);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);
  const showToast = useAppStore((s) => s.showToast);

  const [legacySummary, setLegacySummary] = useState<GradesSummaryDto | null>(null);
  const [multiSummary, setMultiSummary] = useState<ProgramGradesSummaryDto[]>([]);
  const [terms, setTerms] = useState<TermDto[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [termId, setTermId] = useState('');
  const [bandChoice, setBandChoice] = useState('');
  const [ibGrade, setIbGrade] = useState('');
  const [score, setScore] = useState('');
  const [maxScore, setMaxScore] = useState('100');
  const [isPredicted, setIsPredicted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [targetModal, setTargetModal] = useState<{
    subjectId: string;
    subjectName: string;
    scaleLabel: string;
    currentValue: string;
  } | null>(null);
  const [targetValueInput, setTargetValueInput] = useState('');

  const load = useCallback(async () => {
    const [sumRes, multiRes, termRes] = await Promise.all([
      window.studyPlanner.grades.getSummary(),
      window.studyPlanner.grades.getMultiSummary(),
      window.studyPlanner.programs.listTerms(),
    ]);
    if (sumRes.ok) {
      setLegacySummary(sumRes.data);
      if (!subjectId && sumRes.data.subjects[0]) {
        setSubjectId(sumRes.data.subjects[0].subject.id);
      }
    }
    if (multiRes.ok) {
      setMultiSummary(multiRes.data);
      const firstSubj = multiRes.data[0]?.subjects[0];
      if (!subjectId && firstSubj) {
        setSubjectId(firstSubj.subjectId);
      }
    }
    if (termRes.ok) setTerms(termRes.data);
  }, [subjectId]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const flatSubjects: Array<{
    prog: ProgramGradesSummaryDto;
    subj: ProgramSubjectSummary;
  }> = [];
  for (const prog of multiSummary) {
    for (const subj of prog.subjects) {
      flatSubjects.push({ prog, subj });
    }
  }

  const selectedContext = flatSubjects.find((x) => x.subj.subjectId === subjectId) ?? flatSubjects[0];
  const selectedScale = selectedContext?.subj.scale;
  const selectedProgram = selectedContext?.prog;
  const programTerms = selectedProgram
    ? terms.filter((tm) => tm.programId === selectedProgram.programId)
    : [];

  const openAddModal = (): void => {
    const ctx = selectedContext ?? flatSubjects[0];
    if (ctx) {
      setSubjectId(ctx.subj.subjectId);
      setCategory(ctx.prog.definition.assessmentCategories[0]?.id ?? 'test');
      const pTerms = terms.filter((tm) => tm.programId === ctx.prog.programId);
      setTermId(pTerms[0]?.id ?? '');
      setMaxScore(ctx.subj.scale.type === 'numeric_range' ? String(ctx.subj.scale.max) : '100');
      setBandChoice('');
      setIbGrade('');
      setScore('');
    }
    setTitle('');
    setIsPredicted(false);
    setError(null);
    setModalOpen(true);
  };

  const handleSubjectChange = (nextId: string): void => {
    setSubjectId(nextId);
    const ctx = flatSubjects.find((x) => x.subj.subjectId === nextId);
    if (ctx) {
      setCategory(ctx.prog.definition.assessmentCategories[0]?.id ?? 'test');
      const pTerms = terms.filter((tm) => tm.programId === ctx.prog.programId);
      setTermId(pTerms[0]?.id ?? '');
      setMaxScore(ctx.subj.scale.type === 'numeric_range' ? String(ctx.subj.scale.max) : '100');
      setBandChoice('');
      setIbGrade('');
      setScore('');
    }
  };

  const handleCoreBonus = async (eeGrade: IbCoreGrade, tokGrade: IbCoreGrade): Promise<void> => {
    await window.studyPlanner.grades.setCoreBonus({ eeGrade, tokGrade });
    bumpDataRevision();
  };

  const handleSaveGrade = async (): Promise<void> => {
    let finalScore = score ? Number(score) : null;
    let finalMax = score && maxScore ? Number(maxScore) : null;
    let finalIb = ibGrade ? Number(ibGrade) : null;

    if (selectedScale && bandChoice && finalScore === null && finalIb === null) {
      const band = selectedScale.bands.find((b) => b.label === bandChoice);
      if (band) {
        if (selectedScale.id === 'ib-1-7' && band.minScore !== undefined) {
          finalIb = band.minScore;
        } else {
          finalScore = band.minPercent;
          finalMax = 100;
        }
      }
    }

    const res = await window.studyPlanner.grades.upsert({
      subjectId,
      title,
      assessmentType: inferAssessmentType(category || 'test'),
      category: category || null,
      termId: termId || null,
      ibGrade: finalIb,
      score: finalScore,
      maxScore: finalMax,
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
    setBandChoice('');
    setError(null);
    bumpDataRevision();
  };

  const handleSaveTarget = async (): Promise<void> => {
    if (!targetModal || !targetValueInput.trim()) return;
    const res = await window.studyPlanner.programs.upsertTarget({
      subjectId: targetModal.subjectId,
      scaleValue: targetValueInput.trim(),
    });
    if (res.ok) {
      setTargetModal(null);
      setTargetValueInput('');
      bumpDataRevision();
    } else {
      showToast(t(res.error.messageKey), 'danger');
    }
  };

  if (!legacySummary) return <SkeletonList count={4} />;

  const totalSubjectCount =
    flatSubjects.length > 0 ? flatSubjects.length : legacySummary.subjects.length;

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between', gap: 'var(--space-3)' }}>
        <div
          className="sp-row"
          style={{
            padding: 'var(--space-2) var(--space-3)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
          }}
        >
          <Icon name="warning" size={15} />
          <span className="sp-caption">{t('modules:programs.estimateDisclaimer')}</span>
        </div>

        <Button
          variant="primary"
          disabled={totalSubjectCount === 0}
          onClick={openAddModal}
        >
          <Icon name="plus" size={16} />
          <span>{t('modules:grades.addAssessment')}</span>
        </Button>
      </div>

      <ProgramSummaryCards
        summaries={multiSummary}
        legacyIbSummary={legacySummary}
        onCoreBonus={handleCoreBonus}
      />

      {totalSubjectCount === 0 ? (
        <ZeroSubjectsEmptyState />
      ) : (
        multiSummary.map((prog) => (
          <div key={prog.programId} className="sp-stack" style={{ gap: 'var(--space-3)' }}>
            {multiSummary.length > 1 ? (
              <div className="sp-row" style={{ justifyContent: 'space-between' }}>
                <strong style={{ fontSize: 'var(--text-base)' }}>
                  {prog.isCustom ? prog.programName : t(prog.definition.nameKey)}
                </strong>
                <Badge>{prog.shortName}</Badge>
              </div>
            ) : null}

            {prog.subjects.length === 0 ? (
              <Card>
                <p className="sp-muted" style={{ margin: 0 }}>
                  {t('modules:programs.gradesMulti.noProgramGrades')}
                </p>
              </Card>
            ) : (
              <Stagger className="sp-grid-3">
                {prog.subjects.map((subSum) => {
                  const entries = subSum.entries;
                  return (
                    <Card
                      key={subSum.subjectId}
                      title={subSum.subjectName}
                      actions={
                        <div className="sp-row-nowrap">
                          <Badge tone="accent">
                            <span className="num">{subSum.yearFormatted}</span>
                          </Badge>
                          {subSum.targetGap !== null ? (
                            <Badge tone={subSum.targetGap >= 0 ? 'success' : 'warning'}>
                              <span className="num">
                                {subSum.targetGap >= 0 ? `+${subSum.targetGap}` : subSum.targetGap}
                              </span>
                            </Badge>
                          ) : null}
                        </div>
                      }
                    >
                      <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
                        <div className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
                          <SubjectBadge
                            name={subSum.subjectName}
                            shortName={subSum.shortName}
                            color={subSum.color}
                            level={subSum.level}
                            compact
                            showLevel={prog.presetId === 'ib-dp' || prog.presetId === 'us-highschool'}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setTargetModal({
                                subjectId: subSum.subjectId,
                                subjectName: subSum.subjectName,
                                scaleLabel: t(subSum.scale.nameKey),
                                currentValue: subSum.target?.scaleValue ?? '',
                              });
                              setTargetValueInput(subSum.target?.scaleValue ?? '');
                            }}
                          >
                            {subSum.target
                              ? `${t('modules:programs.gradesMulti.targetLabel')}: ${subSum.target.scaleValue}`
                              : t('modules:programs.gradesMulti.targetLabel')}
                          </Button>
                        </div>
                        {subSum.termAverages.length > 0 ? (
                          <div className="sp-row" style={{ gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                            {subSum.termAverages.map((ta) => (
                              <Badge key={ta.termId} tone="neutral">
                                <span className="num">
                                  {ta.termLabel.includes(':') ? t(ta.termLabel) : ta.termLabel}:{' '}
                                  {ta.formatted}
                                </span>
                              </Badge>
                            ))}
                          </div>
                        ) : null}

                        {entries.length === 0 ? (
                          <EmptyState icon="grades" title={t('modules:grades.empty')} />
                        ) : (
                          entries.map((entry) => {
                            const catDef = prog.definition.assessmentCategories.find(
                              (c) => c.id === entry.category,
                            );
                            const termObj = terms.find((tm) => tm.id === entry.termId);
                            const entrySubtitle = `${
                              catDef
                                ? t(catDef.nameKey)
                                : t(`modules:grades.types.${entry.assessmentType}`)
                            }${termObj ? ` · ${termObj.label}` : ''}`;
                            return (
                              <div key={entry.id} className="sp-list-item" style={{ flexWrap: 'nowrap' }}>
                                <div className="sp-stack" style={{ gap: 2, flex: 1, minWidth: 0 }}>
                                  <strong className="sp-truncate" dir="auto" title={entry.title}>
                                    {entry.title}
                                  </strong>
                                  <span className="sp-caption sp-truncate" title={entrySubtitle}>
                                    {entrySubtitle}
                                  </span>
                                </div>
                                <div className="sp-row-nowrap" style={{ flexShrink: 0 }}>
                                  <strong className="num">
                                    {entry.ibGrade !== null ? `IB ${entry.ibGrade}` : ''}
                                    {entry.score !== null && entry.maxScore !== null
                                      ? ` ${entry.score}/${entry.maxScore}`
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
                            );
                          })
                        )}
                      </div>
                    </Card>
                  );
                })}
              </Stagger>
            )}
          </div>
        ))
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
            onChange={(e) => handleSubjectChange(e.target.value)}
            options={flatSubjects.map(({ prog, subj }) => ({
              value: subj.subjectId,
              label:
                multiSummary.length > 1
                  ? `[${prog.shortName}] ${subj.subjectName}`
                  : subj.subjectName,
            }))}
          />
          <Input
            label={t('modules:grades.assessmentTitle')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="sp-grid-2">
            <Select
              label={t('modules:programs.gradesMulti.categoryLabel')}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={(selectedProgram?.definition.assessmentCategories ?? []).map((c) => ({
                value: c.id,
                label: t(c.nameKey),
              }))}
            />
            {programTerms.length > 0 ? (
              <Select
                label={t('modules:programs.gradesMulti.termLabel')}
                value={termId}
                onChange={(e) => setTermId(e.target.value)}
                options={programTerms.map((tm) => ({ value: tm.id, label: tm.label }))}
              />
            ) : null}

            {selectedScale?.id === 'ib-1-7' ? (
              <Input
                label={t('modules:grades.ibGrade')}
                type="number"
                min={1}
                max={7}
                value={ibGrade}
                onChange={(e) => setIbGrade(e.target.value)}
              />
            ) : selectedScale && selectedScale.bands.length > 0 && selectedScale.type !== 'numeric_range' ? (
              <Select
                label={t('modules:programs.gradesMulti.letterOrGradeLabel')}
                value={bandChoice}
                onChange={(e) => setBandChoice(e.target.value)}
                options={[
                  { value: '', label: t('common:labels.none') },
                  ...selectedScale.bands.map((b) => ({
                    value: b.label,
                    label: b.points !== null ? `${b.label} (${b.points})` : b.label,
                  })),
                ]}
              />
            ) : null}

            <Input
              label={t('modules:grades.score')}
              type="number"
              step={selectedScale ? String(selectedScale.step) : '0.1'}
              min={selectedScale ? selectedScale.min : 0}
              max={selectedScale ? selectedScale.max : undefined}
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

      <Modal
        open={Boolean(targetModal)}
        onClose={() => setTargetModal(null)}
        title={
          targetModal
            ? `${t('modules:programs.gradesMulti.targetLabel')} — ${targetModal.subjectName}`
            : ''
        }
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setTargetModal(null)}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleSaveTarget()}>
              {t('common:actions.save')}
            </Button>
          </>
        }
      >
        <div className="sp-stack">
          {targetModal ? <span className="sp-caption">{targetModal.scaleLabel}</span> : null}
          <Input
            label={t('modules:programs.gradesMulti.targetLabel')}
            value={targetValueInput}
            onChange={(e) => setTargetValueInput(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
