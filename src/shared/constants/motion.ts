export type MotionLevel = 'full' | 'reduced' | 'off';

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
