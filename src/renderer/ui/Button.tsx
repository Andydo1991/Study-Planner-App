import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';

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
  const variantCls = variant === 'secondary' ? '' : `sp-btn-${variant}`;
  const sizeCls = size === 'md' ? '' : `sp-btn-${size}`;
  const iconCls = iconOnly ? 'sp-btn-icon' : '';
  const arrowCls = arrow ? 'sp-btn-has-arrow' : '';
  return (
    <button
      type={type}
      disabled={Boolean(disabled || loading)}
      className={`sp-btn ${variantCls} ${sizeCls} ${iconCls} ${arrowCls} ${className}`.trim()}
      {...rest}
    >
      {children}
      {arrow ? (
        <span className="sp-btn-arrow" aria-hidden="true">
          <Icon name="arrow-right" size={14} />
        </span>
      ) : null}
    </button>
  );
}
