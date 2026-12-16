import type { ReactNode } from 'react';
import { Button } from './Button';

export interface BadgeProps {
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'accent';
  children: ReactNode;
}

export function Badge({ tone = 'neutral', children }: BadgeProps): JSX.Element {
  const cls = tone === 'neutral' ? 'sp-badge' : `sp-badge sp-badge-${tone}`;
  return <span className={cls}>{children}</span>;
}

export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
}

export function Tabs({ items, activeId, onChange }: TabsProps): JSX.Element {
  return (
    <div className="sp-tabs" role="tablist">
      {items.map((item) => (
        <Button
          key={item.id}
          role="tab"
          aria-selected={item.id === activeId}
          variant={item.id === activeId ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </Button>
      ))}
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps): JSX.Element {
  return (
    <div
      className="sp-stack"
      style={{ padding: 'var(--space-6)', textAlign: 'center', alignItems: 'center' }}
    >
      <p style={{ margin: 0, fontWeight: 600 }}>{title}</p>
      {description ? (
        <p className="sp-muted" style={{ margin: 0 }}>
          {description}
        </p>
      ) : null}
      {action}
    </div>
  );
}

export interface ToastProps {
  message: string;
  tone?: 'info' | 'success' | 'danger';
  dismissLabel?: string;
  onDismiss: () => void;
}

export function Toast({
  message,
  tone = 'info',
  dismissLabel = '×',
  onDismiss,
}: ToastProps): JSX.Element {
  const borderColor =
    tone === 'danger'
      ? 'var(--status-danger)'
      : tone === 'success'
        ? 'var(--status-success)'
        : 'var(--accent-primary)';
  return (
    <div
      role="status"
      className="sp-card sp-row"
      style={{
        position: 'fixed',
        right: 'var(--space-4)',
        bottom: 'var(--space-4)',
        zIndex: 60,
        borderLeft: `4px solid ${borderColor}`,
        maxWidth: '420px',
      }}
    >
      <span style={{ flex: 1 }}>{message}</span>
      <Button variant="ghost" size="sm" onClick={onDismiss} aria-label={dismissLabel}>
        {dismissLabel}
      </Button>
    </div>
  );
}
