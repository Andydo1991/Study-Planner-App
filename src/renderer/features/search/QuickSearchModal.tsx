import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SearchResultDto } from '../../../shared/types/dto';
import type { NavRoute } from '../../app/RouterShell';
import { Badge, Button, Icon, Input, Modal } from '../../ui';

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
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      setActiveIndex(0);
      return;
    }
    const timer = setTimeout(() => {
      if (!query.trim()) {
        setResults([]);
        setActiveIndex(0);
        return;
      }
      void window.studyPlanner.search.query({ query, limit: 15 }).then((res) => {
        if (res.ok) {
          setResults(res.data);
          setActiveIndex(0);
        }
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [open, query]);

  const selectResult = (idx: number): void => {
    const item = results[idx];
    if (!item) return;
    onSelectRoute(item.route);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modules:search.title')}
      closeLabel={t('common:actions.close')}
      size="md"
      glass
    >
      <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
        <div style={{ position: 'relative' }}>
          <Input
            autoFocus
            placeholder={t('modules:search.placeholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' && results.length > 0) {
                e.preventDefault();
                setActiveIndex((i) => (i + 1) % results.length);
              } else if (e.key === 'ArrowUp' && results.length > 0) {
                e.preventDefault();
                setActiveIndex((i) => (i - 1 + results.length) % results.length);
              } else if (e.key === 'Enter' && results[activeIndex]) {
                selectResult(activeIndex);
              }
            }}
          />
        </div>
        <span className="sp-caption sp-row" style={{ gap: 'var(--space-2)' }}>
          <Icon name="search" size={14} />
          {t('modules:search.hint')}
        </span>
        {query.trim() && results.length === 0 ? (
          <p className="sp-muted" style={{ margin: 0 }}>
            {t('modules:search.noResults')}
          </p>
        ) : (
          <div className="sp-stack" style={{ gap: 'var(--space-1)' }}>
            {results.map((r, idx) => (
              <Button
                key={`${r.type}-${r.id}`}
                variant="ghost"
                style={{
                  width: '100%',
                  justifyContent: 'space-between',
                  background: idx === activeIndex ? 'var(--primary-tint)' : undefined,
                  color: idx === activeIndex ? 'var(--primary-text)' : undefined,
                }}
                onClick={() => selectResult(idx)}
              >
                <span className="sp-truncate" style={{ flex: 1, textAlign: 'left' }} title={r.title}>
                  {r.title}
                </span>
                <Badge tone={idx === activeIndex ? 'accent' : 'neutral'}>
                  <span style={{ maxWidth: 140 }} className="sp-truncate">
                    {r.subtitle || r.type}
                  </span>
                </Badge>
              </Button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
