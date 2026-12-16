import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isValidHexColor, SUBJECT_COLOR_PALETTE } from '../../../shared/constants/subjectColors';
import type { AppSettings, SupportedLocale, WeekType } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { Button, Card, Input, Select } from '../../ui';
import { WizardBlankAddStep, WizardIbPresetStep, WizardReviewStep } from './WizardSteps';
import {
  createInitialIbGroupDrafts,
  deriveShortNameLocal,
  type WizardStartMode,
  type WizardSubjectDraft,
} from './wizardTypes';

interface OnboardingWizardProps {
  isFirstRun: boolean;
  initialLocale: SupportedLocale;
  initialWeekStart: string;
  initialIbCore: AppSettings['ibCore'];
  onCompleted: () => void;
  onCancel?: () => void;
}

export function OnboardingWizard({
  isFirstRun,
  initialLocale,
  initialWeekStart,
  initialIbCore,
  onCompleted,
  onCancel,
}: OnboardingWizardProps): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common', 'errors']);
  const { settings } = useAppStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [stepDir, setStepDir] = useState<'next' | 'back'>('next');
  const [startMode, setStartMode] = useState<WizardStartMode>('ib_preset');
  const [language, setLanguage] = useState<SupportedLocale>(initialLocale);
  const [weekAbStartDate, setWeekAbStartDate] = useState(initialWeekStart);
  const [weekAbStartType, setWeekAbStartType] = useState<WeekType>('A');

  const [ibDrafts, setIbDrafts] = useState<WizardSubjectDraft[]>(createInitialIbGroupDrafts);
  const [blankDrafts, setBlankDrafts] = useState<WizardSubjectDraft[]>([]);
  const [reviewDrafts, setReviewDrafts] = useState<WizardSubjectDraft[]>([]);

  const [ibCore, setIbCore] = useState<AppSettings['ibCore']>(initialIbCore);
  const [launchAtLogin, setLaunchAtLogin] = useState(false);
  const [loadSeedData, setLoadSeedData] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseMode = (mode: WizardStartMode): void => {
    setStartMode(mode);
    setError(null);
    if (mode === 'ib_preset') {
      setIbCore({ eeEnabled: true, tokEnabled: true, casEnabled: true });
    } else if (isFirstRun) {
      setIbCore({ eeEnabled: false, tokEnabled: false, casEnabled: false });
    }
    setStepDir('next');
    setStep(2);
  };

  const handleSkip = async (): Promise<void> => {
    if (!isFirstRun && onCancel) {
      onCancel();
      return;
    }
    setSaving(true);
    const res = await window.studyPlanner.app.completeOnboarding({
      language,
      weekAbStartDate,
      weekAbStartType,
      launchAtLogin,
      loadSeedData: false,
      subjects: [],
      ibCore: { eeEnabled: false, tokEnabled: false, casEnabled: false },
      showIbTotal: false,
    });
    setSaving(false);
    if (res.ok) onCompleted();
  };

  const goFromStep2ToReview = (): void => {
    const rawList =
      startMode === 'ib_preset'
        ? ibDrafts
            .filter((d) => d.name.trim().length > 0)
            .map((d, idx) => ({
              ...d,
              name: d.name.trim(),
              shortName: (d.shortName.trim() || deriveShortNameLocal(d.name)).slice(0, 6),
              color: d.color || (SUBJECT_COLOR_PALETTE[idx % SUBJECT_COLOR_PALETTE.length] ?? '#2563eb'),
            }))
        : blankDrafts;

    const seen = new Set<string>();
    for (const d of rawList) {
      const key = d.name.trim().toLowerCase();
      if (seen.has(key)) {
        setError(t('errors:subjects.duplicateName'));
        return;
      }
      seen.add(key);
    }
    setError(null);
    setReviewDrafts(rawList);
    setStepDir('next');
    setStep(3);
  };

  const goFromReviewToOptions = (): void => {
    const seen = new Set<string>();
    for (const d of reviewDrafts) {
      const trimmed = d.name.trim();
      if (!trimmed) {
        setError(t('errors:validation.required'));
        return;
      }
      if (d.shortName.trim().length > 6) {
        setError(t('errors:subjects.shortNameTooLong'));
        return;
      }
      if (!isValidHexColor(d.color)) {
        setError(t('errors:subjects.invalidColor'));
        return;
      }
      const key = trimmed.toLowerCase();
      if (seen.has(key)) {
        setError(t('errors:subjects.duplicateName'));
        return;
      }
      seen.add(key);
    }
    setError(null);
    setStepDir('next');
    setStep(4);
  };

  const handleFinish = async (): Promise<void> => {
    setSaving(true);
    setError(null);
    const subjectInputs = reviewDrafts.map((d, idx) => ({
      name: d.name.trim(),
      shortName: d.shortName.trim().slice(0, 6),
      color: isValidHexColor(d.color) ? d.color.toLowerCase() : SUBJECT_COLOR_PALETTE[0],
      level: d.level,
      ibGroup: d.ibGroup,
      countsTowardTotal: d.countsTowardTotal,
      teacher: d.teacher.trim() || null,
      room: d.room.trim() || null,
      sortOrder: idx,
    }));

    if (isFirstRun) {
      const res = await window.studyPlanner.app.completeOnboarding({
        language,
        weekAbStartDate,
        weekAbStartType,
        launchAtLogin,
        loadSeedData,
        subjects: subjectInputs,
        ibCore,
        showIbTotal: startMode === 'ib_preset',
      });
      setSaving(false);
      if (!res.ok) {
        setError(t(res.error.messageKey));
        return;
      }
      onCompleted();
      return;
    }

    for (const sub of subjectInputs) {
      const sRes = await window.studyPlanner.subjects.upsert(sub);
      if (!sRes.ok) {
        setSaving(false);
        setError(t(sRes.error.messageKey));
        return;
      }
    }
    if (settings) {
      await window.studyPlanner.settings.update({
        ibCore,
        grades: {
          ...settings.grades,
          showIbTotal: startMode === 'ib_preset' ? true : settings.grades.showIbTotal,
        },
      });
    }
    if (loadSeedData) {
      await window.studyPlanner.app.loadSeedData({ resetExisting: false });
    }
    setSaving(false);
    onCompleted();
  };

  return (
    <div className="sp-centered-page">
      <div style={{ width: '100%', maxWidth: 720 }}>
        <Card
          title={t('modules:wizard.title', { step })}
          actions={
            !isFirstRun && onCancel ? (
              <Button variant="ghost" size="sm" onClick={onCancel}>
                {t('common:actions.close')}
              </Button>
            ) : undefined
          }
        >
          <div className="sp-stack" style={{ gap: 'var(--space-4)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-2)' }}>
              {([1, 2, 3, 4] as const).map((n) => (
                <div
                  key={n}
                  style={{
                    height: 6,
                    borderRadius: 'var(--radius-pill)',
                    background: n <= step ? 'var(--primary)' : 'var(--surface-2)',
                    transition: 'background-color var(--dur-base) var(--ease)',
                  }}
                />
              ))}
            </div>
            <div key={step} className={`sp-stack ${stepDir === 'back' ? 'anim-wizard-back' : 'anim-wizard-next'}`} style={{ gap: 'var(--space-3)' }}>
            {step === 1 ? (
              <>
                <p className="sp-muted" style={{ margin: 0 }}>
                  {t('modules:onboarding.subtitle')}
                </p>

                {isFirstRun ? (
                  <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
                    <Select
                      label={t('modules:onboarding.stepLanguage')}
                      value={language}
                      onChange={(e) => {
                        const next = e.target.value as SupportedLocale;
                        setLanguage(next);
                        void i18n.changeLanguage(next);
                      }}
                      options={[
                        { value: 'en', label: 'English' },
                        { value: 'vi', label: 'Tiếng Việt' },
                        { value: 'zh-CN', label: '简体中文' },
                      ]}
                    />
                    <div className="sp-grid-2">
                      <Input
                        label={t('modules:onboarding.weekStartDate')}
                        type="date"
                        value={weekAbStartDate}
                        onChange={(e) => setWeekAbStartDate(e.target.value)}
                      />
                      <Select
                        label={t('modules:onboarding.weekStartType')}
                        value={weekAbStartType}
                        onChange={(e) => setWeekAbStartType(e.target.value as WeekType)}
                        options={[
                          { value: 'A', label: t('modules:timetable.weekA') },
                          { value: 'B', label: t('modules:timetable.weekB') },
                        ]}
                      />
                    </div>
                  </div>
                ) : null}

                <strong>{t('modules:wizard.chooseStartTitle')}</strong>
                <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
                  <Button variant="primary" onClick={() => chooseMode('ib_preset')}>
                    {t('modules:wizard.startIbPreset')}
                  </Button>
                  <Button variant="secondary" onClick={() => chooseMode('blank')}>
                    {t('modules:wizard.startBlank')}
                  </Button>
                  <Button variant="ghost" disabled={saving} onClick={() => void handleSkip()}>
                    {t('modules:wizard.skipForNow')}
                  </Button>
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <>
                {startMode === 'ib_preset' ? (
                  <WizardIbPresetStep drafts={ibDrafts} onChange={setIbDrafts} />
                ) : (
                  <WizardBlankAddStep drafts={blankDrafts} onChange={setBlankDrafts} />
                )}
                {error ? <p className="sp-error-text">{error}</p> : null}
                <div className="sp-row" style={{ justifyContent: 'space-between' }}>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setStepDir('back');
                      setStep(1);
                    }}
                  >
                    {t('common:actions.back')}
                  </Button>
                  <Button variant="primary" onClick={goFromStep2ToReview}>
                    {t('common:actions.next')}
                  </Button>
                </div>
              </>
            ) : null}

            {step === 3 ? (
              <>
                <WizardReviewStep drafts={reviewDrafts} onChange={setReviewDrafts} />
                {error ? <p className="sp-error-text">{error}</p> : null}
                <div className="sp-row" style={{ justifyContent: 'space-between' }}>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setStepDir('back');
                      setStep(2);
                    }}
                  >
                    {t('common:actions.back')}
                  </Button>
                  <Button variant="primary" onClick={goFromReviewToOptions}>
                    {t('common:actions.next')}
                  </Button>
                </div>
              </>
            ) : null}

            {step === 4 ? (
              <>
                <strong>{t('modules:wizard.ibCoreTitle')}</strong>
                <p className="sp-muted" style={{ margin: 0 }}>
                  {t('modules:wizard.ibCoreHint')}
                </p>
                <label className="sp-row">
                  <input
                    type="checkbox"
                    checked={ibCore.eeEnabled}
                    onChange={(e) => setIbCore((c) => ({ ...c, eeEnabled: e.target.checked }))}
                  />
                  <span>{t('modules:ibTracker.tabs.ee')}</span>
                </label>
                <label className="sp-row">
                  <input
                    type="checkbox"
                    checked={ibCore.tokEnabled}
                    onChange={(e) => setIbCore((c) => ({ ...c, tokEnabled: e.target.checked }))}
                  />
                  <span>{t('modules:ibTracker.tabs.tok')}</span>
                </label>
                <label className="sp-row">
                  <input
                    type="checkbox"
                    checked={ibCore.casEnabled}
                    onChange={(e) => setIbCore((c) => ({ ...c, casEnabled: e.target.checked }))}
                  />
                  <span>{t('modules:ibTracker.tabs.cas')}</span>
                </label>

                {isFirstRun ? (
                  <label className="sp-row">
                    <input
                      type="checkbox"
                      checked={launchAtLogin}
                      onChange={(e) => setLaunchAtLogin(e.target.checked)}
                    />
                    <span>{t('modules:onboarding.launchAtLoginLabel')}</span>
                  </label>
                ) : null}

                <strong>{t('modules:onboarding.stepSeed')}</strong>
                <label className="sp-row">
                  <input
                    type="checkbox"
                    checked={loadSeedData}
                    onChange={(e) => setLoadSeedData(e.target.checked)}
                  />
                  <span>{t('modules:wizard.seedFromYourSubjects')}</span>
                </label>

                {error ? <p className="sp-error-text">{error}</p> : null}
                <div className="sp-row" style={{ justifyContent: 'space-between' }}>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setStepDir('back');
                      setStep(3);
                    }}
                  >
                    {t('common:actions.back')}
                  </Button>
                  <Button
                    variant="primary"
                    disabled={saving}
                    onClick={() => void handleFinish()}
                  >
                    {saving ? t('common:labels.loading') : t('modules:onboarding.finish')}
                  </Button>
                </div>
              </>
            ) : null}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
