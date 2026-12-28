import { motion } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';
import type { AppScreen, WeekType } from '../../shared/types/dto';
import { Badge, Button, Icon, type IconName } from '../ui';
import {
  EASE_OUT_EXPO,
  INSTANT_TRANSITION,
  REDUCED_FADE,
  SPRING_SNAPPY,
  SPRING_SMOOTH,
  useMotion,
  useSmoothScroll,
} from '../ui/motion';

export type NavRoute = AppScreen | 'settings';

export interface NavItem {
  id: NavRoute;
  label: string;
  icon: IconName;
  shortcut?: string;
}

export interface RouterShellProps {
  appTitle: string;
  navItems: NavItem[];
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  pageTitle: string;
  formattedDate: string;
  weekBadgeLabel: string;
  weekType: WeekType;
  showWeekBadge?: boolean | undefined;
  searchPlaceholder: string;
  searchShortcut: string;
  quickAddLabel: string;
  onOpenSearch: () => void;
  onOpenQuickAdd: () => void;
  children: ReactNode;
}

export function RouterShell({
  appTitle,
  navItems,
  activeRoute,
  onNavigate,
  pageTitle,
  formattedDate,
  weekBadgeLabel,
  showWeekBadge = true,
  searchPlaceholder,
  searchShortcut,
  quickAddLabel,
  onOpenSearch,
  onOpenQuickAdd,
  children,
}: RouterShellProps): JSX.Element {
  const motionLevel = useMotion();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('sp-sidebar-collapsed') === '1';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = (): void => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('sp-sidebar-collapsed', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const mainNav = navItems.filter((item) => item.id !== 'settings');
  const settingsNav = navItems.find((item) => item.id === 'settings');
  const contentRef = useRef<HTMLElement | null>(null);

  useSmoothScroll(contentRef, activeRoute);

  const renderNavBtn = (item: NavItem): JSX.Element => {
    const active = activeRoute === item.id;
    return (
      <motion.button
        key={item.id}
        type="button"
        title={item.shortcut ? `${item.label} (${item.shortcut})` : item.label}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        className={`sp-nav-btn ${active ? 'is-active' : ''}`}
        onClick={() => onNavigate(item.id)}
        {...(motionLevel === 'full' ? { whileTap: { scale: 0.975 } } : {})}
        transition={SPRING_SNAPPY}
      >
        {active ? (
          <motion.span
            {...(motionLevel === 'off' ? {} : { layoutId: 'sp-sidebar-active-pill' })}
            className="sp-nav-indicator-motion"
            aria-hidden="true"
            transition={motionLevel === 'full' ? SPRING_SMOOTH : INSTANT_TRANSITION}
          />
        ) : null}
        <motion.span
          className="sp-nav-icon"
          style={{ display: 'inline-flex', flexShrink: 0 }}
          {...(motionLevel === 'full' && active ? { animate: { scale: [1, 1.12, 1] } } : {})}
          transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
        >
          <Icon name={item.icon} size={20} />
        </motion.span>
        <span className="sp-nav-label">{item.label}</span>
        {item.shortcut ? (
          <kbd className="sp-kbd" aria-hidden="true">
            {item.shortcut}
          </kbd>
        ) : null}
      </motion.button>
    );
  };

  const shellAnimCls = window.boot?.splash === false ? 'sp-shell-restore' : 'sp-shell-enter';

  const pageInitial =
    motionLevel === 'off'
      ? false
      : motionLevel === 'reduced'
        ? { opacity: 0 }
        : { opacity: 0, y: 10 };

  const pageTransition =
    motionLevel === 'off'
      ? INSTANT_TRANSITION
      : motionLevel === 'reduced'
        ? REDUCED_FADE
        : { duration: 0.22, ease: EASE_OUT_EXPO };

  return (
    <div className={`sp-shell ${shellAnimCls} ${collapsed ? 'is-collapsed' : ''}`.trim()}>
      <aside className="sp-sidebar" aria-label={appTitle}>
        <div className="sp-brand-row">
          <div className="sp-brand" aria-hidden={collapsed}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: 'var(--radius-md)',
                background: 'var(--primary-tint)',
                color: 'var(--primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Icon name="brand" size={18} />
            </span>
            <span className="sp-nav-label">{appTitle}</span>
          </div>
          <Button
            variant="ghost"
            iconOnly
            onClick={toggleCollapsed}
            aria-label={appTitle}
            aria-expanded={!collapsed}
            title={appTitle}
          >
            <Icon name="sidebar" size={18} />
          </Button>
        </div>

        <nav className="sp-nav sp-stack" style={{ gap: 'var(--space-1)', flex: 1 }}>
          {mainNav.map(renderNavBtn)}
          <div className="sp-sidebar-spacer" />
          {settingsNav ? renderNavBtn(settingsNav) : null}
        </nav>
      </aside>

      <div className="sp-main-col">
        <header className="sp-topbar">
          <div className="sp-title-group">
            <motion.h1
              key={activeRoute}
              className="sp-page-title"
              title={pageTitle}
              initial={motionLevel === 'full' ? { opacity: 0, y: 5 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            >
              {pageTitle}
            </motion.h1>
            <motion.div
              key={`stripe-${activeRoute}`}
              className="sp-title-stripe"
              aria-hidden="true"
              style={{ transformOrigin: 'left center' }}
              initial={motionLevel === 'off' ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={
                motionLevel === 'off'
                  ? INSTANT_TRANSITION
                  : motionLevel === 'reduced'
                    ? REDUCED_FADE
                    : { duration: 0.34, ease: EASE_OUT_EXPO }
              }
            />
          </div>
          <div className="sp-row" style={{ gap: 'var(--space-3)', flexWrap: 'nowrap', flexShrink: 0 }}>
            <span className="sp-caption num" style={{ whiteSpace: 'nowrap' }}>
              {formattedDate}
            </span>
            {showWeekBadge ? <Badge tone="accent">{weekBadgeLabel}</Badge> : null}
            <motion.button
              type="button"
              className="sp-search-trigger"
              onClick={onOpenSearch}
              aria-label={searchPlaceholder}
              {...(motionLevel === 'full' ? { whileTap: { scale: 0.985 } } : {})}
              transition={SPRING_SNAPPY}
            >
              <span className="sp-row-nowrap">
                <Icon name="search" size={16} />
                <span className="sp-muted sp-truncate" style={{ fontSize: 'var(--text-sm)' }}>
                  {searchPlaceholder}
                </span>
              </span>
              <kbd className="sp-kbd">{searchShortcut}</kbd>
            </motion.button>
            <Button variant="primary" onClick={onOpenQuickAdd}>
              <Icon name="plus" size={16} />
              <span>{quickAddLabel}</span>
            </Button>
          </div>
        </header>

        <main ref={contentRef} className="sp-content">
          <div className="sp-scroll-content">
            <motion.div
              key={activeRoute}
              className="sp-page-container"
              initial={pageInitial}
              animate={{ opacity: 1, y: 0 }}
              transition={pageTransition}
            >
              {children}
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}
