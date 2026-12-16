import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SearchResultDto } from '../../../shared/types/dto';
import type { NavRoute } from '../../app/RouterShell';
import { Badge, Button, Input, Modal } from '../../ui';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectRoute: (route: NavRoute) => void;
}

export function QuickSearchModal({
  open,
  onClose,
  onSelectRoute,
}: QuickSearchModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultDto[]>([]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      if (!query.trim()) {
        setResults([]);
        return;
      }
      void window.studyPlanner.search.query({ query, limit: 15 }).then((res) => {
        if (res.ok) setResults(res.data);
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [open, query]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modules:search.title')}
      closeLabel={t('common:actions.close')}
    >
      <div className="sp-stack">
        <Input
          autoFocus
          placeholder={t('modules:search.placeholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results[0]) {
              onSelectRoute(results[0].route);
              onClose();
            }
          }}
        />
        <span className="sp-muted">{t('modules:search.hint')}</span>
        {query.trim() && results.length === 0 ? (
          <p className="sp-muted">{t('modules:search.noResults')}</p>
        ) : (
          <div className="sp-stack">
            {results.map((r) => (
              <Button
                key={`${r.type}-${r.id}`}
                variant="ghost"
                style={{ justifyContent: 'space-between' }}
                onClick={() => {
                  onSelectRoute(r.route);
                  onClose();
                }}
              >
                <span>{r.title}</span>
                <Badge>{r.subtitle ?? r.type}</Badge>
              </Button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
