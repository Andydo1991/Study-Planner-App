import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
}

export function Input({ label, error, id, className = '', ...rest }: InputProps): JSX.Element {
  return (
    <label className="sp-field" htmlFor={id}>
      {label ? <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>{label}</span> : null}
      <input id={id} className={`sp-input ${className}`.trim()} {...rest} />
      {error ? <span className="sp-error-text">{error}</span> : null}
    </label>
  );
}

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
}

export function TextArea({
  label,
  error,
  id,
  className = '',
  rows = 3,
  ...rest
}: TextAreaProps): JSX.Element {
  return (
    <label className="sp-field" htmlFor={id}>
      {label ? <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>{label}</span> : null}
      <textarea id={id} rows={rows} className={`sp-textarea ${className}`.trim()} {...rest} />
      {error ? <span className="sp-error-text">{error}</span> : null}
    </label>
  );
}
