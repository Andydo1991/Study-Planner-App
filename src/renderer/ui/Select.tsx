import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { Icon } from './Icon';
import { Popover } from './Popover';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  label?: string;
  options: SelectOption[];
  value?: string | number | readonly string[];
  defaultValue?: string | number | readonly string[];
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  error?: string | null;
  disabled?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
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
  'aria-label': ariaLabel,
}: SelectProps): JSX.Element {
  const autoId = useId();
  const triggerId = id ?? autoId;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);

  const currentVal = String(value ?? defaultValue ?? options[0]?.value ?? '');
  const selectedIdx = Math.max(
    0,
    options.findIndex((o) => o.value === currentVal),
  );
  const [highlightedIdx, setHighlightedIdx] = useState(selectedIdx);

  useEffect(() => {
    if (open) setHighlightedIdx(selectedIdx);
  }, [open, selectedIdx]);

  const selectedOption = options[selectedIdx] ?? options[0];

  const commit = (nextVal: string): void => {
    if (nextVal !== currentVal) {
      onChange?.({ target: { value: nextVal } } as ChangeEvent<HTMLSelectElement>);
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="sp-field">
      {label ? (
        <label className="sp-label" htmlFor={triggerId}>
          {label}
        </label>
      ) : null}
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel ?? label}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`sp-select sp-select-trigger ${open ? 'is-open' : ''} ${error ? 'has-error' : ''} ${className}`.trim()}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!open) setOpen(true);
            else setHighlightedIdx((i) => (i + 1) % Math.max(1, options.length));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) setOpen(true);
            else setHighlightedIdx((i) => (i - 1 + options.length) % Math.max(1, options.length));
          } else if ((e.key === 'Enter' || e.key === ' ') && open) {
            e.preventDefault();
            const opt = options[highlightedIdx];
            if (opt) commit(opt.value);
          }
        }}
      >
        <span className="sp-select-value" dir="auto">
          {selectedOption?.label ?? ''}
        </span>
        <Icon name="chevron-down" size={16} className="sp-select-chevron" />
      </button>

      <Popover
        open={open}
        anchorRef={triggerRef}
        onClose={() => setOpen(false)}
        matchAnchorWidth
        minWidth={160}
      >
        <div className="sp-select-menu" role="listbox" aria-activedescendant={undefined}>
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
                <span className="sp-select-option-label" dir="auto">
                  {opt.label}
                </span>
                {isSelected ? <Icon name="check" size={14} /> : null}
              </button>
            );
          })}
        </div>
      </Popover>

      {error ? (
        <span className="sp-error-text">
          <Icon name="warning" size={14} />
          {error}
        </span>
      ) : null}
    </div>
  );
}
