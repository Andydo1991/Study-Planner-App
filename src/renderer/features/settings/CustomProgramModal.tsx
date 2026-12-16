import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  GradeScaleDef,
  ProgramPreset,
  ProgramRecordDto,
  RoundingMode,
} from '../../../shared/types/programs';
import { Badge, Button, Icon, Input, Modal, Select } from '../../ui';

interface CustomProgramModalProps {
  open: boolean;
  program: ProgramRecordDto | null;
  onClose: () => void;
  onSaved: () => void;
}

function computePreview(rawScore: number, rawMax: number, scale: GradeScaleDef): string {
  if (!(rawMax > 0) || !Number.isFinite(rawScore)) return '—';
  const pct = (rawScore / rawMax) * 100;
  if (scale.type === 'numeric_range') {
    const val = (rawScore / rawMax) * scale.max;
    const factor = Math.pow(10, scale.decimals);
    const rounded =
      scale.rounding === 'floor'
        ? Math.floor(val * factor + 1e-10) / factor
        : scale.rounding === 'nearest'
          ? Math.round(val * factor) / factor
          : Math.floor(val * factor + 0.5 + 1e-10) / factor;
    const band = [...scale.bands]
      .sort((a, b) => (b.minScore ?? b.minPercent) - (a.minScore ?? a.minPercent))
      .find((b) => (b.minScore !== undefined ? rounded >= b.minScore : pct >= b.minPercent));
    return band ? `${rounded.toFixed(scale.decimals)} (${band.label})` : rounded.toFixed(scale.decimals);
  }
  const band = [...scale.bands]
    .sort((a, b) => b.minPercent - a.minPercent)
    .find((b) => pct + 1e-9 >= b.minPercent);
  if (!band) return `${Math.round(pct)}%`;
  return band.points !== null ? `${band.label} (${band.points})` : band.label;
}

