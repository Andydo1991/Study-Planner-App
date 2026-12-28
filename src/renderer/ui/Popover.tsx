import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { useMotion } from './motion';

export interface PopoverProps {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  matchAnchorWidth?: boolean | undefined;
  minWidth?: number | undefined;
  maxWidth?: number | undefined;
  align?: 'start' | 'end' | undefined;
  className?: string | undefined;
  children: ReactNode;
}

interface PopoverCoords {
  top: number;
  left: number;
  width?: number;
  ready: boolean;
}

export function Popover({
  open,
  anchorRef,
  onClose,
  matchAnchorWidth = false,
  minWidth,
  maxWidth,
  align = 'start',
  className = '',
  children,
}: PopoverProps): JSX.Element | null {
  const motionLevel = useMotion();
  const popRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<PopoverCoords>({ top: 0, left: 0, ready: false });

  const reposition = useCallback(() => {
    const anchor = anchorRef.current;
    const pop = popRef.current;
    if (!anchor || !pop) return;

    const aRect = anchor.getBoundingClientRect();
    const width = matchAnchorWidth ? Math.max(aRect.width, minWidth ?? 0) : undefined;
    const popW = width ?? Math.min(pop.offsetWidth || 260, maxWidth ?? 600);
    const popH = pop.offsetHeight || 240;

    const spaceBelow = window.innerHeight - aRect.bottom - 12;
    const spaceAbove = aRect.top - 12;
    const flipUp = spaceBelow < popH && spaceAbove > spaceBelow;
    const top = flipUp
      ? Math.max(12, aRect.top - 6 - popH)
      : Math.min(Math.max(12, aRect.bottom + 6), Math.max(12, window.innerHeight - popH - 12));

    const rawLeft = align === 'end' ? aRect.right - popW : aRect.left;
    const left = Math.min(
      Math.max(12, rawLeft),
      Math.max(12, window.innerWidth - popW - 12),
    );

    setCoords({ top, left, ...(width !== undefined ? { width } : {}), ready: true });
  }, [anchorRef, matchAnchorWidth, minWidth, maxWidth, align]);

  useLayoutEffect(() => {
    if (!open) {
      setCoords((c) => (c.ready ? { ...c, ready: false } : c));
      return;
    }
    reposition();
  }, [open, reposition]);

  useEffect(() => {
    if (!open) return;

    const onMouseDown = (e: MouseEvent): void => {
      const target = e.target as Node | null;
      if (!target) return;
      if (anchorRef.current?.contains(target) || popRef.current?.contains(target)) return;
      onClose();
    };

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }
    };

    const ro =
      typeof ResizeObserver !== 'undefined' && popRef.current
        ? new ResizeObserver(() => reposition())
        : null;
    if (ro && popRef.current) ro.observe(popRef.current);

    window.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);

    return () => {
      ro?.disconnect();
      window.removeEventListener('mousedown', onMouseDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, anchorRef, onClose, reposition]);

  useLayoutEffect(() => {
    if (!open || !coords.ready || !popRef.current || motionLevel === 'off') return;
    const el = popRef.current;
    const tween =
      motionLevel === 'reduced'
        ? gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.14, ease: 'power2.out', clearProps: 'opacity' })
        : gsap.fromTo(
            el,
            { opacity: 0, y: -6, scale: 0.97 },
            { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: 'power3.out', clearProps: 'transform,opacity' },
          );
    return () => {
      tween.kill();
    };
  }, [open, coords.ready, motionLevel]);

  if (!open) return null;

  const style: CSSProperties = {
    position: 'fixed',
    top: coords.top,
    left: coords.left,
    ...(coords.width !== undefined ? { width: coords.width } : {}),
    ...(minWidth !== undefined ? { minWidth } : {}),
    ...(maxWidth !== undefined ? { maxWidth } : {}),
    visibility: coords.ready ? 'visible' : 'hidden',
  };

  return createPortal(
    <div
      ref={popRef}
      className={`sp-popover ${className}`.trim()}
      style={style}
    >
      {children}
    </div>,
    document.body,
  );
}
