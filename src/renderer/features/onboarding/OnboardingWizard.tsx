import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SupportedLocale, WeekType } from '../../../shared/types/dto';
import { Button, Card, Input, Select } from '../../ui';

interface OnboardingWizardProps {
  initialLocale: SupportedLocale;
  initialWeekStart: string;
  onCompleted: () => void;
}

export function OnboardingWizard({
  initialLocale,
  initialWeekStart,
  onCompleted,
}: OnboardingWizardProps): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const [language, setLanguage] = useState<SupportedLocale>(initialLocale);
  const [weekAbStartDate, setWeekAbStartDate] = useState(initialWeekStart);
  const [weekAbStartType, setWeekAbStartType] = useState<WeekType>('A');
  const [launchAtLogin, setLaunchAtLogin] = useState(false);
  const [loadSeedData, setLoadSeedData] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleFinish = async (): Promise<void> => {
    setSaving(true);
    const res = await window.studyPlanner.app.completeOnboarding({
      language,
      weekAbStartDate,
      weekAbStartType,
      launchAtLogin,
      loadSeedData,
    });
    setSaving(false);
    if (res.ok) {
      onCompleted();
    }
  };

  return (
    <div className="sp-centered-page">
      <div style={{ width: '100%', maxWidth: 600 }}>
        <Card title={t('modules:onboarding.welcome')}>
          <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
            <p className="sp-muted" style={{ margin: 0 }}>
              {t('modules:onboarding.subtitle')}
            </p>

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

            <strong>{t('modules:onboarding.stepTimetable')}</strong>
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

            <strong>{t('modules:onboarding.stepStartup')}</strong>
            <label className="sp-row">
              <input
                type="checkbox"
                checked={launchAtLogin}
                onChange={(e) => setLaunchAtLogin(e.target.checked)}
              />
              <span>{t('modules:onboarding.launchAtLoginLabel')}</span>
            </label>

            <strong>{t('modules:onboarding.stepSeed')}</strong>
            <label className="sp-row">
              <input
                type="checkbox"
                checked={loadSeedData}
                onChange={(e) => setLoadSeedData(e.target.checked)}
              />
              <span>{t('modules:onboarding.seedCheckbox')}</span>
            </label>

            <Button variant="primary" loading={saving} onClick={() => void handleFinish()}>
              {t('modules:onboarding.getStarted')}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
