import { useEffect, useState } from 'react';
import {
  applyMotionLevel,
  getMotionLevel,
  subscribeMotionChange,
  type MotionLevel,
} from './motionPrefs';

export function useMotion(): MotionLevel {
  const [level, setLevel] = useState<MotionLevel>(() => getMotionLevel());

  useEffect(() => {
    applyMotionLevel(level);
  }, [level]);

  useEffect(() => {
    const update = (): void => {
      const next = getMotionLevel();
      applyMotionLevel(next);
      setLevel(next);
    };
    const unsub = subscribeMotionChange(update);
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    mq?.addEventListener('change', update);

    const onVis = (): void => {
      if (document.hidden) {
        document.documentElement.classList.add('is-window-hidden');
      } else {
        document.documentElement.classList.remove('is-window-hidden');
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      unsub();
      mq?.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return level;
}
