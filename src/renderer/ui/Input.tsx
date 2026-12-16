import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Icon } from './Icon';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string | null;
}

export function Input({
  label,
  helperText,
  error,
  id,
  className = '',
  ...rest
}: InputProps): JSX.Element {
  return (
    <label className="sp-field" htmlFor={id}>
      {label ? <span className="sp-label">{label}</span> : null}
      <input
        id={id}
        className={`sp-input ${error ? 'has-error' : ''} ${className}`.trim()}
        {...rest}
      />
      {error ? (
        <span className="sp-error-text">
          <Icon name="warning" size={14} />
          {error}
        </span>
      ) : helperText ? (
        <span className="sp-caption">{helperText}</span>
      ) : null}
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
      {label ? <span className="sp-label">{label}</span> : null}
      <textarea
        id={id}
        rows={rows}
        className={`sp-textarea ${error ? 'has-error' : ''} ${className}`.trim()}
        {...rest}
      />
      {error ? (
        <span className="sp-error-text">
          <Icon name="warning" size={14} />
          {error}
        </span>
      ) : null}
    </label>
  );
}
