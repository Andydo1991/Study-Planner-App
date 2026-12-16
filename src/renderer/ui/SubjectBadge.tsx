import {
  SUBJECT_COLOR_PALETTE,
  getContrastTextColor,
  isValidHexColor,
} from '../../shared/constants/subjectColors';
import type { SubjectLevel } from '../../shared/types/dto';

export interface SubjectBadgeProps {
  name: string;
  shortName?: string | null;
  color: string;
  level?: SubjectLevel;
  compact?: boolean;
  showLevel?: boolean;
}

export function SubjectBadge({
  name,
  shortName,
  color,
  level = 'NONE',
  compact = false,
  showLevel = false,
}: SubjectBadgeProps): JSX.Element {
  const safeBg = isValidHexColor(color) ? color : SUBJECT_COLOR_PALETTE[0];
  const fg = getContrastTextColor(safeBg);
  const baseLabel = compact && shortName && shortName.trim().length > 0 ? shortName.trim() : name;
  const fullLabel = showLevel && level !== 'NONE' ? `${baseLabel} \u00b7 ${level}` : baseLabel;

  return (
    <span
      title={name}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px var(--space-2)',
        borderRadius: 'var(--radius-full)',
        backgroundColor: safeBg,
        color: fg,
        fontSize: 'var(--text-xs)',
        fontWeight: 600,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
      }}
    >
      {fullLabel}
    </span>
  );
}

export interface ColorSwatchPickerProps {
  label: string;
  customHexLabel: string;
  value: string;
  onChange: (hex: string) => void;
}

export function ColorSwatchPicker({
  label,
  customHexLabel,
  value,
  onChange,
}: ColorSwatchPickerProps): JSX.Element {
  const normalizedValue = isValidHexColor(value) ? value : SUBJECT_COLOR_PALETTE[0];

  return (
    <div className="sp-field">
      <span className="sp-label">{label}</span>
      <div className="sp-row" style={{ flexWrap: 'wrap', gap: 'var(--space-1)' }}>
        {SUBJECT_COLOR_PALETTE.map((hex) => {
          const selected = hex.toLowerCase() === value.trim().toLowerCase();
          return (
            <button
              key={hex}
              type="button"
              aria-label={hex}
              aria-pressed={selected}
              onClick={() => onChange(hex)}
              style={{
                width: 24,
                height: 24,
                borderRadius: 'var(--radius-full)',
                backgroundColor: hex,
                border: selected ? '3px solid var(--text-primary)' : '1px solid var(--border-subtle)',
                cursor: 'pointer',
                padding: 0,
              }}
            />
          );
        })}
        <label className="sp-row" style={{ gap: 'var(--space-1)', marginLeft: 'var(--space-1)' }}>
          <input
            type="color"
            value={normalizedValue}
            onChange={(e) => onChange(e.target.value)}
            aria-label={customHexLabel}
            style={{ width: 28, height: 24, padding: 0, border: 'none', background: 'transparent' }}
          />
          <input
            type="text"
            className="sp-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={customHexLabel}
            maxLength={7}
            style={{ width: 88, fontFamily: 'monospace', fontSize: 'var(--text-xs)' }}
          />
        </label>
      </div>
    </div>
  );
}
