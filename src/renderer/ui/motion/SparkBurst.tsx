import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useState } from 'react';
import { EASE_OUT_EXPO } from './motionTokens';
import { useMotion } from './useMotion';

export interface CompletionPulseProps {
  /** Incrementing this value above 0 emits a crisp single hairline ring pulse. */
  burstKey: number;
  size?: 'sm' | 'md' | 'lg' | undefined;
  className?: string | undefined;
}

const SIZE_CONFIG = {
  sm: { ring: 30 },
  md: { ring: 64 },
  lg: { ring: 112 },
} as const;

export function useSparkBurst(): { burstKey: number; triggerBurst: () => void } {
  const [burstKey, setBurstKey] = useState(0);
  const triggerBurst = useCallback(() => {
    setBurstKey((prev) => prev + 1);
  }, []);
  return { burstKey, triggerBurst };
}

/**
 * Refined single-ring architectural pulse for meaningful completion moments
 * (tasks finished, Pomodoro complete). Respects `reduced` / `off` motion settings.
 */
export function CompletionPulse({
  burstKey,
  size = 'md',
  className = '',
}: CompletionPulseProps): JSX.Element | null {
  const level = useMotion();
  if (level === 'off' || burstKey <= 0) return null;

  const cfg = SIZE_CONFIG[size];

  return (
    <div className={`sp-completion-pulse ${className}`.trim()} aria-hidden="true">
      <AnimatePresence>
        <motion.span
          key={`ring-${burstKey}`}
          className="sp-completion-ring"
          style={{ width: cfg.ring, height: cfg.ring }}
          initial={{ scale: 0.72, opacity: 0.75 }}
          animate={{ scale: 1.45, opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: level === 'reduced' ? 0.28 : 0.52, ease: EASE_OUT_EXPO }}
        />
      </AnimatePresence>
    </div>
  );
}

/** Backwards-compatible alias pointing to the refined architectural CompletionPulse. */
export const SparkBurst = CompletionPulse;
