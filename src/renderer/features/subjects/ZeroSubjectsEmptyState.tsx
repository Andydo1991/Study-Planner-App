import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/useAppStore';
import { Button, Card, EmptyState, Icon } from '../../ui';

interface ZeroSubjectsEmptyStateProps {
  titleKey?: string;
  descriptionKey?: string;
}

export function ZeroSubjectsEmptyState({
  titleKey = 'modules:subjects.emptyTitle',
  descriptionKey = 'modules:subjects.emptyDescription',
}: ZeroSubjectsEmptyStateProps): JSX.Element {
  const { t } = useTranslation(['modules']);
  const { setWizardOpen, openSubjectsSettings } = useAppStore();

  return (
    <Card>
      <EmptyState
        icon="timetable"
        title={t(titleKey)}
        description={t(descriptionKey)}
        action={
          <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
            <Button variant="primary" onClick={() => setWizardOpen(true)}>
              <Icon name="plus" size={16} />
              <span>{t('modules:subjects.setupCta')}</span>
            </Button>
            <Button variant="secondary" onClick={openSubjectsSettings}>
              {t('modules:subjects.manageCta')}
            </Button>
          </div>
        }
      />
    </Card>
  );
}
