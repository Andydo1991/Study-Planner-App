import type { ReactNode } from 'react';

export interface CardProps {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Card({ title, actions, children, className = '' }: CardProps): JSX.Element {
  return (
    <section className={`sp-card ${className}`.trim()}>
      {(title || actions) && (
        <header className="sp-card-header">
          {title ? (
            <h3 style={{ margin: 0, fontSize: 'var(--text-lg)', fontWeight: 600 }}>{title}</h3>
          ) : (
            <span />
          )}
          {actions ? <div className="sp-row">{actions}</div> : null}
        </header>
      )}
      {children}
    </section>
  );
}
