import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import { Icon } from './Icon';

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

  if (!open) return null;

  const sizeCls = size === 'sm' ? '' : `sp-modal-${size}`;
  const glassCls = glass ? 'sp-modal-glass' : '';

  return createPortal(
    <div
      className="sp-modal-backdrop anim-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`sp-modal ${sizeCls} ${glassCls} anim-modal-dialog`.trim()}>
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
