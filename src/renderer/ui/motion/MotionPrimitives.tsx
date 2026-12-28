import { animate, stagger, svg } from 'animejs';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  type Variants,
} from 'motion/react';
import {
  Children,
  isValidElement,
  useEffect,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { getMotionLevel } from './motionPrefs';
import { EASE_OUT_EXPO } from './motionTokens';
import { useMotion } from './useMotion';

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.032,
      delayChildren: 0.01,
    },
  },
};

const itemFullVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: EASE_OUT_EXPO },
  },
};

const itemReducedVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.14, ease: 'easeOut' },
  },
};

export function Stagger({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}): JSX.Element {
  const level = useMotion();
  const childArray = Children.toArray(children);

  if (level === 'off') {
    return <div className={className.trim()}>{children}</div>;
  }

  const variants = level === 'reduced' ? itemReducedVariants : itemFullVariants;

  return (
    <motion.div
      className={className.trim()}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {childArray.map((child, idx) => {
        const key = isValidElement(child) && child.key !== null ? child.key : idx;
        return (
          <motion.div
            key={key}
            variants={variants}
            layout={level === 'full' ? 'position' : false}
            style={{ minWidth: 0 }}
          >
            {child}
          </motion.div>
        );
      })}
    </motion.div>
  );
}

export function StaggerItem({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}): JSX.Element {
  const level = useMotion();
  if (level === 'off') {
    return <div className={className.trim()}>{children}</div>;
  }
  return (
    <motion.div
      className={className.trim()}
      variants={level === 'reduced' ? itemReducedVariants : itemFullVariants}
      style={{ minWidth: 0 }}
    >
      {children}
    </motion.div>
  );
}

export function Presence({
  present,
  exitClass = 'is-leaving',
  durationMs = 180,
  children,
}: {
  present: boolean;
  exitClass?: string;
  durationMs?: number;
  children: ReactNode;
}): JSX.Element | null {
  const level = useMotion();

  if (level === 'off') {
    return present ? <div>{children}</div> : null;
  }

  const dur = Math.max(0.08, durationMs / 1000);

  return (
    <AnimatePresence initial={false}>
      {present ? (
        <motion.div
          key="presence-content"
          data-exit-class={exitClass}
          initial={level === 'reduced' ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={level === 'reduced' ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97 }}
          transition={
            level === 'reduced'
          ? { duration: 0.14, ease: 'easeOut' }
          : { duration: dur, ease: EASE_OUT_EXPO }
          }
        >
      {children}
    </motion.div>
  ) : null
}
    </AnimatePresence >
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
  const motionVal = useMotionValue(value);
  const springVal = useSpring(motionVal, { stiffness: 260, damping: 30, mass: 0.75 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (level === 'off' || level === 'reduced') {
      motionVal.jump(value);
      setDisplay(value);
      return;
    }
    motionVal.set(value);
  }, [value, level, motionVal]);

  useMotionValueEvent(springVal, 'change', (latest) => {
    setDisplay(Math.round(latest));
  });

  return (
      <span className={`num ${className}`.trim()}>
        {display}
        {suffix}
    </span >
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
      duration: level === 'reduced' ? 220 : 480,
      ease: 'outCubic',
      delay: stagger(level === 'reduced' ? 18 : 45),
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
    { duration: Math.round(durationMs * scale), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
}
