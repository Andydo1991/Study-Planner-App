import { useEffect, useId, useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import { Icon } from './Icon';
import { Popover } from './Popover';

export interface SelectOption {
  value: string;
  label: string;
  fontFamily?: string | undefined;
}

export interface SelectProps {
  label?: string | undefined;
  options: SelectOption[];
  value?: string | number | readonly string[] | undefined;
  defaultValue?: string | number | readonly string[] | undefined;
  onChange?: ((e: ChangeEvent<HTMLSelectElement>) => void) | undefined;
  error?: string | null | undefined;
  disabled?: boolean | undefined;
  id?: string | undefined;
  className?: string | undefined;
  size?: 'md' | 'sm' | undefined;
  popoverMinWidth?: number | undefined;
  popoverAlign?: 'start' | 'end' | undefined;
  title?: string | undefined;
  triggerStyle?: CSSProperties | undefined;
  fallbackLabel?: string | undefined;
  'aria-label'?: string | undefined;
}

export function Select({
  label,
  options,
  value,
  defaultValue,
  onChange,
  error,
  disabled = false,
  id,
  className = '',
  size = 'md',
  popoverMinWidth,
  popoverAlign = 'start',
  title,
  triggerStyle,
  fallbackLabel,
  'aria-label': ariaLabel,
}: SelectProps): JSX.Element {
  const autoId = useId();
  const triggerId = id ?? autoId;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);

  const currentVal = String(value ?? defaultValue ?? options[0]?.value ?? '');
  const foundIdx = options.findIndex((o) => o.value === currentVal);
  const selectedIdx = foundIdx >= 0 ? foundIdx : 0;
  const [highlightedIdx, setHighlightedIdx] = useState(selectedIdx);

  useEffect(() => {
    if (open) setHighlightedIdx(selectedIdx);
  }, [open, selectedIdx]);

  useEffect(() => {
    if (!open || !menuRef.current) return;
    const item = menuRef.current.children[highlightedIdx] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [open, highlightedIdx]);

  const selectedOption = foundIdx >= 0 ? options[foundIdx] : undefined;
  const displayLabel = selectedOption ? selectedOption.label : (fallbackLabel ?? currentVal);

  const commit = (nextVal: string): void => {
    if (nextVal !== currentVal) {
      onChange?.({ target: { value: nextVal } } as ChangeEvent<HTMLSelectElement>);
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  const triggerEl = (
    <button
      ref={triggerRef}
      id={triggerId}
      type="button"
      disabled={disabled}
      title={title}
      style={triggerStyle}
      aria-label={ariaLabel ?? label}
      aria-haspopup="listbox"
      aria-expanded={open}
      className={`sp-select sp-select-trigger ${size === 'sm' ? 'sp-select-sm' : ''} ${open ? 'is-open' : ''} ${error ? 'has-error' : ''} ${className}`.trim()}
      onClick={() => !disabled && setOpen((o) => !o)}
      onKeyDown={(e) => {
        if (disabled || options.length === 0) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (!open) setOpen(true);
          else setHighlightedIdx((i) => (i + 1) % options.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (!open) setOpen(true);
          else setHighlightedIdx((i) => (i - 1 + options.length) % options.length);
        } else if (e.key === 'Home' && open) {
          e.preventDefault();
          setHighlightedIdx(0);
        } else if (e.key === 'End' && open) {
          e.preventDefault();
          setHighlightedIdx(options.length - 1);
        } else if ((e.key === 'Enter' || e.key === ' ') && open) {
          e.preventDefault();
          const opt = options[highlightedIdx];
          if (opt) commit(opt.value);
        }
      }}
    >
      <span
        className="sp-select-value"
        dir="auto"
        style={selectedOption?.fontFamily ? { fontFamily: selectedOption.fontFamily } : undefined}
      >
        {displayLabel}
      </span>
      <Icon name="chevron-down" size={size === 'sm' ? 13 : 16} className="sp-select-chevron" />
    </button>
  );

  const popoverEl = (
    <Popover
      open={open}
      anchorRef={triggerRef}
      onClose={() => setOpen(false)}
      matchAnchorWidth={size !== 'sm'}
      minWidth={popoverMinWidth ?? (size === 'sm' ? 96 : 160)}
      align={popoverAlign}
    >
      <div ref={menuRef} className="sp-select-menu" role="listbox">
        {options.map((opt, idx) => {
          const isSelected = opt.value === currentVal;
          const isHighlighted = idx === highlightedIdx;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={`sp-select-option ${isSelected ? 'is-selected' : ''} ${isHighlighted ? 'is-highlighted' : ''}`.trim()}
              onMouseEnter={() => setHighlightedIdx(idx)}
              onClick={() => commit(opt.value)}
            >
              <span
                className="sp-select-option-label"
                dir="auto"
                style={opt.fontFamily ? { fontFamily: opt.fontFamily } : undefined}
              >
                {opt.label}
              </span>
              {isSelected ? <Icon name="check" size={14} /> : null}
            </button>
          );
        })}
      </div>
    </Popover>
  );

  if (size === 'sm' && !label && !error) {
    return (
      <span className="sp-select-inline">
        {triggerEl}
        {popoverEl}
      </span>
    );
  }

  return (
    <div className="sp-field">
      {label ? (
        <label className="sp-label" htmlFor={triggerId}>
          {label}
        </label>
      ) : null}
      {triggerEl}
      {popoverEl}
      {error ? (
        <span className="sp-error-text">
          <Icon name="warning" size={14} />
          {error}
        </span>
      ) : null}
    </div>
  );
}
