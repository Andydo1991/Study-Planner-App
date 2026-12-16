import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import Lenis from 'lenis';
import { useMotion } from './useMotion';

/**
 * Attaches Lenis inertial smooth scrolling to a scrollable main container
 * driven by GSAP's ticker, honoring user motion preferences and window visibility.
 */
export function useSmoothScroll(
  wrapperRef: RefObject<HTMLElement | null>,
  resetKey: string,
): void {
  const level = useMotion();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || level !== 'full') {
      lenisRef.current = null;
      return;
    }

    const content = (wrapper.firstElementChild as HTMLElement | null) ?? wrapper;
    const lenis = new Lenis({
      wrapper,
      content,
      lerp: 0.12,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      autoResize: true,
      // Allow scrollable popovers, tables, or time columns inside the page to scroll natively.
      prevent: (node) =>
        Boolean(
          node.closest('.sp-popover, .sp-tp-col, .sp-select-menu, .sp-tt-wrap, .sp-modal'),
        ),
    });
    lenisRef.current = lenis;

    const tick = (timeSec: number): void => {
      if (!document.hidden) {
        lenis.raf(timeSec * 1000);
      }
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      if (lenisRef.current === lenis) {
        lenisRef.current = null;
      }
    };
  }, [wrapperRef, level]);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else if (wrapperRef.current) {
      wrapperRef.current.scrollTop = 0;
    }
  }, [resetKey, wrapperRef]);
}
