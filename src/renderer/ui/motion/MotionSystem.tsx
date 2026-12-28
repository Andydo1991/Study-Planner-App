import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';
import { SPRING_SMOOTH } from './motionTokens';
import { useMotion } from './useMotion';

/**
 * Global MotionConfig bridge syncing Study Planner's motion level
 * (`full` | `reduced` | `off`) with Motion's spring physics system.
 */
export function MotionSystemProvider({ children }: { children: ReactNode }): JSX.Element {
  const level = useMotion();
  const reducedMotion = level === 'full' ? 'user' : 'always';

  return (
    <MotionConfig reducedMotion={reducedMotion} transition={SPRING_SMOOTH}>
      {children}
    </MotionConfig>
  );
}
