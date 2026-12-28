import type { Transition } from 'motion/react';
import type { MotionLevel } from '../../../shared/constants/motion';

/**
 * Design Engineering motion tokens (Linear / Family / Emil Kowalski inspired).
 * Crisp deceleration, grounded surfaces, and zero bouncy cartoon overshoot.
 */
export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 560,
  damping: 36,
  mass: 0.65,
};

export const SPRING_SMOOTH: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.8,
};

export const SPRING_ODOMETER: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 30,
  mass: 0.85,
};

export const SPRING_GENTLE: Transition = {
  type: 'spring',
  stiffness: 280,
  damping: 28,
  mass: 0.9,
};

/** Backwards-compatible alias refined for crisp settling. */
export const SPRING_BOUNCY: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 30,
  mass: 0.72,
};

export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;
export const EASE_FAST_OUT = [0.16, 1, 0.3, 1] as const;

export const REDUCED_FADE: Transition = {
  duration: 0.14,
  ease: 'easeOut',
};

export const INSTANT_TRANSITION: Transition = {
  duration: 0.01,
};

/** Select a transition respecting the user's motion level (full / reduced / off). */
export function transitionFor(
  level: MotionLevel,
  full: Transition,
  reduced: Transition = REDUCED_FADE,
): Transition {
  if (level === 'off') return INSTANT_TRANSITION;
  if (level === 'reduced') return reduced;
  return full;
}
