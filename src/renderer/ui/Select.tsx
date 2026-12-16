import type { SelectHTMLAttributes } from 'react';
import { Icon } from './Icon';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  error?: string | null;
}

export function Select({
  label,
  options,
  error,
  id,
  className = '',
  ...rest
}: SelectProps): JSX.Element {
  return (
    <label className="sp-field" htmlFor={id}>
      {label ? <span className="sp-label">{label}</span> : null}
      <select
        id={id}
        className={`sp-select ${error ? 'has-error' : ''} ${className}`.trim()}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <span className="sp-error-text">
          <Icon name="warning" size={14} />
          {error}
        </span>
      ) : null}
    </label>
  );
}