export function CustomProgramModal({
  open,
  program,
  onClose,
  onSaved,
}: CustomProgramModalProps): JSX.Element {
  const { t } = useTranslation(['settings', 'modules', 'common']);
  const [name, setName] = useState('');
  const [def, setDef] = useState<ProgramPreset | null>(null);
  const [previewScore, setPreviewScore] = useState('8.5');
  const [previewMax, setPreviewMax] = useState('10');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !program) return;
    setName(program.name);
    const cloned = structuredClone(program.definition);
    setDef(cloned);
    const s =
      cloned.gradeScales.find((x) => x.id === cloned.defaultScaleId) ?? cloned.gradeScales[0];
    if (s) {
      setPreviewMax(s.type === 'numeric_range' ? String(s.max) : '100');
      setPreviewScore(
        s.type === 'numeric_range' ? String(Math.round(s.max * 0.85 * 10) / 10) : '85',
      );
    }
    setError(null);
  }, [open, program]);

  if (!def || !program) return <div />;

  const activeScaleIdx = Math.max(
    0,
    def.gradeScales.findIndex((s) => s.id === def.defaultScaleId),
  );
  const activeScale = def.gradeScales[activeScaleIdx] ?? def.gradeScales[0]!;

  const updateActiveScale = (patch: Partial<GradeScaleDef>): void => {
    setDef((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        gradeScales: prev.gradeScales.map((s, idx) =>
          idx === activeScaleIdx ? { ...s, ...patch } : s,
        ),
      };
    });
  };

  const handleSave = async (): Promise<void> => {
    const res = await window.studyPlanner.programs.saveCustom({
      programId: program.id,
      name: name.trim(),
      definition: def,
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
      title={t('settings:programs.editCustom')}
      closeLabel={t('common:actions.close')}
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button variant="primary" onClick={() => void handleSave()}>
            {t('common:actions.save')}
          </Button>
        </>
      }
    >
      <div className="sp-stack" style={{ gap: 'var(--space-4)' }}>
        <div className="sp-grid-2">
          <Input
            label={t('settings:programs.customNamePrompt')}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Select
            label={t('settings:programs.yearRollup')}
            value={def.termStructure.yearRollup}
            onChange={(e) =>
              setDef({
                ...def,
                termStructure: {
                  ...def.termStructure,
                  yearRollup: e.target.value as 'weighted_terms' | 'simple_average' | 'latest',
                },
              })
            }
            options={[
              { value: 'weighted_terms', label: t('settings:programs.rollupWeighted') },
              { value: 'simple_average', label: t('settings:programs.rollupSimple') },
              { value: 'latest', label: t('settings:programs.rollupLatest') },
            ]}
          />
        </div>

        <div className="sp-card sp-stack" style={{ gap: 'var(--space-2)' }}>
          <strong>{t('settings:programs.scalesSection')}</strong>
          <div className="sp-grid-3">
            <Input
              label={t('settings:programs.scaleMin')}
              type="number"
              step="0.5"
              value={String(activeScale.min)}
              onChange={(e) => updateActiveScale({ min: Number(e.target.value) || 0 })}
            />
            <Input
              label={t('settings:programs.scaleMax')}
              type="number"
              step="0.5"
              value={String(activeScale.max)}
              onChange={(e) => updateActiveScale({ max: Number(e.target.value) || 100 })}
            />
            <Input
              label={t('settings:programs.scalePassMark')}
              type="number"
              step="0.5"
              value={String(activeScale.passMark)}
              onChange={(e) => updateActiveScale({ passMark: Number(e.target.value) || 0 })}
            />
            <Input
              label={t('settings:programs.scaleDecimals')}
              type="number"
              min={0}
              max={3}
              value={String(activeScale.decimals)}
              onChange={(e) =>
                updateActiveScale({ decimals: Math.max(0, Math.min(3, Number(e.target.value) || 0)) })
              }
            />
            <Select
              label={t('settings:programs.scaleRounding')}
              value={activeScale.rounding}
              onChange={(e) => updateActiveScale({ rounding: e.target.value as RoundingMode })}
              options={[
                { value: 'half_up', label: 'Half-up' },
                { value: 'nearest', label: 'Nearest' },
                { value: 'floor', label: 'Floor' },
                { value: 'none', label: 'None' },
              ]}
            />
          </div>

          <div className="sp-stack" style={{ gap: 6, marginTop: 'var(--space-2)' }}>
            <div className="sp-row" style={{ justifyContent: 'space-between' }}>
              <span className="sp-caption">{t('settings:programs.bandsTitle')}</span>
              <Button
                size="sm"
                onClick={() =>
                  updateActiveScale({
                    bands: [
                      ...activeScale.bands,
                      { label: 'New', minPercent: 50, points: 50, colorRole: 'info' },
                    ],
                  })
                }
              >
                <Icon name="plus" size={14} />
                <span>{t('settings:programs.addBand')}</span>
              </Button>
            </div>
            {activeScale.bands.map((b, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1fr 1fr auto',
                  gap: 'var(--space-2)',
                  alignItems: 'center',
                }}
              >
                <Input
                  aria-label={t('settings:programs.bandLabel')}
                  value={b.label}
                  onChange={(e) =>
                    updateActiveScale({
                      bands: activeScale.bands.map((x, i) =>
                        i === idx ? { ...x, label: e.target.value } : x,
                      ),
                    })
                  }
                />
                <Input
                  type="number"
                  aria-label={t('settings:programs.bandMinPercent')}
                  value={String(b.minPercent)}
                  onChange={(e) =>
                    updateActiveScale({
                      bands: activeScale.bands.map((x, i) =>
                        i === idx ? { ...x, minPercent: Number(e.target.value) || 0 } : x,
                      ),
                    })
                  }
                />
                <Input
                  type="number"
                  step="0.1"
                  aria-label={t('settings:programs.bandPoints')}
                  value={b.points !== null ? String(b.points) : ''}
                  onChange={(e) =>
                    updateActiveScale({
                      bands: activeScale.bands.map((x, i) =>
                        i === idx
                          ? { ...x, points: e.target.value === '' ? null : Number(e.target.value) }
                          : x,
                      ),
                    })
                  }
                />
                <Button
                  variant="ghost"
                  iconOnly
                  aria-label={t('common:actions.delete')}
                  onClick={() =>
                    updateActiveScale({
                      bands: activeScale.bands.filter((_, i) => i !== idx),
                    })
                  }
                >
                  <Icon name="trash" size={14} />
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="sp-card sp-stack" style={{ gap: 'var(--space-2)' }}>
          <div className="sp-row" style={{ justifyContent: 'space-between' }}>
            <strong>{t('settings:programs.categoriesSection')}</strong>
            <Button
              size="sm"
              onClick={() =>
                setDef({
                  ...def,
                  assessmentCategories: [
                    ...def.assessmentCategories,
                    {
                      id: `cat-${Date.now()}`,
                      nameKey: 'modules:programs.categories.genericCoursework',
                      defaultWeight: 1,
                    },
                  ],
                })
              }
            >
              <Icon name="plus" size={14} />
              <span>{t('settings:programs.addCategory')}</span>
            </Button>
          </div>
          {def.assessmentCategories.map((cat, idx) => (
            <div
              key={`${cat.id}-${idx}`}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 120px auto',
                gap: 'var(--space-2)',
                alignItems: 'center',
              }}
            >
              <Input
                value={t(cat.nameKey)}
                onChange={(e) =>
                  setDef({
                    ...def,
                    assessmentCategories: def.assessmentCategories.map((x, i) =>
                      i === idx ? { ...x, id: e.target.value.toLowerCase().replace(/\s+/g, '_') || x.id, nameKey: e.target.value } : x,
                    ),
                  })
                }
              />
              <Input
                type="number"
                step="0.1"
                min={0.1}
                value={String(cat.defaultWeight)}
                onChange={(e) =>
                  setDef({
                    ...def,
                    assessmentCategories: def.assessmentCategories.map((x, i) =>
                      i === idx ? { ...x, defaultWeight: Math.max(0.1, Number(e.target.value) || 1) } : x,
                    ),
                  })
                }
              />
              <Button
                variant="ghost"
                iconOnly
                disabled={def.assessmentCategories.length <= 1}
                aria-label={t('common:actions.delete')}
                onClick={() =>
                  setDef({
                    ...def,
                    assessmentCategories: def.assessmentCategories.filter((_, i) => i !== idx),
                  })
                }
              >
                <Icon name="trash" size={14} />
              </Button>
            </div>
          ))}
        </div>

        <div className="sp-card sp-stack" style={{ gap: 'var(--space-2)' }}>
          <strong>{t('settings:programs.calculatorsSection')}</strong>
          <div className="sp-row" style={{ flexWrap: 'wrap', gap: 'var(--space-3)' }}>
            {def.calculators.map((calc, idx) => (
              <label key={calc.id} className="sp-row">
                <input
                  type="checkbox"
                  checked={calc.enabledByDefault}
                  onChange={(e) =>
                    setDef({
                      ...def,
                      calculators: def.calculators.map((x, i) =>
                        i === idx ? { ...x, enabledByDefault: e.target.checked } : x,
                      ),
                    })
                  }
                />
                <span>{calc.type}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="sp-card sp-stack" style={{ gap: 'var(--space-2)' }}>
          <strong>{t('settings:programs.previewTitle')}</strong>
          <div className="sp-grid-3" style={{ alignItems: 'end' }}>
            <Input
              label={t('settings:programs.previewScore')}
              type="number"
              step="0.1"
              value={previewScore}
              onChange={(e) => setPreviewScore(e.target.value)}
            />
            <Input
              label={t('settings:programs.previewMax')}
              type="number"
              step="1"
              value={previewMax}
              onChange={(e) => setPreviewMax(e.target.value)}
            />
            <div className="sp-stack" style={{ gap: 4 }}>
              <span className="sp-caption">{t('settings:programs.previewResult')}</span>
              <Badge tone="accent">
                {computePreview(Number(previewScore), Number(previewMax), activeScale)}
              </Badge>
            </div>
          </div>
        </div>

        {error ? <p className="sp-error-text">{error}</p> : null}
      </div>
    </Modal>
  );
}
