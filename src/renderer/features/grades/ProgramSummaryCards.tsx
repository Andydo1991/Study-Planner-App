import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GradesSummaryDto, IbCoreGrade } from '../../../shared/types/dto';
import type { ProgramGradesSummaryDto } from '../../../shared/types/programs';
import { Badge, Card, Icon, NumberRoll, Select } from '../../ui';

const CORE_GRADES: IbCoreGrade[] = ['A', 'B', 'C', 'D', 'E'];

interface ProgramSummaryCardsProps {
  summaries: ProgramGradesSummaryDto[];
  legacyIbSummary: GradesSummaryDto;
  onCoreBonus: (eeGrade: IbCoreGrade, tokGrade: IbCoreGrade) => Promise<void>;
}

function VietnamComboHelper({ prog }: { prog: ProgramGradesSummaryDto }): JSX.Element | null {
  const { t } = useTranslation(['modules']);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    prog.subjects.slice(0, 3).map((s) => s.subjectId),
  );

  if (prog.subjects.length < 2) return null;

  const toggle = (id: string): void => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const chosen = prog.subjects.filter((s) => selectedIds.includes(s.subjectId));
  const sum = chosen.reduce((acc, s) => acc + (s.yearAverage ?? 0), 0);
  const maxSum = chosen.reduce((acc, s) => acc + s.scale.max, 0);

  return (
    <div
      className="sp-stack"
      style={{
        gap: 'var(--space-2)',
        paddingTop: 'var(--space-2)',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <div className="sp-stack" style={{ gap: 2 }}>
          <strong style={{ fontSize: 'var(--text-sm)' }}>
            {t('modules:programs.gradesMulti.comboHelperTitle')}
          </strong>
          <span className="sp-caption">{t('modules:programs.gradesMulti.comboHelperHint')}</span>
        </div>
        <Badge tone="accent">
          <span className="num">
            {sum.toFixed(1)} / {maxSum || 30}
          </span>
        </Badge>
      </div>
      <div className="sp-row" style={{ flexWrap: 'wrap', gap: 'var(--space-1)' }}>
        {prog.subjects.map((s) => {
          const active = selectedIds.includes(s.subjectId);
          return (
            <button
              key={s.subjectId}
              type="button"
              title={s.subjectName}
              className={`sp-cal-region-btn ${active ? 'is-active' : ''}`}
              onClick={() => toggle(s.subjectId)}
            >
              {s.shortName || s.subjectName}
              {s.yearAverage !== null ? ` (${s.yearFormatted})` : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ProgramSummaryCards({
  summaries,
  legacyIbSummary,
  onCoreBonus,
}: ProgramSummaryCardsProps): JSX.Element {
  const { t } = useTranslation(['modules', 'settings', 'common']);

  if (summaries.length === 0 && legacyIbSummary.showIbTotal) {
    return (
      <Card>
        <div className="sp-stack">
          <div className="sp-stat-row">
            <div className="sp-stat-cell">
              <span className="sp-eyebrow">{t('modules:grades.title')}</span>
              <strong className="sp-stat-value num">
                <NumberRoll value={legacyIbSummary.predictedTotal} suffix="/45" />
              </strong>
            </div>
            <div className="sp-stat-cell">
              <span className="sp-eyebrow">{t('common:labels.subject')}</span>
              <strong className="sp-stat-value num">
                <NumberRoll value={legacyIbSummary.subjectPointsTotal} />
              </strong>
              <span className="sp-caption num">
                {t('modules:grades.subjectPoints', {
                  points: legacyIbSummary.subjectPointsTotal,
                  count: legacyIbSummary.enteredSubjectsCount,
                })}
              </span>
            </div>
            <div className="sp-stat-cell">
              <span className="sp-eyebrow">
                {t('modules:grades.eeGrade')} / {t('modules:grades.tokGrade')}
              </span>
              <strong className="sp-stat-value num">
                +<NumberRoll value={legacyIbSummary.coreBonusPoints} />
              </strong>
              <span className="sp-caption num">
                {t('modules:grades.coreBonus', { bonus: legacyIbSummary.coreBonusPoints })}
              </span>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
      {summaries.map((prog) => {
        const isIb = prog.presetId === 'ib-dp' || prog.definition.defaultScaleId === 'ib-1-7';
        const displayTitle = prog.isCustom ? prog.programName : t(prog.definition.nameKey);

        if (isIb && legacyIbSummary.showIbTotal) {
          return (
            <Card
              key={prog.programId}
              title={displayTitle}
              actions={
                <Badge tone={prog.verified ? 'success' : 'warning'}>
                  {prog.verified
                    ? t('settings:programs.verifiedBadge')
                    : t('settings:programs.unverifiedBadge')}
                </Badge>
              }
            >
              <div className="sp-stack">
                <div className="sp-stat-row">
                  <div className="sp-stat-cell">
                    <span className="sp-eyebrow">{t('modules:grades.title')}</span>
                    <strong className="sp-stat-value num">
                      <NumberRoll value={legacyIbSummary.predictedTotal} suffix="/45" />
                    </strong>
                  </div>
                  <div className="sp-stat-cell">
                    <span className="sp-eyebrow">{t('common:labels.subject')}</span>
                    <strong className="sp-stat-value num">
                      <NumberRoll value={legacyIbSummary.subjectPointsTotal} />
                    </strong>
                    <span className="sp-caption num">
                      {t('modules:grades.subjectPoints', {
                        points: legacyIbSummary.subjectPointsTotal,
                        count: legacyIbSummary.enteredSubjectsCount,
                      })}
                    </span>
                  </div>
                  <div className="sp-stat-cell">
                    <span className="sp-eyebrow">
                      {t('modules:grades.eeGrade')} / {t('modules:grades.tokGrade')}
                    </span>
                    <strong className="sp-stat-value num">
                      +{legacyIbSummary.coreBonusPoints}
                    </strong>
                    <span className="sp-caption num">
                      {t('modules:grades.coreBonus', { bonus: legacyIbSummary.coreBonusPoints })}
                    </span>
                  </div>
                </div>

                {legacyIbSummary.countedSubjectsWarning ? (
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
                      {t('modules:grades.countedWarning', {
                        count: legacyIbSummary.countedSubjectsCount,
                      })}
                    </span>
                  </div>
                ) : null}

                <div className="sp-grid-2">
                  <Select
                    label={t('modules:grades.eeGrade')}
                    value={legacyIbSummary.eeGrade}
                    onChange={(e) =>
                      void onCoreBonus(e.target.value as IbCoreGrade, legacyIbSummary.tokGrade)
                    }
                    options={CORE_GRADES.map((g) => ({ value: g, label: g }))}
                  />
                  <Select
                    label={t('modules:grades.tokGrade')}
                    value={legacyIbSummary.tokGrade}
                    onChange={(e) =>
                      void onCoreBonus(legacyIbSummary.eeGrade, e.target.value as IbCoreGrade)
                    }
                    options={CORE_GRADES.map((g) => ({ value: g, label: g }))}
                  />
                </div>
              </div>
            </Card>
          );
        }

        return (
          <Card
            key={prog.programId}
            title={displayTitle}
            actions={
              <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
                <Badge tone={prog.verified ? 'success' : 'warning'}>
                  {prog.verified
                    ? t('settings:programs.verifiedBadge')
                    : t('settings:programs.unverifiedBadge')}
                </Badge>
                <span className="sp-caption num">
                  {t('settings:programs.lastReviewed', { date: prog.lastReviewed })}
                </span>
              </div>
            }
          >
            <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
              {prog.metrics.length > 0 ? (
                <div className="sp-stat-row">
                  {prog.metrics.map((m) => (
                    <div key={m.id} className="sp-stat-cell">
                      <span className="sp-eyebrow">
                        {m.calculatorType === 'gpa_points'
                          ? t('modules:programs.gradesMulti.unweightedGpa')
                          : m.calculatorType === 'ordinal_points_total'
                            ? t('modules:programs.gradesMulti.ucasPoints')
                            : m.calculatorType === 'subject_total_estimator'
                              ? t('modules:programs.gradesMulti.subjectTotalLabel')
                              : t('modules:programs.gradesMulti.yearSummaryLabel')}
                      </span>
                      <strong className="sp-stat-value num">{m.valueText}</strong>
                      {m.bandLabel ? (
                        <Badge tone={m.colorRole === 'danger' ? 'danger' : m.colorRole === 'warning' ? 'warning' : 'success'}>
                          {m.bandLabel}
                        </Badge>
                      ) : null}
                      {m.subLabel ? <span className="sp-caption num">{m.subLabel}</span> : null}
                    </div>
                  ))}
                </div>
              ) : null}

              {prog.presetId === 'vn-thpt' ? <VietnamComboHelper prog={prog} /> : null}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
