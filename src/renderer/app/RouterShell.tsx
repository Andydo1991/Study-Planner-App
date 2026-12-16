import { useRef, useState, type ReactNode } from 'react';
import type { AppScreen, WeekType } from '../../shared/types/dto';
import { Badge, Button, Icon, type IconName } from '../ui';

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
  searchPlaceholder,
  searchShortcut,
  quickAddLabel,
  onOpenSearch,
  onOpenQuickAdd,
  children,
}: RouterShellProps): JSX.Element {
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

  const renderNavBtn = (item: NavItem): JSX.Element => {
    const active = activeRoute === item.id;
    return (
      <button
        key={item.id}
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

  // Slide direction follows the sidebar order: lower items enter from the right.
  const activeIdx = navItems.findIndex((item) => item.id === activeRoute);
  const prevIdx = useRef(activeIdx);
  const pageAnim = useRef('anim-page-enter');
  if (prevIdx.current !== activeIdx) {
    pageAnim.current = activeIdx > prevIdx.current ? 'anim-page-next' : 'anim-page-back';
    prevIdx.current = activeIdx;
  }

  return (
    <div className={`sp-shell ${shellAnimCls} ${collapsed ? 'is-collapsed' : ''}`.trim()}>
      <aside className="sp-sidebar" aria-label={appTitle}>
        <div className="sp-brand-row">
          {(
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
          )}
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

        <nav className="sp-stack" style={{ gap: 'var(--space-1)', flex: 1 }}>
          {mainNav.map(renderNavBtn)}
          <div className="sp-sidebar-spacer" />
          {settingsNav ? renderNavBtn(settingsNav) : null}
        </nav>
      </aside>

      <div className="sp-main-col">
        <header className="sp-topbar">
          <div className="sp-title-group">
            <h1 className="sp-page-title">{pageTitle}</h1>
            <div key={activeRoute} className="sp-title-stripe anim-title-stripe" aria-hidden="true" />
          </div>
          <div className="sp-row" style={{ gap: 'var(--space-3)' }}>
            <span className="sp-caption num">{formattedDate}</span>
            <Badge tone="accent">{weekBadgeLabel}</Badge>
            <button
              type="button"
              className="sp-search-trigger"
              onClick={onOpenSearch}
              aria-label={searchPlaceholder}
            >
              <span className="sp-row" style={{ gap: 'var(--space-2)' }}>
                <Icon name="search" size={16} />
                <span className="sp-muted" style={{ fontSize: 'var(--text-sm)' }}>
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

        <main className="sp-content">
          <div key={activeRoute} className={`sp-page-container ${pageAnim.current}`}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
