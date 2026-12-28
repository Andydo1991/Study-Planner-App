import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  clampChannel,
  hexToHsv,
  hexToRgb,
  hsvToHex,
  hsvToRgb,
  isLightColor,
  normalizeHex,
  rgbToHex,
  type HsvColor,
} from '../../shared/utils/colorMath';
import { Icon } from './Icon';

interface EyeDropperInstance {
  open: () => Promise<{ sRGBHex: string }>;
}

interface EyeDropperWindow extends Window {
  EyeDropper?: new () => EyeDropperInstance;
}

function getEyeDropperCtor(): (new () => EyeDropperInstance) | null {
  if (typeof window === 'undefined') return null;
  const ctor = (window as EyeDropperWindow).EyeDropper;
  return typeof ctor === 'function' ? ctor : null;
}

export interface ColorPickerPanelProps {
  value: string;
  hasValue: boolean;
  presets: readonly string[];
  allowClear?: boolean | undefined;
  onChange: (hex: string) => void;
  onClear?: (() => void) | undefined;
}

export function ColorPickerPanel({
  value,
  hasValue,
  presets,
  allowClear = false,
  onChange,
  onClear,
}: ColorPickerPanelProps): JSX.Element {
  const { t } = useTranslation(['common']);
  const safeHex = normalizeHex(value) ?? '#4f46e5';

  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(safeHex));
  const [mode, setMode] = useState<'hex' | 'rgb'>('hex');
  const [hexDraft, setHexDraft] = useState<string>(safeHex.toUpperCase());
  const [rgbDraft, setRgbDraft] = useState<{ r: string; g: string; b: string }>(() => {
    const rgb = hexToRgb(safeHex);
    return { r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) };
  });

  const svRef = useRef<HTMLDivElement | null>(null);
  const hueRef = useRef<HTMLDivElement | null>(null);
  const svDragRef = useRef(false);
  const hueDragRef = useRef(false);
  const lastEmittedRef = useRef<string>(safeHex);
  const eyedropperCtor = getEyeDropperCtor();

  useEffect(() => {
    if (safeHex === lastEmittedRef.current) return;
    lastEmittedRef.current = safeHex;
    const nextHsv = hexToHsv(safeHex);
    setHsv((prev) => ({
      h: nextHsv.s === 0 || nextHsv.v === 0 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
    setHexDraft(safeHex.toUpperCase());
    const rgb = hexToRgb(safeHex);
    setRgbDraft({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) });
  }, [safeHex]);

  const commitHsv = (next: HsvColor): void => {
    const clamped: HsvColor = {
      h: ((next.h % 360) + 360) % 360,
      s: clampChannel(next.s, 0, 100),
      v: clampChannel(next.v, 0, 100),
    };
    const hex = hsvToHex(clamped);
    const rgb = hsvToRgb(clamped);
    lastEmittedRef.current = hex;
    setHsv(clamped);
    setHexDraft(hex.toUpperCase());
    setRgbDraft({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) });
    onChange(hex);
  };

  const commitHex = (hex: string): void => {
    const norm = normalizeHex(hex);
    if (!norm) return;
    const nextHsv = hexToHsv(norm);
    const rgb = hexToRgb(norm);
    lastEmittedRef.current = norm;
    setHsv((prev) => ({
      h: nextHsv.s === 0 || nextHsv.v === 0 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
    setHexDraft(norm.toUpperCase());
    setRgbDraft({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) });
    onChange(norm);
  };

  const updateSvFromPointer = (clientX: number, clientY: number): void => {
    const rect = svRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const s = clampChannel(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const v = clampChannel((1 - (clientY - rect.top) / rect.height) * 100, 0, 100);
    commitHsv({ h: hsv.h, s, v });
  };

  const updateHueFromPointer = (clientX: number): void => {
    const rect = hueRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const h = clampChannel(((clientX - rect.left) / rect.width) * 359, 0, 359);
    commitHsv({ h, s: hsv.s, v: hsv.v });
  };

  const handleSvPointerDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    e.preventDefault();
    svDragRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSvFromPointer(e.clientX, e.clientY);
  };

  const handleHuePointerDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    e.preventDefault();
    hueDragRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateHueFromPointer(e.clientX);
  };

  const handleSvKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>): void => {
    const step = e.shiftKey ? 1 : 5;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitHsv({ ...hsv, s: hsv.s - step });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitHsv({ ...hsv, s: hsv.s + step });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      commitHsv({ ...hsv, v: hsv.v + step });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      commitHsv({ ...hsv, v: hsv.v - step });
    }
  };

  const handleHueKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>): void => {
    const step = e.shiftKey ? 1 : 6;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitHsv({ ...hsv, h: hsv.h - step });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitHsv({ ...hsv, h: hsv.h + step });
    }
  };

  const handleRgbChange = (channel: 'r' | 'g' | 'b', raw: string): void => {
    if (!/^\d{0,3}$/.test(raw)) return;
    const nextDraft = { ...rgbDraft, [channel]: raw };
    setRgbDraft(nextDraft);
    if (nextDraft.r === '' || nextDraft.g === '' || nextDraft.b === '') return;
    const r = clampChannel(Number.parseInt(nextDraft.r, 10), 0, 255);
    const g = clampChannel(Number.parseInt(nextDraft.g, 10), 0, 255);
    const b = clampChannel(Number.parseInt(nextDraft.b, 10), 0, 255);
    commitHex(rgbToHex({ r, g, b }));
  };

  const handleEyedropper = async (): Promise<void> => {
    if (!eyedropperCtor) return;
    try {
      const result = await new eyedropperCtor().open();
      if (result.sRGBHex) commitHex(result.sRGBHex);
    } catch {
      // User canceled eyedropper (Escape) or platform aborted.
    }
  };

  const currentHex = hsvToHex(hsv);
  const hueHex = `hsl(${Math.round(hsv.h)}, 100%, 50%)`;

  return (
    <div
      className="sp-cp-panel"
      onMouseDown={(e) => {
        const tag = (e.target as HTMLElement).tagName;
        if (tag !== 'INPUT') e.preventDefault();
      }}
    >
      <div
        ref={svRef}
        className="sp-cp-sv"
        role="slider"
        tabIndex={0}
        aria-label={t('common:colorPicker.saturationBrightness')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s)}
        style={{ backgroundColor: hueHex }}
        onPointerDown={handleSvPointerDown}
        onPointerMove={(e) => {
          if (svDragRef.current) updateSvFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          svDragRef.current = false;
        }}
        onPointerCancel={() => {
          svDragRef.current = false;
        }}
        onKeyDown={handleSvKeyDown}
      >
        <span
          className="sp-cp-sv-thumb"
          style={{
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            backgroundColor: currentHex,
          }}
        />
      </div>

      <div className="sp-cp-controls">
        <span
          className={`sp-cp-preview ${!hasValue ? 'is-empty' : ''}`.trim()}
          style={hasValue ? { backgroundColor: currentHex } : undefined}
          aria-hidden="true"
        />
        <div
          ref={hueRef}
          className="sp-cp-hue"
          role="slider"
          tabIndex={0}
          aria-label={t('common:colorPicker.hue')}
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(hsv.h)}
          onPointerDown={handleHuePointerDown}
          onPointerMove={(e) => {
            if (hueDragRef.current) updateHueFromPointer(e.clientX);
          }}
          onPointerUp={() => {
            hueDragRef.current = false;
          }}
          onPointerCancel={() => {
            hueDragRef.current = false;
          }}
          onKeyDown={handleHueKeyDown}
        >
          <span
            className="sp-cp-hue-thumb"
            style={{
              left: `${(hsv.h / 359) * 100}%`,
              backgroundColor: hueHex,
            }}
          />
        </div>
        {eyedropperCtor ? (
          <button
            type="button"
            className="sp-cp-icon-btn"
            title={t('common:colorPicker.eyedropper')}
            aria-label={t('common:colorPicker.eyedropper')}
            onClick={() => void handleEyedropper()}
          >
            <Icon name="pipette" size={14} />
          </button>
        ) : null}
      </div>

      <div className="sp-cp-fields-row">
        <div className="sp-cp-mode-toggle" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'hex'}
            className={`sp-cp-mode-btn ${mode === 'hex' ? 'is-active' : ''}`.trim()}
            onClick={() => setMode('hex')}
          >
            HEX
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'rgb'}
            className={`sp-cp-mode-btn ${mode === 'rgb' ? 'is-active' : ''}`.trim()}
            onClick={() => setMode('rgb')}
          >
            RGB
          </button>
        </div>

        {mode === 'hex' ? (
          <input
            type="text"
            className="sp-cp-hex-input num"
            value={hexDraft}
            maxLength={7}
            spellCheck={false}
            aria-label="HEX"
            onChange={(e) => {
              const raw = e.target.value;
              setHexDraft(raw);
              if (normalizeHex(raw)) commitHex(raw);
            }}
            onBlur={() => {
              const norm = normalizeHex(hexDraft);
              if (norm) commitHex(norm);
              else setHexDraft(currentHex.toUpperCase());
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const norm = normalizeHex(hexDraft);
                if (norm) commitHex(norm);
              }
            }}
          />
        ) : (
          <div className="sp-cp-rgb-grid">
            {(['r', 'g', 'b'] as const).map((ch) => (
              <label key={ch} className="sp-cp-rgb-cell">
                <input
                  type="text"
                  inputMode="numeric"
                  className="sp-cp-rgb-input num"
                  value={rgbDraft[ch]}
                  maxLength={3}
                  aria-label={ch.toUpperCase()}
                  onChange={(e) => handleRgbChange(ch, e.target.value)}
                  onBlur={() => {
                    const rgb = hexToRgb(currentHex);
                    setRgbDraft({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) });
                  }}
                />
                <span className="sp-cp-rgb-label">{ch.toUpperCase()}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {presets.length > 0 ? (
        <div className="sp-cp-presets" role="group" aria-label={t('common:colorPicker.presets')}>
          {presets.map((preset) => {
            const norm = normalizeHex(preset) ?? preset.toLowerCase();
            const isSelected = hasValue && norm === safeHex;
            return (
              <button
                key={norm}
                type="button"
                className={`sp-cp-swatch ${isSelected ? 'is-selected' : ''}`.trim()}
                title={norm.toUpperCase()}
                aria-label={norm.toUpperCase()}
                aria-pressed={isSelected}
                style={{
                  backgroundColor: norm,
                  color: isLightColor(norm) ? '#1e1b16' : '#ffffff',
                }}
                onClick={() => commitHex(norm)}
              >
                {isSelected ? <Icon name="check" size={11} /> : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {allowClear && onClear ? (
        <div className="sp-cp-footer">
          <button type="button" className="sp-cp-clear-btn" onClick={onClear}>
            <Icon name="close" size={12} />
            <span>{t('common:colorPicker.noColor')}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
