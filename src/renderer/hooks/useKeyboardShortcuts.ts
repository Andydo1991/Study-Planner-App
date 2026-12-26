import { useEffect } from 'react';
import type { NavRoute } from '../app/RouterShell';

const ROUTE_KEYS: Record<string, NavRoute> = {
  '1': 'today',
  '2': 'timetable',
  '3': 'homework',
  '4': 'exams',
  '5': 'grades',
  '6': 'focus',
  '7': 'ib-tracker',
  '8': 'calendar',
  '9': 'library',
};

export function useKeyboardShortcuts(handlers: {
  onNavigate: (route: NavRoute) => void;
  onOpenSearch: () => void;
  onOpenQuickAdd: () => void;
}): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === 'k') {
        e.preventDefault();
        handlers.onOpenSearch();
      } else if (key === 'n') {
        e.preventDefault();
        handlers.onOpenQuickAdd();
      } else if (key === ',') {
        e.preventDefault();
        handlers.onNavigate('settings');
      } else if (ROUTE_KEYS[key]) {
        e.preventDefault();
        handlers.onNavigate(ROUTE_KEYS[key]!);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers]);
}
