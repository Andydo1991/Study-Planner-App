import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeSplashExitDelay, resolveMotionLevel } from '../../src/shared/constants/motion';

describe('Motion system & startup splash timing', () => {
  it('resolves motion level from stored preference and OS reduced-motion setting', () => {
    expect(resolveMotionLevel(null, false)).toBe('full');
    expect(resolveMotionLevel(null, true)).toBe('reduced');
    expect(resolveMotionLevel('full', true)).toBe('full');
    expect(resolveMotionLevel('reduced', false)).toBe('reduced');
    expect(resolveMotionLevel('off', false)).toBe('off');
  });

  it('computes splash exit wait honoring 1400ms full, 300ms fast path, and 0ms off mode', () => {
    expect(computeSplashExitDelay(200, true, 'full')).toBe(1200);
    expect(computeSplashExitDelay(1600, true, 'full')).toBe(0);
    expect(computeSplashExitDelay(100, false, 'full')).toBe(200);
    expect(computeSplashExitDelay(100, true, 'reduced')).toBe(200);
    expect(computeSplashExitDelay(500, true, 'reduced')).toBe(0);
    expect(computeSplashExitDelay(50, true, 'off')).toBe(0);
  });

  it('disables animations and transitions in motion.css when data-motion="off"', () => {
    const css = readFileSync(resolve('src/renderer/theme/motion.css'), 'utf8');
    expect(css).toContain(":root[data-motion='off']");
    expect(css).toContain('animation-duration: 0.01ms !important');
    expect(css).toContain('transition-duration: 0.01ms !important');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain(':root.is-window-hidden *');
    expect(css).toContain('.sp-odometer');
    expect(css).toContain('.sp-checkbox-box');
    expect(css).toContain('.sp-switch');
    expect(css).toContain('.sp-cal-selected-ring');
    expect(css).toContain('.sp-cmd-highlight');
  });
});
