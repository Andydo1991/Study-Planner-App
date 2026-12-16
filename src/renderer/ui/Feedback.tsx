import { useEffect, useState, type ReactNode } from 'react';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

export interface BadgeProps {
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'accent' | 'info';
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

export function Tabs({
  items,
  activeId,
  onChange,
}: {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
}): JSX.Element {
  return (
    <div className="sp-tabs" role="tablist">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === activeId}
          className={`sp-tab-btn ${item.id === activeId ? 'is-active' : ''}`}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function SegmentedControl({
  items,
  activeId,
  onChange,
}: {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
}): JSX.Element {
  return (
    <div className="sp-segmented" role="tablist">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === activeId}
          className={`sp-seg-btn ${item.id === activeId ? 'is-active' : ''}`}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({
  percent,
  label,
  variant = 'solid',
  smooth = false,
}: {
  percent: number;
  label?: string;
  variant?: 'solid' | 'stripe';
  smooth?: boolean;
}): JSX.Element {
  const clamped = Math.max(0, Math.min(100, percent));
  const rounded = Math.round(clamped);
  const isStripe = variant === 'stripe';
  return (
    <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
      <div
        className={`sp-progress-track ${isStripe ? 'is-stripe' : ''}`.trim()}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
      >
        <div
          className={`sp-progress-fill ${isStripe ? 'is-stripe' : rounded === 100 ? 'is-complete' : ''}`.trim()}
          style={{ width: `${clamped}%`, ...(smooth ? { transition: 'none' } : {}) }}
        />
      </div>
      {label ? <span className="sp-caption num">{label}</span> : null}
    </div>
  );
}

export function ProgressRing({
  percent,
  size = 76,
  strokeWidth = 7,
  smooth = false,
  children,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  smooth?: boolean;
  children?: ReactNode;
}): JSX.Element {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - clamped / 100);

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
    >
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={clamped >= 100 ? 'var(--success)' : 'var(--primary)'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{
            transition: smooth ? 'none' : 'stroke-dashoffset var(--dur-slow) var(--ease-out)',
          }}
        />
      </svg>
      {children ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: IconName;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon = 'empty',
  action,
}: EmptyStateProps): JSX.Element {
  return (
    <div className="sp-stack sp-empty-aurora anim-empty-rise">
      <div className="sp-empty-icon-wrap" aria-hidden="true">
        <Icon name={icon} size={32} />
        <span className="sp-spark-dot sp-empty-spark" />
      </div>
      <p
        style={{
          margin: 0,
          fontFamily: 'var(--font-display)',
          fontSize: 22,
          fontWeight: 400,
          letterSpacing: '-0.015em',
          color: 'var(--text)',
        }}
      >
        {title}
      </p>
      {description ? (
        <p className="sp-muted" style={{ margin: 0, maxWidth: 420 }}>
          {description}
        </p>
      ) : null}
      {action ? <div style={{ marginTop: 'var(--space-2)' }}>{action}</div> : null}
    </div>
  );
}

export function SkeletonList({ count = 3 }: { count?: number }): JSX.Element {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setVisible(true), 150);
    return () => clearTimeout(id);
  }, []);

  if (!visible) return <div aria-busy="true" />;

  return (
    <div className="sp-stack anim-fade-up" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="sp-skeleton" />
      ))}
    </div>
  );
}

export function ErrorBanner({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}): JSX.Element {
  return (
    <div className="sp-error-banner" role="alert">
      <span className="sp-row" style={{ gap: 'var(--space-2)' }}>
        <Icon name="warning" size={18} />
        <span>{message}</span>
      </span>
      <Button size="sm" variant="danger-outline" onClick={onRetry}>
        {retryLabel}
      </Button>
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
  dismissLabel = 'Close',
  onDismiss,
}: ToastProps): JSX.Element {
  useEffect(() => {
    const id = setTimeout(onDismiss, 5000);
    return () => clearTimeout(id);
  }, [onDismiss]);

  const borderColor =
    tone === 'danger' ? 'var(--danger)' : tone === 'success' ? 'var(--success)' : 'var(--primary)';

  return (
    <div
      role="status"
      aria-live="polite"
      className="sp-toast anim-toast"
      style={{ borderLeft: `4px solid ${borderColor}` }}
    >
      <span style={{ flex: 1 }}>{message}</span>
      <Button variant="ghost" iconOnly onClick={onDismiss} aria-label={dismissLabel}>
        <Icon name="close" size={16} />
      </Button>
      <div className="sp-toast-bar" aria-hidden="true" />
    </div>
  );
}
