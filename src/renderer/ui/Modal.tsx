import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { Button } from './Button';
import { Icon } from './Icon';
import { useMotion } from './motion';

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
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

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

  useLayoutEffect(() => {
    if (!open || motionLevel === 'off') return;
    const ctx = gsap.context(() => {
      if (backdropRef.current) {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.22, ease: 'power2.out', clearProps: 'opacity' },
        );
      }
      if (dialogRef.current) {
        if (motionLevel === 'reduced') {
          gsap.fromTo(
            dialogRef.current,
            { opacity: 0 },
            { opacity: 1, duration: 0.18, ease: 'power2.out', clearProps: 'opacity' },
          );
        } else {
          gsap.fromTo(
            dialogRef.current,
            { opacity: 0, y: 14, scale: 0.96 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.32,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
          );
        }
      }
    });
    return () => ctx.revert();
  }, [open, motionLevel]);

  if (!open) return null;

  const sizeCls = size === 'sm' ? '' : `sp-modal-${size}`;
  const glassCls = glass ? 'sp-modal-glass' : '';

  return createPortal(
    <div
      ref={backdropRef}
      className="sp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={dialogRef} className={`sp-modal ${sizeCls} ${glassCls}`.trim()}>
        <header className="sp-modal-header">
          <h2 className="sp-modal-title">{title}</h2>
          <Button variant="ghost" iconOnly onClick={onClose} aria-label={closeLabel} title={closeLabel}>
            <Icon name="close" size={18} />
          </Button>
        </header>
        <div className="sp-modal-body">{children}</div>
        {footer ? <footer className="sp-modal-footer">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
