import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SearchResultDto } from '../../../shared/types/dto';
import type { NavRoute } from '../../app/RouterShell';
import { Badge, Icon, Input, Modal } from '../../ui';
import {
  EASE_OUT_EXPO,
  INSTANT_TRANSITION,
  SPRING_SNAPPY,
  SPRING_SMOOTH,
  useMotion,
} from '../../ui/motion';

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
  const motionLevel = useMotion();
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
      <motion.div
        className="sp-stack"
        style={{ gap: 'var(--space-3)' }}
        layout={motionLevel === 'full' ? 'size' : false}
        transition={SPRING_SMOOTH}
      >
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
          <motion.p
            className="sp-muted"
            style={{ margin: 0 }}
            initial={motionLevel === 'full' ? { opacity: 0, y: 4 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
          >
            {t('modules:search.noResults')}
          </motion.p>
        ) : (
          <div className="sp-stack" style={{ gap: 'var(--space-1)' }}>
            {results.map((r, idx) => {
              const isActive = idx === activeIndex;
              return (
                <motion.button
                  key={`${r.type}-${r.id}`}
                  type="button"
                  className={`sp-cmd-item ${isActive ? 'is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectResult(idx)}
                  initial={motionLevel === 'full' ? { opacity: 0, y: 4 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.15,
                    delay: motionLevel === 'full' ? Math.min(idx * 0.015, 0.12) : 0,
                    ease: EASE_OUT_EXPO,
                  }}
                >
                  {isActive ? (
                    <motion.span
                      {...(motionLevel === 'off' ? {} : { layoutId: 'sp-cmd-highlight' })}
                      className="sp-cmd-highlight"
                      aria-hidden="true"
                      transition={motionLevel === 'full' ? SPRING_SNAPPY : INSTANT_TRANSITION}
                    />
                  ) : null}
                  <span
                    className="sp-truncate"
                    style={{ position: 'relative', zIndex: 1, flex: 1, textAlign: 'left' }}
                    title={r.title}
                  >
                    {r.title}
                  </span>
                  <span style={{ position: 'relative', zIndex: 1 }}>
                    <Badge tone={isActive ? 'accent' : 'neutral'}>
                      <span style={{ maxWidth: 140 }} className="sp-truncate">
                        {r.subtitle || r.type}
                      </span>
                    </Badge>
                  </span>
                </motion.button>
              );
            })}
          </div>
        )}
      </motion.div>
    </Modal>
  );
}
