import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/useAppStore';
import { Button, Card, EmptyState } from '../../ui';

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
        title={t(titleKey)}
        description={t(descriptionKey)}
        action={
          <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
            <Button variant="primary" onClick={() => setWizardOpen(true)}>
              {t('modules:subjects.setupCta')}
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
