import { useTranslation } from 'react-i18next';
import type { AppScreen, AppSettings, WeekType } from '../../../shared/types/dto';
import type { RecommendedModule } from '../../../shared/types/programs';
import { Input, Select } from '../../ui';

export interface WizardTermDraft {
  label: string;
  startDate: string;
  endDate: string;
  weight: number;
}

interface WizardCustomizeStepProps {
  enabledModules: RecommendedModule[];
  onToggleModule: (mod: RecommendedModule) => void;
  useWeekAb: boolean;
  onChangeUseWeekAb: (next: boolean) => void;
  weekAbStartDate: string;
  onChangeWeekStartDate: (val: string) => void;
  weekAbStartType: WeekType;
  onChangeWeekStartType: (val: WeekType) => void;
  termDrafts: WizardTermDraft[];
  onChangeTerms: React.Dispatch<React.SetStateAction<WizardTermDraft[]>>;
  hasIb: boolean;
  ibCore: AppSettings['ibCore'];
  onChangeIbCore: React.Dispatch<React.SetStateAction<AppSettings['ibCore']>>;
}

const MODULE_OPTIONS: Array<{ id: RecommendedModule; labelKey: string }> = [
  { id: 'timetable', labelKey: 'common:nav.timetable' },
  { id: 'calendar', labelKey: 'common:nav.calendar' },
  { id: 'homework', labelKey: 'common:nav.homework' },
  { id: 'exams', labelKey: 'common:nav.exams' },
  { id: 'grades', labelKey: 'common:nav.grades' },
  { id: 'focus', labelKey: 'common:nav.focus' },
  { id: 'ib-tracker', labelKey: 'modules:programs.trackerTitles.programTracker' },
];

export function WizardCustomizeStep({
  enabledModules,
  onToggleModule,
  useWeekAb,
  onChangeUseWeekAb,
  weekAbStartDate,
  onChangeWeekStartDate,
  weekAbStartType,
  onChangeWeekStartType,
  termDrafts,
  onChangeTerms,
  hasIb,
  ibCore,
  onChangeIbCore,
}: WizardCustomizeStepProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common', 'settings']);

  return (
    <div className="sp-stack" style={{ gap: 'var(--space-4)' }}>
      <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
        <strong>{t('modules:wizard.customizeModulesTitle')}</strong>
        <p className="sp-caption" style={{ margin: 0 }}>
          {t('modules:wizard.customizeModulesHint')}
        </p>
        <div className="sp-grid-2">
          {MODULE_OPTIONS.map((mod) => (
            <label
              key={mod.id}
              className="sp-row-nowrap"
              style={{
                minHeight: 42,
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                background: enabledModules.includes(mod.id) ? 'var(--primary-tint)' : 'var(--surface)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={enabledModules.includes(mod.id)}
                onChange={() => onToggleModule(mod.id)}
              />
              <span className="sp-truncate" title={t(mod.labelKey)}>
                {t(mod.labelKey)}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
        <strong>{t('modules:wizard.timetableModeTitle')}</strong>
        <label className="sp-row" style={{ cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={useWeekAb}
            onChange={(e) => onChangeUseWeekAb(e.target.checked)}
          />
          <span>{t('settings:timetable.useWeekAb')}</span>
        </label>
        {useWeekAb ? (
          <div className="sp-grid-2">
            <Input
              label={t('modules:onboarding.weekStartDate')}
              type="date"
              value={weekAbStartDate}
              onChange={(e) => onChangeWeekStartDate(e.target.value)}
            />
            <Select
              label={t('modules:onboarding.weekStartType')}
              value={weekAbStartType}
              onChange={(e) => onChangeWeekStartType(e.target.value as WeekType)}
              options={[
                { value: 'A', label: t('modules:timetable.weekA') },
                { value: 'B', label: t('modules:timetable.weekB') },
              ]}
            />
          </div>
        ) : (
          <p className="sp-caption" style={{ margin: 0 }}>
            {t('modules:wizard.singleWeeklyHint')}
          </p>
        )}
      </div>

      {termDrafts.length > 0 ? (
        <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
          <strong>{t('modules:programs.picker.termsLabel')}</strong>
          {termDrafts.map((tm, idx) => (
            <div key={idx} className="sp-grid-3">
              <Input
                label={t('settings:programs.termLabel')}
                value={tm.label}
                onChange={(e) =>
                  onChangeTerms((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                  )
                }
              />
              <Input
                label={t('modules:timetable.startDate')}
                type="date"
                value={tm.startDate}
                onChange={(e) =>
                  onChangeTerms((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, startDate: e.target.value } : x)),
                  )
                }
              />
              <Input
                label={t('settings:programs.termWeight')}
                type="number"
                step="0.5"
                min={0.5}
                value={String(tm.weight)}
                onChange={(e) =>
                  onChangeTerms((prev) =>
                    prev.map((x, i) =>
                      i === idx ? { ...x, weight: Number(e.target.value) || 1 } : x,
                    ),
                  )
                }
              />
            </div>
          ))}
        </div>
      ) : null}

      {hasIb ? (
        <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
          <strong>{t('modules:wizard.ibCoreTitle')}</strong>
          <p className="sp-caption" style={{ margin: 0 }}>
            {t('modules:wizard.ibCoreHint')}
          </p>
          <div className="sp-row" style={{ gap: 'var(--space-4)', flexWrap: 'wrap' }}>
            <label className="sp-row" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={ibCore.eeEnabled}
                onChange={(e) =>
                  onChangeIbCore((c) => ({ ...c, eeEnabled: e.target.checked }))
                }
              />
              <span>{t('modules:ibTracker.tabs.ee')}</span>
            </label>
            <label className="sp-row" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={ibCore.tokEnabled}
                onChange={(e) =>
                  onChangeIbCore((c) => ({ ...c, tokEnabled: e.target.checked }))
                }
              />
              <span>{t('modules:ibTracker.tabs.tok')}</span>
            </label>
            <label className="sp-row" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={ibCore.casEnabled}
                onChange={(e) =>
                  onChangeIbCore((c) => ({ ...c, casEnabled: e.target.checked }))
                }
              />
              <span>{t('modules:ibTracker.tabs.cas')}</span>
            </label>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function buildEnabledScreens(mods: RecommendedModule[]): AppScreen[] {
  return Array.from(new Set<AppScreen>(['today', ...mods]));
}
