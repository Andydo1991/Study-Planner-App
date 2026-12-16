import { computeSplashExitDelay, getMotionLevel, getStartupAnimationEnabled } from './motion';

let finished = false;

export function updateSplashStatus(message: string): void {
  const el = document.getElementById('sp-splash-status');
  if (el) el.textContent = message;
}

export function startSplashSlowTimer(slowMessage: string): () => void {
  const id = setTimeout(() => {
    if (!finished) {
      updateSplashStatus(slowMessage);
    }
  }, 6000);
  return () => clearTimeout(id);
}

export function finishSplash(immediate = false): void {
  if (finished) return;
  finished = true;

  const splashEl = document.getElementById('sp-splash');
  if (!splashEl) return;

  const motionLevel = getMotionLevel();
  const splashEnabled = Boolean(window.boot?.splash ?? true) && getStartupAnimationEnabled();

  if (immediate || motionLevel === 'off') {
    splashEl.remove();
    return;
  }

  const startMs = window.__spBootStart ?? 0;
  const elapsed = Math.max(0, performance.now() - startMs);
  const waitMs = computeSplashExitDelay(elapsed, splashEnabled, motionLevel);

  setTimeout(() => {
    if (!document.body.contains(splashEl)) return;
    splashEl.classList.add('is-leaving');
    let removed = false;
    const cleanup = (): void => {
      if (removed) return;
      removed = true;
      splashEl.remove();
    };
    splashEl.addEventListener('animationend', cleanup, { once: true });
    setTimeout(cleanup, 360);
  }, waitMs);
}
