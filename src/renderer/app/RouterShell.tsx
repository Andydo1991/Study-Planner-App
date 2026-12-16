import type { ReactNode } from 'react';
import type { AppScreen, WeekType } from '../../shared/types/dto';
import { Badge, Button } from '../ui';

export type NavRoute = AppScreen | 'settings';

export interface NavItem {
  id: NavRoute;
  label: string;
}

export interface RouterShellProps {
  appTitle: string;
  navItems: NavItem[];
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  formattedDate: string;
  weekBadgeLabel: string;
  weekType: WeekType;
  searchButtonLabel: string;
  onOpenSearch: () => void;
  children: ReactNode;
}

export function RouterShell({
  appTitle,
  navItems,
  activeRoute,
  onNavigate,
  formattedDate,
  weekBadgeLabel,
  searchButtonLabel,
  onOpenSearch,
  children,
}: RouterShellProps): JSX.Element {
  return (
    <div className="sp-shell">
      <aside className="sp-sidebar" aria-label={appTitle}>
        <div className="sp-brand">{appTitle}</div>
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`sp-nav-btn ${activeRoute === item.id ? 'is-active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </aside>
      <div className="sp-main-col">
        <header className="sp-topbar">
          <div className="sp-row">
            <strong>{formattedDate}</strong>
            <Badge tone="accent">{weekBadgeLabel}</Badge>
          </div>
          <Button variant="secondary" size="sm" onClick={onOpenSearch}>
            {searchButtonLabel}
          </Button>
        </header>
        <main className="sp-content">{children}</main>
      </div>
    </div>
  );
}
