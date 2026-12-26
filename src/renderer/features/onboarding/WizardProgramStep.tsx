import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EducationLevel, ProgramPreset, ProgramRegion } from '../../../shared/types/programs';
import { Badge, Input, Select } from '../../ui';

interface WizardProgramStepProps {
  presets: ProgramPreset[];
  primaryProgramId: string;
  additionalProgramId: string;
  stageId: string;
  onSelectPrimary: (preset: ProgramPreset) => void;
  onSelectAdditional: (id: string) => void;
  onSelectStage: (stageId: string) => void;
}

const EDUCATION_LEVELS: Array<'all' | EducationLevel> = ['all', 'primary', 'middle', 'high'];

const FILTER_REGIONS: Array<'all' | ProgramRegion> = [
  'all',
  'vn',
  'cn',
  'intl',
  'uk',
  'us',
  'custom',
];

export function WizardProgramStep({
  presets,
  primaryProgramId,
  additionalProgramId,
  stageId,
  onSelectPrimary,
  onSelectAdditional,
  onSelectStage,
}: WizardProgramStepProps): JSX.Element {
  const { t } = useTranslation(['modules', 'settings']);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | EducationLevel>('all');
  const [regionFilter, setRegionFilter] = useState<'all' | ProgramRegion>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return presets.filter((p) => {
      if (levelFilter !== 'all' && p.educationLevel !== 'all' && p.educationLevel !== levelFilter) {
        return false;
      }
      if (regionFilter !== 'all' && p.region !== regionFilter) return false;
      if (!q) return true;
      const name = t(p.nameKey).toLowerCase();
      const desc = t(p.descriptionKey).toLowerCase();
      return (
        name.includes(q) ||
        desc.includes(q) ||
        p.shortName.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [presets, levelFilter, regionFilter, search, t]);

  const activePreset = presets.find((p) => p.id === primaryProgramId) ?? presets[0];

  return (
    <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
      <div className="sp-stack" style={{ gap: 4 }}>
        <strong>{t('modules:programs.picker.title')}</strong>
        <p className="sp-muted" style={{ margin: 0 }}>
          {t('modules:programs.picker.subtitle')}
        </p>
      </div>

      <div className="sp-row" style={{ gap: 'var(--space-1)', flexWrap: 'wrap' }}>
        {EDUCATION_LEVELS.map((lvl) => (
          <button
            key={lvl}
            type="button"
            className={`sp-cal-region-btn ${levelFilter === lvl ? 'is-active' : ''}`}
            onClick={() => setLevelFilter(lvl)}
          >
            {t(`modules:programs.educationLevels.${lvl}`)}
          </button>
        ))}
      </div>

      <div className="sp-row" style={{ justifyContent: 'space-between', gap: 'var(--space-2)' }}>
        <div style={{ flex: '1 1 200px' }}>
          <Input
            placeholder={t('modules:programs.picker.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="sp-row" style={{ gap: 'var(--space-1)', flexWrap: 'wrap' }}>
          {FILTER_REGIONS.map((reg) => (
            <button
              key={reg}
              type="button"
              className={`sp-cal-region-btn ${regionFilter === reg ? 'is-active' : ''}`}
              onClick={() => setRegionFilter(reg)}
            >
              {t(`modules:programs.regions.${reg}`)}
            </button>
          ))}
        </div>
      </div>

      <div
        className="sp-grid-2"
        style={{ maxHeight: 280, overflowY: 'auto', paddingRight: 4 }}
      >
        {filtered.map((preset) => {
          const selected = preset.id === primaryProgramId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPrimary(preset)}
              style={{
                textAlign: 'left',
                padding: 'var(--space-3)',
                borderRadius: 'var(--radius-md)',
                border: selected
                  ? '2px solid var(--primary)'
                  : '1px solid var(--border)',
                background: selected ? 'var(--primary-tint)' : 'var(--surface)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div className="sp-row-nowrap" style={{ justifyContent: 'space-between', width: '100%' }}>
                <strong
                  className="sp-truncate"
                  style={{ fontSize: 'var(--text-sm)', color: 'var(--text)', flex: 1 }}
                  title={t(preset.nameKey)}
                >
                  {t(preset.nameKey)}
                </strong>
                <div className="sp-row-nowrap" style={{ gap: 4, flexShrink: 0 }}>
                  <Badge tone="neutral">
                    {t(`modules:programs.educationLevels.${preset.educationLevel}`)}
                  </Badge>
                  <Badge tone={selected ? 'accent' : 'neutral'}>
                    {t(`modules:programs.regions.${preset.region}`)}
                  </Badge>
                </div>
              </div>
              <span
                className="sp-caption sp-clamp-2"
                style={{ textAlign: 'left' }}
                title={t(preset.descriptionKey)}
              >
                {t(preset.descriptionKey)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="sp-grid-2">
        {activePreset && activePreset.stages.length > 0 ? (
          <Select
            label={t('modules:programs.picker.stageLabel')}
            value={stageId}
            onChange={(e) => onSelectStage(e.target.value)}
            options={activePreset.stages.map((st) => ({
              value: st.id,
              label: t(st.labelKey),
            }))}
          />
        ) : null}

        <Select
          label={t('modules:programs.picker.secondProgramLabel')}
          value={additionalProgramId}
          onChange={(e) => onSelectAdditional(e.target.value)}
          options={[
            { value: '', label: t('modules:programs.picker.secondProgramNone') },
            ...presets
              .filter((p) => p.id !== primaryProgramId)
              .map((p) => ({
                value: p.id,
                label: `${t(p.nameKey)} (${t(`modules:programs.regions.${p.region}`)})`,
              })),
          ]}
        />
      </div>

      <p className="sp-caption" style={{ margin: 0 }}>
        {t('modules:programs.estimateDisclaimer')}
      </p>
    </div>
  );
}
