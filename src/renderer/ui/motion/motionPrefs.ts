export type MotionLevel = 'full' | 'reduced' | 'off';

const MOTION_STORAGE_KEY = 'sp-motion-level';
const SPLASH_STORAGE_KEY = 'sp-startup-animation';
const MOTION_EVENT = 'sp-motion-changed';

export function resolveMotionLevel(stored: string | null | undefined, osReduced: boolean): MotionLevel {
  if (stored === 'full' || stored === 'reduced' || stored === 'off') {
    return stored;
  }
  return osReduced ? 'reduced' : 'full';
}

export function computeSplashExitDelay(
  elapsedMs: number,
  splashEnabled: boolean,
  motionLevel: MotionLevel,
): number {
  if (motionLevel === 'off') return 0;
  const minMs = !splashEnabled || motionLevel === 'reduced' ? 300 : 1400;
  return Math.max(0, minMs - elapsedMs);
}

export function getMotionLevel(): MotionLevel {
  if (typeof window === 'undefined') return 'full';
  try {
    const stored = window.localStorage.getItem(MOTION_STORAGE_KEY);
    const osReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return resolveMotionLevel(stored, osReduced);
  } catch {
    return 'full';
  }
}

export function applyMotionLevel(level: MotionLevel): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset['motion'] = level;
}

export function setMotionLevel(level: MotionLevel): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MOTION_STORAGE_KEY, level);
    } catch {
      // Ignore storage error
    }
    applyMotionLevel(level);
    window.dispatchEvent(new CustomEvent(MOTION_EVENT, { detail: level }));
  }
}

export function getStartupAnimationEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(SPLASH_STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setStartupAnimationEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPLASH_STORAGE_KEY, enabled ? '1' : '0');
    window.dispatchEvent(new CustomEvent(MOTION_EVENT));
  } catch {
    // Ignore storage error
  }
}

export function subscribeMotionChange(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = (): void => cb();
  window.addEventListener(MOTION_EVENT, handler);
  return () => window.removeEventListener(MOTION_EVENT, handler);
}

let themeTimer: ReturnType<typeof setTimeout> | null = null;

export function triggerThemeTransition(): void {
  if (typeof document === 'undefined' || getMotionLevel() === 'off') return;
  const root = document.documentElement;
  root.classList.add('theme-transition');
  if (themeTimer) clearTimeout(themeTimer);
  themeTimer = setTimeout(() => {
    root.classList.remove('theme-transition');
    themeTimer = null;
  }, 260);
}
