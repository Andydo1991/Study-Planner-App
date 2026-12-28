import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_COLOR_PRESETS, normalizeHex } from '../../shared/utils/colorMath';
import { ColorPickerPanel } from './ColorPickerPanel';
import { Icon } from './Icon';
import { Popover } from './Popover';

export interface ColorPickerProps {
  value: string;
  placeholderColor?: string | undefined;
  onChange: (hex: string) => void;
  onClear?: (() => void) | undefined;
  allowClear?: boolean | undefined;
  presets?: readonly string[] | undefined;
  size?: 'sm' | 'md' | undefined;
  indicator?: 'swatch' | 'underline' | 'highlight' | undefined;
  triggerLabel?: string | undefined;
  showHex?: boolean | undefined;
  label?: string | undefined;
  helperText?: string | undefined;
  error?: string | null | undefined;
  disabled?: boolean | undefined;
  id?: string | undefined;
  className?: string | undefined;
  title?: string | undefined;
  'aria-label'?: string | undefined;
  popoverAlign?: 'start' | 'end' | undefined;
}

export function ColorPicker({
  value,
  placeholderColor = '#4f46e5',
  onChange,
  onClear,
  allowClear = false,
  presets = DEFAULT_COLOR_PRESETS,
  size = 'md',
  indicator = 'swatch',
  triggerLabel,
  showHex = false,
  label,
  helperText,
  error,
  disabled = false,
  id,
  className = '',
  title,
  'aria-label': ariaLabel,
  popoverAlign = 'start',
}: ColorPickerProps): JSX.Element {
  const { t } = useTranslation(['common']);
  const autoId = useId();
  const triggerId = id ?? autoId;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);

  const normalized = normalizeHex(value);
  const hasValue = normalized !== null;
  const displayHex = normalized ?? normalizeHex(placeholderColor) ?? '#4f46e5';

  const handleClear = (): void => {
    onClear?.();
    setOpen(false);
  };

  const renderIndicator = (): JSX.Element => {
    if (indicator === 'underline') {
      return (
        <span className="sp-cp-glyph-underline">
          <span>{triggerLabel ?? 'A'}</span>
          <span className="sp-cp-bar" style={{ backgroundColor: displayHex }} />
        </span>
      );
    }
    if (indicator === 'highlight') {
      return (
        <span
          className={`sp-cp-glyph-highlight ${!hasValue ? 'is-empty' : ''}`.trim()}
          style={hasValue ? { backgroundColor: displayHex } : undefined}
        >
          {triggerLabel ?? 'H'}
        </span>
      );
    }
    return (
      <>
        {triggerLabel ? <span className="sp-cp-trigger-label">{triggerLabel}</span> : null}
        <span
          className={`sp-cp-chip ${!hasValue ? 'is-empty' : ''}`.trim()}
          style={hasValue ? { backgroundColor: displayHex } : undefined}
        />
      </>
    );
  };

  const triggerEl = (
    <button
      ref={triggerRef}
      id={triggerId}
      type="button"
      disabled={disabled}
      title={title ?? ariaLabel ?? label ?? t('common:colorPicker.pickColor')}
      aria-label={ariaLabel ?? label ?? t('common:colorPicker.pickColor')}
      aria-haspopup="dialog"
      aria-expanded={open}
      className={`sp-cp-trigger sp-cp-trigger-${size} ${showHex ? 'has-hex' : ''} ${open ? 'is-open' : ''} ${error ? 'has-error' : ''} ${className}`.trim()}
      onClick={() => !disabled && setOpen((o) => !o)}
    >
      {renderIndicator()}
      {showHex ? (
        <span className="sp-cp-hex-text num">
          {hasValue ? displayHex.toUpperCase() : t('common:colorPicker.noColor')}
        </span>
      ) : null}
    </button>
  );

  const popoverEl = (
    <Popover
      open={open}
      anchorRef={triggerRef}
      onClose={() => setOpen(false)}
      align={popoverAlign}
      className="sp-cp-popover"
    >
      <ColorPickerPanel
        value={displayHex}
        hasValue={hasValue}
        presets={presets}
        allowClear={allowClear}
        onChange={onChange}
        onClear={onClear ? handleClear : undefined}
      />
    </Popover>
  );

  if (!label && !error && !helperText) {
    return (
      <span className="sp-cp-inline">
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
      ) : helperText ? (
        <span className="sp-caption">{helperText}</span>
      ) : null}
    </div>
  );
}
