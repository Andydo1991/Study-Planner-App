import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { getMotionLevel } from './motionPrefs';
import { useMotion } from './useMotion';

export function Stagger({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}): JSX.Element {
  const items = Children.toArray(children);
  return (
    <div className={`anim-stagger ${className}`.trim()}>
      {items.map((child, idx) => {
        const delayIdx = Math.min(idx, 9);
        if (isValidElement<{ style?: CSSProperties }>(child)) {
          return cloneElement(child as ReactElement<{ style?: CSSProperties }>, {
            style: {
              ...child.props.style,
              '--i': delayIdx,
            } as CSSProperties,
          });
        }
        return (
          <div key={idx} style={{ '--i': delayIdx } as CSSProperties}>
            {child}
          </div>
        );
      })}
    </div>
  );
}

export function Presence({
  present,
  exitClass = 'is-leaving',
  durationMs = 160,
  children,
}: {
  present: boolean;
  exitClass?: string;
  durationMs?: number;
  children: ReactNode;
}): JSX.Element | null {
  const level = useMotion();
  const [rendered, setRendered] = useState(present);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (present) {
      setRendered(true);
      setLeaving(false);
      return;
    }
    if (!rendered) return;
    if (level === 'off') {
      setRendered(false);
      return;
    }
    setLeaving(true);
    const timer = setTimeout(() => {
      setRendered(false);
      setLeaving(false);
    }, durationMs);
    return () => clearTimeout(timer);
  }, [present, rendered, level, durationMs]);

  if (!rendered) return null;

  return (
    <div
      className={leaving ? exitClass : undefined}
      onAnimationEnd={() => {
        if (leaving) {
          setRendered(false);
          setLeaving(false);
        }
      }}
    >
      {children}
    </div>
  );
}

export function AnimatedNumber({
  value,
  suffix = '',
  className = '',
}: {
  value: number;
  suffix?: string;
  className?: string;
}): JSX.Element {
  const level = useMotion();
  const prevRef = useRef(value);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;
    if (level === 'off' || level === 'reduced' || Math.abs(value - startVal) < 3) {
      setDisplay(value);
      return;
    }
    const dur = 400;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number): void => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, level]);

  return (
    <span className={`num ${className}`.trim()}>
      {display}
      {suffix}
    </span>
  );
}

export function flip(element: HTMLElement | null, firstRect: DOMRect, durationMs = 180): void {
  if (!element || typeof element.animate !== 'function') return;
  const level = getMotionLevel();
  if (level === 'off') return;
  const lastRect = element.getBoundingClientRect();
  const dx = firstRect.left - lastRect.left;
  const dy = firstRect.top - lastRect.top;
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
  const scale = level === 'reduced' ? 0.6 : 1;
  element.animate(
    [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
    { duration: Math.round(durationMs * scale), easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
  );
}
