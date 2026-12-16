import { animate, stagger, svg } from 'animejs';
import gsap from 'gsap';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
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
  const level = useMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || level === 'off') return;
    const targets = Array.from(el.children) as HTMLElement[];
    if (targets.length === 0) return;

    const ctx = gsap.context(() => {
      if (level === 'reduced') {
        gsap.fromTo(
          targets,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.2,
            stagger: 0.02,
            ease: 'power2.out',
            clearProps: 'opacity',
          },
        );
      } else {
        gsap.fromTo(
          targets,
          { opacity: 0, y: 14, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.42,
            stagger: 0.045,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
        );
      }
    }, el);

    return () => ctx.revert();
  }, [level]);

  return (
    <div ref={containerRef} className={className.trim()}>
      {children}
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
    if (level === 'off' || level === 'reduced' || Math.abs(value - startVal) < 2) {
      setDisplay(value);
      return;
    }
    const proxy = { val: startVal };
    const tween = gsap.to(proxy, {
      val: value,
      duration: 0.55,
      ease: 'power3.out',
      onUpdate: () => setDisplay(Math.round(proxy.val)),
    });
    return () => {
      tween.kill();
    };
  }, [value, level]);

  return (
    <span className={`num ${className}`.trim()}>
      {display}
      {suffix}
    </span>
  );
}

/**
 * Draws inline SVG strokes smoothly using Anime.js when mounted or when deps change.
 */
export function useSvgDraw(ref: RefObject<HTMLElement | null>, keyDep: string | number = ''): void {
  const level = useMotion();

  useEffect(() => {
    const root = ref.current;
    if (!root || level === 'off') return;
    const shapes = root.querySelectorAll('path, circle, rect, line, polyline, polygon');
    if (shapes.length === 0) return;

    const drawables = svg.createDrawable(shapes);
    if (drawables.length === 0) return;

    const anim = animate(drawables, {
      draw: '0 1',
      opacity: [0.25, 1],
      duration: level === 'reduced' ? 240 : 520,
      ease: 'outCubic',
      delay: stagger(level === 'reduced' ? 20 : 55),
    });

    return () => {
      anim.revert();
    };
  }, [ref, keyDep, level]);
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
