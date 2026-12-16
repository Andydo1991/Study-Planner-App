import { useEffect, type ReactNode } from 'react';
import { Button } from './Button';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  closeLabel = '×',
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

  return (
    <div
      className="sp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sp-modal sp-stack">
        <header className="sp-card-header" style={{ marginBottom: 0 }}>
          <h2 style={{ margin: 0, fontSize: 'var(--text-xl)' }}>{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label={closeLabel}>
            {closeLabel}
          </Button>
        </header>
        <div>{children}</div>
        {footer ? (
          <footer className="sp-row" style={{ justifyContent: 'flex-end' }}>
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
