import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import gsap from 'gsap';
import type { AppScreen, WeekType } from '../../shared/types/dto';
import { Badge, Button, Icon, type IconName } from '../ui';
import { useMotion, useSmoothScroll } from '../ui/motion';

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

  const navRef = useRef<HTMLElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const indicatorInitRef = useRef(false);
  const btnRefs = useRef<Map<NavRoute, HTMLButtonElement>>(new Map());
  const contentRef = useRef<HTMLElement | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const stripeRef = useRef<HTMLDivElement | null>(null);

  useSmoothScroll(contentRef, activeRoute);

  const positionIndicator = useCallback(
    (animateSlide: boolean) => {
      const btn = btnRefs.current.get(activeRoute);
      const pill = indicatorRef.current;
      if (!btn || !pill) return;

      pill.style.opacity = '1';
      if (!animateSlide || !indicatorInitRef.current || motionLevel === 'off') {
        gsap.set(pill, { y: btn.offsetTop, height: btn.offsetHeight });
        indicatorInitRef.current = true;
        return;
      }
      gsap.to(pill, {
        y: btn.offsetTop,
        height: btn.offsetHeight,
        duration: motionLevel === 'reduced' ? 0.18 : 0.34,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    },
    [activeRoute, motionLevel],
  );

  useLayoutEffect(() => {
    positionIndicator(true);
  }, [positionIndicator, collapsed, navItems.length]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => positionIndicator(false));
    ro.observe(navEl);
    return () => ro.disconnect();
  }, [positionIndicator]);

  // GSAP page entrance & Study Stripe draw-in on every route switch.
  useLayoutEffect(() => {
    if (motionLevel === 'off') return;
    const ctx = gsap.context(() => {
      if (pageRef.current) {
        if (motionLevel === 'reduced') {
          gsap.fromTo(
            pageRef.current,
            { opacity: 0 },
            { opacity: 1, duration: 0.18, ease: 'power2.out', clearProps: 'opacity' },
          );
        } else {
          gsap.fromTo(
            pageRef.current,
            { opacity: 0, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.34,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
          );
        }
      }
      if (stripeRef.current) {
        gsap.fromTo(
          stripeRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: motionLevel === 'reduced' ? 0.18 : 0.4,
            ease: 'expo.out',
            clearProps: 'transform',
          },
        );
      }
    });
    return () => ctx.revert();
  }, [activeRoute, motionLevel]);

  const setBtnRef = (id: NavRoute) => (el: HTMLButtonElement | null): void => {
    if (el) btnRefs.current.set(id, el);
    else btnRefs.current.delete(id);
  };

  const renderNavBtn = (item: NavItem): JSX.Element => {
    const active = activeRoute === item.id;
    return (
      <button
        key={item.id}
        ref={setBtnRef(item.id)}
        type="button"
        title={item.shortcut ? `${item.label} (${item.shortcut})` : item.label}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        className={`sp-nav-btn ${active ? 'is-active' : ''}`}
        onClick={() => onNavigate(item.id)}
      >
        <Icon name={item.icon} size={20} />
        <span className="sp-nav-label">{item.label}</span>
        {item.shortcut ? (
          <kbd className="sp-kbd" aria-hidden="true">
            {item.shortcut}
          </kbd>
        ) : null}
      </button>
    );
  };

  const shellAnimCls = window.boot?.splash === false ? 'sp-shell-restore' : 'sp-shell-enter';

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

        <nav ref={navRef} className="sp-nav sp-stack" style={{ gap: 'var(--space-1)', flex: 1 }}>
          <span ref={indicatorRef} className="sp-nav-indicator" aria-hidden="true" style={{ opacity: 0 }} />
          {mainNav.map(renderNavBtn)}
          <div className="sp-sidebar-spacer" />
          {settingsNav ? renderNavBtn(settingsNav) : null}
        </nav>
      </aside>

      <div className="sp-main-col">
        <header className="sp-topbar">
          <div className="sp-title-group">
            <h1 className="sp-page-title" title={pageTitle}>
              {pageTitle}
            </h1>
            <div ref={stripeRef} key={activeRoute} className="sp-title-stripe" aria-hidden="true" />
          </div>
          <div className="sp-row" style={{ gap: 'var(--space-3)', flexWrap: 'nowrap', flexShrink: 0 }}>
            <span className="sp-caption num" style={{ whiteSpace: 'nowrap' }}>
              {formattedDate}
            </span>
            {showWeekBadge ? <Badge tone="accent">{weekBadgeLabel}</Badge> : null}
            <button
              type="button"
              className="sp-search-trigger"
              onClick={onOpenSearch}
              aria-label={searchPlaceholder}
            >
              <span className="sp-row-nowrap">
                <Icon name="search" size={16} />
                <span className="sp-muted sp-truncate" style={{ fontSize: 'var(--text-sm)' }}>
                  {searchPlaceholder}
                </span>
              </span>
              <kbd className="sp-kbd">{searchShortcut}</kbd>
            </button>
            <Button variant="primary" onClick={onOpenQuickAdd}>
              <Icon name="plus" size={16} />
              <span>{quickAddLabel}</span>
            </Button>
          </div>
        </header>

        <main ref={contentRef} className="sp-content">
          <div ref={pageRef} key={activeRoute} className="sp-page-container">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
