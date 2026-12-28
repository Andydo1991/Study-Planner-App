import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { SPRING_SNAPPY, useMotion } from './motion';

export interface CardProps {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}

export function Card({
  title,
  actions,
  children,
  className = '',
  interactive = false,
}: CardProps): JSX.Element {
  const motionLevel = useMotion();

  const inner = (
    <>
      {(title || actions) && (
        <header className="sp-card-header">
          {title ? (
            <h3 className="sp-card-title" title={title} dir="auto">
              {title}
            </h3>
          ) : (
            <span />
          )}
          {actions ? <div className="sp-card-actions">{actions}</div> : null}
        </header>
      )}
      {children}
    </>
  );

  if (interactive && motionLevel === 'full') {
    return (
      <motion.section
        className={`sp-card is-interactive ${className}`.trim()}
        whileTap={{ scale: 0.992 }}
        transition={SPRING_SNAPPY}
      >
        {inner}
      </motion.section>
    );
  }

  return <section className={`sp-card ${className}`.trim()}>{inner}</section>;
}
