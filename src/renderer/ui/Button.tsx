import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps): JSX.Element {
  const variantCls = variant === 'secondary' ? '' : `sp-btn-${variant}`;
  const sizeCls = size === 'sm' ? 'sp-btn-sm' : '';
  return (
    <button
      type={type}
      disabled={Boolean(disabled || loading)}
      className={`sp-btn ${variantCls} ${sizeCls} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
