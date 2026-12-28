import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { ColorPicker } from './ColorPicker';
import { DateTimeField, type PickerKind } from './DateTimePickers';
import { Icon } from './Icon';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string | undefined;
  helperText?: string | undefined;
  error?: string | null | undefined;
}

function NumberInputField({
  label,
  helperText,
  error,
  id,
  className = '',
  value,
  min,
  max,
  step,
  disabled,
  onChange,
  onBlur,
  onFocus,
  onKeyDown,
  'aria-label': ariaLabel,
  ...rest
}: InputProps): JSX.Element {
  const propStr = value !== undefined && value !== null ? String(value) : '';
  const [draft, setDraft] = useState(propStr);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(propStr);
  }, [propStr]);

  const stepStr = step !== undefined ? String(step) : '1';
  const allowDecimal = stepStr === 'any' || stepStr.includes('.');
  const numRe = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;
  const minNum = min !== undefined && min !== '' ? Number(min) : undefined;
  const maxNum = max !== undefined && max !== '' ? Number(max) : undefined;
  const stepNum = stepStr === 'any' ? 1 : Number(stepStr) || 1;

  const clampNum = (n: number): number => {
    let next = n;
    if (minNum !== undefined && Number.isFinite(minNum)) next = Math.max(minNum, next);
    if (maxNum !== undefined && Number.isFinite(maxNum)) next = Math.min(maxNum, next);
    return allowDecimal ? Math.round(next * 1000) / 1000 : Math.round(next);
  };

  const emit = (nextVal: string): void => {
    onChange?.({ target: { value: nextVal } } as ChangeEvent<HTMLInputElement>);
  };

  const commitDraft = (text: string): void => {
    if (text === '' || text === '.') {
      emit('');
      setDraft(propStr);
      return;
    }
    const parsed = Number(text);
    if (!Number.isFinite(parsed)) {
      setDraft(propStr);
      return;
    }
    const clamped = String(clampNum(parsed));
    setDraft(clamped);
    if (clamped !== propStr) emit(clamped);
  };

  return (
    <label className="sp-field" htmlFor={id}>
      {label ? <span className="sp-label">{label}</span> : null}
      <input
        {...rest}
        id={id}
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        value={draft}
        disabled={disabled}
        aria-label={ariaLabel ?? label}
        className={`sp-input num ${error ? 'has-error' : ''} ${className}`.trim()}
        onFocus={(e) => {
          focusedRef.current = true;
          onFocus?.(e);
        }}
        onBlur={(e) => {
          focusedRef.current = false;
          commitDraft(draft);
          onBlur?.(e);
        }}
        onChange={(e) => {
          const raw = allowDecimal ? e.target.value.replace(',', '.') : e.target.value;
          if (!numRe.test(raw)) return;
          setDraft(raw);
          if (raw === '' || raw.endsWith('.')) return;
          const n = Number(raw);
          if (!Number.isFinite(n)) return;
          const inMin = minNum === undefined || !Number.isFinite(minNum) || n >= minNum;
          const inMax = maxNum === undefined || !Number.isFinite(maxNum) || n <= maxNum;
          if (inMin && inMax) emit(raw);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const base = Number(draft || propStr || minNum || 0);
            const delta = e.key === 'ArrowUp' ? stepNum : -stepNum;
            const next = String(clampNum((Number.isFinite(base) ? base : 0) + delta));
            setDraft(next);
            emit(next);
          } else if (e.key === 'Enter') {
            commitDraft(draft);
          }
          onKeyDown?.(e);
        }}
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
  step,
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

  if (type === 'color') {
    return (
      <ColorPicker
        label={label}
        helperText={helperText}
        error={error}
        id={id}
        className={className}
        value={value !== undefined ? String(value) : ''}
        disabled={disabled}
        showHex
        aria-label={ariaLabel}
        onChange={(hex) =>
          onChange?.({ target: { value: hex } } as ChangeEvent<HTMLInputElement>)
        }
      />
    );
  }

  if (type === 'number') {
    return (
      <NumberInputField
        {...rest}
        {...(label !== undefined ? { label } : {})}
        {...(helperText !== undefined ? { helperText } : {})}
        {...(error !== undefined ? { error } : {})}
        {...(id !== undefined ? { id } : {})}
        className={className}
        value={value}
        min={min}
        max={max}
        step={step}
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
        step={step}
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
