import type { CSSProperties } from 'react';
import { SUBJECT_COLOR_PALETTE, isValidHexColor } from '../../shared/constants/subjectColors';
import type { SubjectLevel } from '../../shared/types/dto';
import { ColorPicker } from './ColorPicker';

export interface SubjectBadgeProps {
  name: string;
  shortName?: string | null;
  color: string;
  level?: SubjectLevel;
  compact?: boolean;
  showLevel?: boolean;
  showDot?: boolean;
}

export function SubjectBadge({
  name,
  shortName,
  color,
  level = 'NONE',
  compact = false,
  showLevel = false,
  showDot = true,
}: SubjectBadgeProps): JSX.Element {
  const safeColor = isValidHexColor(color) ? color : SUBJECT_COLOR_PALETTE[0];
  const baseLabel = compact && shortName && shortName.trim().length > 0 ? shortName.trim() : name;
  const fullLabel = showLevel && level !== 'NONE' ? `${baseLabel} \u00b7 ${level}` : baseLabel;

  return (
    <span
      className="subject-chip"
      title={name}
      dir="auto"
      style={{ '--subject-color': safeColor } as CSSProperties}
    >
      {showDot ? <span className="subject-dot" /> : null}
      <span className="subject-chip-label">{fullLabel}</span>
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
      <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
        {SUBJECT_COLOR_PALETTE.map((hex) => {
          const selected = hex.toLowerCase() === value.trim().toLowerCase();
          return (
            <button
              key={hex}
              type="button"
              className={`sp-swatch ${selected ? 'is-selected' : ''}`}
              aria-label={hex}
              aria-pressed={selected}
              onClick={() => onChange(hex)}
              style={{
                width: 24,
                height: 24,
                borderRadius: 'var(--radius-pill)',
                backgroundColor: hex,
                border: selected ? '3px solid var(--text)' : '1px solid var(--border-strong)',
                cursor: 'pointer',
                padding: 0,
              }}
            />
          );
        })}
        <div className="sp-row" style={{ gap: 'var(--space-2)', flexWrap: 'nowrap' }}>
          <ColorPicker
            size="md"
            value={normalizedValue}
            onChange={onChange}
            presets={SUBJECT_COLOR_PALETTE}
            aria-label={customHexLabel}
            title={customHexLabel}
          />
          <input
            type="text"
            className="sp-input num"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={customHexLabel}
            maxLength={7}
            style={{ width: 92, fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)' }}
          />
        </div>
      </div>
    </div>
  );
}
