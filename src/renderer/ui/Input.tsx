import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { DateTimeField, type PickerKind } from './DateTimePickers';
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
  type,
  value,
  min,
  max,
  disabled,
  onChange,
  'aria-label': ariaLabel,
  ...rest
}: InputProps): JSX.Element {
  const pickerKind: PickerKind | null =
    type === 'date'
      ? 'date'
      : type === 'time'
        ? 'time'
        : type === 'datetime-local'
          ? 'datetime-local'
          : null;
  if (pickerKind) {
    return (
      <DateTimeField
        kind={pickerKind}
        label={label}
        helperText={helperText}
        error={error}
        id={id}
        className={className}
        value={value !== undefined ? String(value) : ''}
        min={min !== undefined ? String(min) : undefined}
        max={max !== undefined ? String(max) : undefined}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={onChange}
      />
    );
  }

  return (
    <label className="sp-field" htmlFor={id}>
      {label ? <span className="sp-label">{label}</span> : null}
      <input
        id={id}
        type={type}
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={onChange}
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
