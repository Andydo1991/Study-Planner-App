import { AnimatePresence, motion } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import { Icon } from './Icon';
import { EASE_OUT_EXPO, INSTANT_TRANSITION, REDUCED_FADE, useMotion } from './motion';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  glass?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  closeLabel = 'Close',
  size = 'sm',
  glass = false,
  footer,
  children,
}: ModalProps): JSX.Element | null {
  const motionLevel = useMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const sizeCls = size === 'sm' ? '' : `sp-modal-${size}`;
  const glassCls = glass ? 'sp-modal-glass' : '';

  const backdropTransition =
    motionLevel === 'off'
      ? INSTANT_TRANSITION
      : { duration: motionLevel === 'reduced' ? 0.14 : 0.18, ease: EASE_OUT_EXPO };

  const dialogInitial =
    motionLevel === 'off'
      ? false
      : motionLevel === 'reduced'
        ? { opacity: 0 }
        : { opacity: 0, scale: 0.96, y: 10 };

  const dialogExitProp =
    motionLevel === 'off'
      ? {}
      : {
          exit:
            motionLevel === 'reduced'
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.97, y: 6 },
        };

  const backdropExitProp = motionLevel === 'off' ? {} : { exit: { opacity: 0 } };

  const dialogTransition =
    motionLevel === 'off'
      ? INSTANT_TRANSITION
      : motionLevel === 'reduced'
        ? REDUCED_FADE
        : { duration: 0.2, ease: EASE_OUT_EXPO };

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key="sp-modal-backdrop"
          className="sp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={motionLevel === 'off' ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          {...backdropExitProp}
          transition={backdropTransition}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="sp-modal-dialog"
            className={`sp-modal ${sizeCls} ${glassCls}`.trim()}
            initial={dialogInitial}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            {...dialogExitProp}
            transition={dialogTransition}
          >
            <header className="sp-modal-header">
              <h2 className="sp-modal-title">{title}</h2>
              <Button variant="ghost" iconOnly onClick={onClose} aria-label={closeLabel} title={closeLabel}>
                <Icon name="close" size={18} />
              </Button>
            </header>
            <div className="sp-modal-body">{children}</div>
            {footer ? <footer className="sp-modal-footer">{footer}</footer> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
