import { animate } from 'animejs';
import { motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import {
  EASE_OUT_EXPO,
  INSTANT_TRANSITION,
  REDUCED_FADE,
  SPRING_BOUNCY,
  SPRING_GENTLE,
  SPRING_SMOOTH,
  useMotion,
  useSvgDraw,
} from './motion';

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
  const motionLevel = useMotion();
  const layoutId = `sp-tabs-${useId()}`;

  return (
    <div className="sp-tabs" role="tablist">
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`sp-tab-btn ${active ? 'is-active' : ''}`}
            onClick={() => onChange(item.id)}
          >
            <span className="sp-tab-label">{item.label}</span>
            {active ? (
              <motion.span
                {...(motionLevel === 'off' ? {} : { layoutId })}
                className="sp-tab-indicator"
                aria-hidden="true"
                transition={motionLevel === 'full' ? SPRING_SMOOTH : INSTANT_TRANSITION}
              />
            ) : null}
          </button>
        );
      })}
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
  const motionLevel = useMotion();
  const layoutId = `sp-seg-${useId()}`;

  return (
    <div className="sp-segmented" role="tablist">
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`sp-seg-btn ${active ? 'is-active' : ''}`}
            onClick={() => onChange(item.id)}
          >
            {active ? (
              <motion.span
                {...(motionLevel === 'off' ? {} : { layoutId })}
                className="sp-seg-thumb-motion"
                aria-hidden="true"
                transition={motionLevel === 'full' ? SPRING_SMOOTH : INSTANT_TRANSITION}
              />
            ) : null}
            <span className="sp-seg-label">{item.label}</span>
          </button>
        );
      })}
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
  const motionLevel = useMotion();
  const clamped = Math.max(0, Math.min(100, percent));
  const rounded = Math.round(clamped);
  const isStripe = variant === 'stripe';
  const fillCls =
    `sp-progress-fill ${isStripe ? 'is-stripe' : rounded === 100 ? 'is-complete' : ''} ${motionLevel === 'full' && clamped > 0 && clamped < 100 ? 'is-animated' : ''}`.trim();

  return (
    <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
      <div
        className={`sp-progress-track ${isStripe ? 'is-stripe' : ''}`.trim()}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
      >
        {smooth || motionLevel === 'off' ? (
          <div className={fillCls} style={{ width: `${clamped}%`, transition: 'none' }} />
        ) : (
          <motion.div
            className={fillCls}
            initial={{ width: '0%' }}
            animate={{ width: `${clamped}%` }}
            transition={motionLevel === 'reduced' ? REDUCED_FADE : SPRING_GENTLE}
            style={{ transition: 'none' }}
          />
        )}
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
  const motionLevel = useMotion();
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
        {smooth || motionLevel === 'off' ? (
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
            style={{ transition: 'none' }}
          />
        ) : (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={clamped >= 100 ? 'var(--success)' : 'var(--primary)'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={motionLevel === 'reduced' ? REDUCED_FADE : SPRING_GENTLE}
          />
        )}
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
  const iconWrapRef = useRef<HTMLDivElement | null>(null);
  const sparkRef = useRef<HTMLSpanElement | null>(null);
  const motionLevel = useMotion();

  useSvgDraw(iconWrapRef, icon);

  useEffect(() => {
    if (!sparkRef.current || motionLevel === 'off') return;
    const anim = animate(sparkRef.current, {
      scale: [0, 1],
      opacity: [0, 1],
      duration: 380,
      delay: 180,
      ease: 'outBack',
    });
    return () => {
      anim.revert();
    };
  }, [icon, motionLevel]);

  return (
    <motion.div
      className="sp-stack sp-empty-aurora"
      initial={motionLevel === 'off' ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionLevel === 'full' ? SPRING_SMOOTH : REDUCED_FADE}
    >
      <div ref={iconWrapRef} className="sp-empty-icon-wrap" aria-hidden="true">
        <Icon name={icon} size={32} />
        <span ref={sparkRef} className="sp-spark-dot sp-empty-spark" />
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
    </motion.div>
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
  const motionLevel = useMotion();

  useEffect(() => {
    const id = setTimeout(onDismiss, 5000);
    return () => clearTimeout(id);
  }, [onDismiss]);

  const borderColor =
    tone === 'danger' ? 'var(--danger)' : tone === 'success' ? 'var(--success)' : 'var(--primary)';
  const iconName: IconName =
    tone === 'danger' ? 'warning' : tone === 'success' ? 'check' : 'info';

  return (
    <motion.div
      role="status"
      aria-live="polite"
      className="sp-toast"
      style={{ borderLeft: `4px solid ${borderColor}`, overflow: 'hidden' }}
      initial={
        motionLevel === 'off'
          ? false
          : motionLevel === 'reduced'
            ? { opacity: 0 }
            : { opacity: 0, y: 16, scale: 0.96 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      {...(motionLevel === 'off'
        ? {}
        : {
            exit: motionLevel === 'reduced' ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 },
          })}
      transition={
        motionLevel === 'off'
          ? INSTANT_TRANSITION
          : motionLevel === 'reduced'
            ? { duration: 0.14, ease: EASE_OUT_EXPO }
            : { duration: 0.22, ease: EASE_OUT_EXPO }
      }
    >
      <motion.span
        className="sp-toast-icon"
        style={{ color: borderColor, display: 'inline-flex', flexShrink: 0 }}
        initial={motionLevel === 'full' ? { scale: 0.65, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={SPRING_BOUNCY}
        aria-hidden="true"
      >
        <Icon name={iconName} size={16} />
      </motion.span>
      <span style={{ flex: 1 }}>{message}</span>
      <Button variant="ghost" iconOnly onClick={onDismiss} aria-label={dismissLabel}>
        <Icon name="close" size={16} />
      </Button>
      <div className="sp-toast-bar" aria-hidden="true" />
    </motion.div>
  );
}
