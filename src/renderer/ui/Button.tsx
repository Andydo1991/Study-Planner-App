import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-outline';
  size?: 'sm' | 'md' | 'lg';
  iconOnly?: boolean;
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  iconOnly = false,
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
  return (
    <button
      type={type}
      disabled={Boolean(disabled || loading)}
      className={`sp-btn ${variantCls} ${sizeCls} ${iconCls} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
