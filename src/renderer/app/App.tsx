import { useEffect, useState } from 'react';
import type { BootstrapState } from '../../shared/types/api';
import { Card } from '../ui';
import { RouterShell, type NavItem, type NavRoute } from './RouterShell';

const SHELL_NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Today' },
  { id: 'timetable', label: 'Timetable' },
  { id: 'homework', label: 'Homework' },
  { id: 'exams', label: 'Exams' },
  { id: 'grades', label: 'Grades' },
  { id: 'focus', label: 'Focus' },
  { id: 'ib-tracker', label: 'IB Tracker' },
  { id: 'settings', label: 'Settings' },
];

export function App(): JSX.Element {
  const [bootstrap, setBootstrap] = useState<BootstrapState | null>(null);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('today');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void window.studyPlanner.app.getBootstrap().then((res) => {
      if (!mounted) return;
      if (res.ok) {
        setBootstrap(res.data);
        setActiveRoute(res.data.settings.general?.defaultScreen ?? 'today');
      } else {
        setErrorMsg(res.error.messageKey);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (errorMsg) {
    return (
      <div style={{ padding: 'var(--space-6)' }}>
        <Card title="Startup Error">
          <p className="sp-error-text">{errorMsg}</p>
        </Card>
      </div>
    );
  }

  if (!bootstrap) {
    return <div style={{ padding: 'var(--space-6)' }}>...</div>;
  }

  return (
    <RouterShell
      appTitle="Study Planner"
      navItems={SHELL_NAV_ITEMS}
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      formattedDate={bootstrap.todayIso}
      weekBadgeLabel={`Week ${bootstrap.weekType}`}
      weekType={bootstrap.weekType}
      searchButtonLabel="Search (Ctrl+K)"
      onOpenSearch={() => undefined}
    >
      <Card title={activeRoute}>
        <p className="sp-muted">Shell ready — Electron {bootstrap.electronVersion}</p>
      </Card>
    </RouterShell>
  );
}
