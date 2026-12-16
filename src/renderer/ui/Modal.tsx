import { useEffect, type ReactNode } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  footer?: ReactNode;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  closeLabel = 'Close',
  size = 'sm',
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

  return (
    <div
      className="sp-modal-backdrop anim-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`sp-modal ${sizeCls} sp-stack anim-modal-dialog`.trim()}>
        <header className="sp-card-header" style={{ marginBottom: 0 }}>
          <h2 style={{ margin: 0, fontSize: 'var(--text-xl)', fontWeight: 600 }}>{title}</h2>
          <Button variant="ghost" iconOnly onClick={onClose} aria-label={closeLabel} title={closeLabel}>
            <Icon name="close" size={18} />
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
