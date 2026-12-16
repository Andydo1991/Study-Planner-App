import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isValidHexColor, SUBJECT_COLOR_PALETTE } from '../../../shared/constants/subjectColors';
import { SUPPORTED_LOCALES } from '../../../shared/i18n/locales';
import type { AppSettings, SupportedLocale, WeekType } from '../../../shared/types/dto';
import type { ProgramPreset } from '../../../shared/types/programs';
import { useAppStore } from '../../store/useAppStore';
import { Button, Card, Input, Select } from '../../ui';
import { WizardProgramStep } from './WizardProgramStep';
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

interface WizardTermDraft {
  label: string;
  startDate: string;
  endDate: string;
  weight: number;
}

export function OnboardingWizard({
  isFirstRun,
  initialLocale,
  initialWeekStart,
  initialIbCore,
  onCompleted,
  onCancel,
}: OnboardingWizardProps): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common', 'errors', 'settings']);
  const { settings } = useAppStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [stepDir, setStepDir] = useState<'next' | 'back'>('next');
  const [presets, setPresets] = useState<ProgramPreset[]>([]);
  const [primaryProgramId, setPrimaryProgramId] = useState<string>(
    settings?.profile.primaryProgramId || 'vn-thpt',
  );
  const [additionalProgramId, setAdditionalProgramId] = useState<string>('');
  const [stageId, setStageId] = useState<string>('grade-10');
  const [termDrafts, setTermDrafts] = useState<WizardTermDraft[]>([]);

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

  const buildTermsForPreset = (preset: ProgramPreset): WizardTermDraft[] => {
    const startYear = Number(weekAbStartDate.slice(0, 4)) || new Date().getFullYear();
    const list = preset.termStructure.terms;
    return list.map((tm, idx) => ({
      label: t(tm.labelKey),
      startDate: idx === 0 ? `${startYear}-09-01` : `${startYear + 1}-01-15`,
      endDate: idx === list.length - 1 ? `${startYear + 1}-06-30` : `${startYear + 1}-01-14`,
      weight: tm.weight,
    }));
  };

  useEffect(() => {
    void window.studyPlanner.programs.listPresets().then((res) => {
      if (!res.ok || res.data.length === 0) return;
      setPresets(res.data);
      const initial =
        res.data.find((p) => p.id === (settings?.profile.primaryProgramId || 'vn-thpt')) ??
        res.data[0]!;
      setPrimaryProgramId(initial.id);
      setStageId(initial.stages[0]?.id ?? '');
      setTermDrafts(
        initial.termStructure.terms.map((tm, idx) => {
          const y = Number(weekAbStartDate.slice(0, 4)) || new Date().getFullYear();
          return {
            label: t(tm.labelKey),
            startDate: idx === 0 ? `${y}-09-01` : `${y + 1}-01-15`,
            endDate:
              idx === initial.termStructure.terms.length - 1 ? `${y + 1}-06-30` : `${y + 1}-01-14`,
            weight: tm.weight,
          };
        }),
      );
      const isIb = initial.id === 'ib-dp';
      if (isFirstRun) {
        setIbCore({ eeEnabled: isIb, tokEnabled: isIb, casEnabled: isIb });
      }
    });
  }, [isFirstRun, settings?.profile.primaryProgramId, t, weekAbStartDate]);

  const activePreset = presets.find((p) => p.id === primaryProgramId);
  const hasIb = primaryProgramId === 'ib-dp' || additionalProgramId === 'ib-dp';
  const startMode: WizardStartMode = primaryProgramId === 'ib-dp' ? 'ib_preset' : 'blank';

  const handleSelectPrimary = (preset: ProgramPreset): void => {
    setPrimaryProgramId(preset.id);
    setStageId(preset.stages[0]?.id ?? '');
    setTermDrafts(buildTermsForPreset(preset));
    if (additionalProgramId === preset.id) {
      setAdditionalProgramId('');
    }
    const includesIb = preset.id === 'ib-dp' || additionalProgramId === 'ib-dp';
    if (isFirstRun) {
      setIbCore({ eeEnabled: includesIb, tokEnabled: includesIb, casEnabled: includesIb });
    }
  };

  const handleSelectAdditional = (id: string): void => {
    setAdditionalProgramId(id);
    const includesIb = primaryProgramId === 'ib-dp' || id === 'ib-dp';
    if (isFirstRun) {
      setIbCore({ eeEnabled: includesIb, tokEnabled: includesIb, casEnabled: includesIb });
    }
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
      primaryProgramId: primaryProgramId || 'custom',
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
              programId: 'ib-dp',
              name: d.name.trim(),
              shortName: (d.shortName.trim() || deriveShortNameLocal(d.name)).slice(0, 6),
              color:
                d.color || (SUBJECT_COLOR_PALETTE[idx % SUBJECT_COLOR_PALETTE.length] ?? '#2563eb'),
            }))
        : blankDrafts.map((d) => ({
            ...d,
            programId: d.programId ?? primaryProgramId,
          }));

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
      programId: d.programId ?? primaryProgramId,
      sortOrder: idx,
    }));

    const stageMap: Record<string, string> = {};
    if (stageId) stageMap[primaryProgramId] = stageId;

    if (isFirstRun) {
      const res = await window.studyPlanner.app.completeOnboarding({
        language,
        weekAbStartDate,
        weekAbStartType,
        launchAtLogin,
        loadSeedData,
        subjects: subjectInputs,
        ibCore: hasIb ? ibCore : { eeEnabled: false, tokEnabled: false, casEnabled: false },
        showIbTotal: hasIb,
        primaryProgramId,
        additionalProgramIds: additionalProgramId ? [additionalProgramId] : [],
        stageByProgram: stageMap,
        terms: termDrafts.filter((tm) => tm.label.trim().length > 0),
      });
      setSaving(false);
      if (!res.ok) {
        setError(t(res.error.messageKey));
        return;
      }
      onCompleted();
      return;
    }

    await window.studyPlanner.programs.enable({
      presetOrProgramId: primaryProgramId,
      ...(stageId ? { stageId } : {}),
      makePrimary: true,
    });
    if (additionalProgramId) {
      await window.studyPlanner.programs.enable({
        presetOrProgramId: additionalProgramId,
        makePrimary: false,
      });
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
        ibCore: hasIb ? ibCore : settings.ibCore,
        grades: {
          ...settings.grades,
          showIbTotal: hasIb ? true : settings.grades.showIbTotal,
        },
      });
    }
    if (loadSeedData) {
      await window.studyPlanner.app.loadSeedData({ resetExisting: false });
    }
    setSaving(false);
    onCompleted();
  };

  const programOptions = [
    ...(activePreset ? [{ id: activePreset.id, label: t(activePreset.nameKey) }] : []),
    ...(additionalProgramId
      ? [
          {
            id: additionalProgramId,
            label: t(
              presets.find((p) => p.id === additionalProgramId)?.nameKey ?? additionalProgramId,
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="sp-centered-page">
      <div style={{ width: '100%', maxWidth: 780 }}>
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
            <div
              key={step}
              className={`sp-stack ${stepDir === 'back' ? 'anim-wizard-back' : 'anim-wizard-next'}`}
              style={{ gap: 'var(--space-3)' }}
            >
              {step === 1 ? (
                <>
                  {isFirstRun ? (
                    <div className="sp-grid-3">
                      <Select
                        label={t('modules:onboarding.stepLanguage')}
                        value={language}
                        onChange={(e) => {
                          const next = e.target.value as SupportedLocale;
                          setLanguage(next);
                          void i18n.changeLanguage(next);
                        }}
                        options={SUPPORTED_LOCALES.map((loc) => ({
                          value: loc.code,
                          label: loc.nativeLabel,
                        }))}
                      />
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
                  ) : null}

                  <WizardProgramStep
                    presets={presets}
                    primaryProgramId={primaryProgramId}
                    additionalProgramId={additionalProgramId}
                    stageId={stageId}
                    onSelectPrimary={handleSelectPrimary}
                    onSelectAdditional={handleSelectAdditional}
                    onSelectStage={setStageId}
                  />

                  <div className="sp-row" style={{ justifyContent: 'space-between' }}>
                    <Button variant="ghost" disabled={saving} onClick={() => void handleSkip()}>
                      {t('modules:wizard.skipForNow')}
                    </Button>
                    <Button
                      variant="primary"
                      onClick={() => {
                        setError(null);
                        setStepDir('next');
                        setStep(2);
                      }}
                    >
                      {t('common:actions.next')}
                    </Button>
                  </div>
                </>
              ) : null}

              {step === 2 ? (
                <>
                  {startMode === 'ib_preset' ? (
                    <WizardIbPresetStep drafts={ibDrafts} onChange={setIbDrafts} />
                  ) : (
                    <WizardBlankAddStep
                      drafts={blankDrafts}
                      onChange={setBlankDrafts}
                      activePreset={activePreset}
                      programOptions={programOptions}
                      defaultProgramId={primaryProgramId}
                    />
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
                  {termDrafts.length > 0 ? (
                    <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
                      <strong>{t('modules:programs.picker.termsLabel')}</strong>
                      {termDrafts.map((tm, idx) => (
                        <div key={idx} className="sp-grid-3">
                          <Input
                            label={t('settings:programs.termLabel')}
                            value={tm.label}
                            onChange={(e) =>
                              setTermDrafts((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                              )
                            }
                          />
                          <Input
                            label={t('modules:timetable.startDate')}
                            type="date"
                            value={tm.startDate}
                            onChange={(e) =>
                              setTermDrafts((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, startDate: e.target.value } : x,
                                ),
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
                              setTermDrafts((prev) =>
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
                  {hasIb ? (
                    <>
                      <strong>{t('modules:wizard.ibCoreTitle')}</strong>
                      <p className="sp-muted" style={{ margin: 0 }}>
                        {t('modules:wizard.ibCoreHint')}
                      </p>
                      <label className="sp-row">
                        <input
                          type="checkbox"
                          checked={ibCore.eeEnabled}
                          onChange={(e) =>
                            setIbCore((c) => ({ ...c, eeEnabled: e.target.checked }))
                          }
                        />
                        <span>{t('modules:ibTracker.tabs.ee')}</span>
                      </label>
                      <label className="sp-row">
                        <input
                          type="checkbox"
                          checked={ibCore.tokEnabled}
                          onChange={(e) =>
                            setIbCore((c) => ({ ...c, tokEnabled: e.target.checked }))
                          }
                        />
                        <span>{t('modules:ibTracker.tabs.tok')}</span>
                      </label>
                      <label className="sp-row">
                        <input
                          type="checkbox"
                          checked={ibCore.casEnabled}
                          onChange={(e) =>
                            setIbCore((c) => ({ ...c, casEnabled: e.target.checked }))
                          }
                        />
                        <span>{t('modules:ibTracker.tabs.cas')}</span>
                      </label>
                    </>
                  ) : null}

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
