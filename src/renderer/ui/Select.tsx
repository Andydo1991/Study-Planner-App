import type { SelectHTMLAttributes } from 'react';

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
      {label ? <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>{label}</span> : null}
      <select id={id} className={`sp-select ${className}`.trim()} {...rest}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? <span className="sp-error-text">{error}</span> : null}
    </label>
  );
}
