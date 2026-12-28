import { motion, type HTMLMotionProps } from 'motion/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';
import { SPRING_SNAPPY, useMotion } from './motion';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-outline' | 'danger-soft' | 'ink';
  size?: 'sm' | 'md' | 'lg';
  iconOnly?: boolean;
  arrow?: boolean;
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  iconOnly = false,
  arrow = false,
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps): JSX.Element {
  const motionLevel = useMotion();
  const isDisabled = Boolean(disabled || loading);
  const enableSpring = motionLevel === 'full' && !isDisabled;

  const variantCls = variant === 'secondary' ? '' : `sp-btn-${variant}`;
  const sizeCls = size === 'md' ? '' : `sp-btn-${size}`;
  const iconCls = iconOnly ? 'sp-btn-icon' : '';
  const arrowCls = arrow ? 'sp-btn-has-arrow' : '';

  const motionProps = enableSpring
    ? { whileTap: { scale: 0.965 }, transition: SPRING_SNAPPY }
    : {};

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      className={`sp-btn ${variantCls} ${sizeCls} ${iconCls} ${arrowCls} ${className}`.trim()}
      {...motionProps}
      {...(rest as unknown as HTMLMotionProps<'button'>)}
    >
      {children}
      {arrow ? (
        <span className="sp-btn-arrow" aria-hidden="true">
          <Icon name="arrow-right" size={14} />
        </span>
      ) : null}
    </motion.button>
  );
}
