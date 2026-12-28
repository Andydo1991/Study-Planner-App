export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HsvColor {
  /** Hue in [0, 360). */
  h: number;
  /** Saturation in [0, 100]. */
  s: number;
  /** Value / brightness in [0, 100]. */
  v: number;
}

export const DEFAULT_COLOR_PRESETS: readonly string[] = [
  '#1e1b16',
  '#4a463d',
  '#6f6a5e',
  '#a39d8f',
  '#4f46e5',
  '#7c3aed',
  '#b05ce0',
  '#e0566b',
  '#f26b4a',
  '#d97706',
  '#c98a2b',
  '#1f8a65',
  '#0d9488',
  '#2563eb',
  '#3fa6d9',
  '#ffffff',
];

export const EDITOR_TEXT_PRESETS: readonly string[] = [
  '#1e1b16',
  '#374151',
  '#6b7280',
  '#991b1b',
  '#dc2626',
  '#d97706',
  '#059669',
  '#0f766e',
  '#2563eb',
  '#4f46e5',
  '#7c3aed',
  '#be185d',
];

export const EDITOR_FILL_PRESETS: readonly string[] = [
  '#fef08a',
  '#fde68a',
  '#fed7aa',
  '#fecaca',
  '#fbcfe8',
  '#f5d0fe',
  '#e0e7ff',
  '#bfdbfe',
  '#bae6fd',
  '#bbf7d0',
  '#f3f0e8',
  '#ffffff',
];

export function clampChannel(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function normalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = cleaned[0] ?? '0';
    const g = cleaned[1] ?? '0';
    const b = cleaned[2] ?? '0';
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return null;
}

export function hexToRgb(hex: string): RgbColor {
  const norm = normalizeHex(hex) ?? '#000000';
  const r = Number.parseInt(norm.slice(1, 3), 16);
  const g = Number.parseInt(norm.slice(3, 5), 16);
  const b = Number.parseInt(norm.slice(5, 7), 16);
  return { r, g, b };
}

function byteToHex(value: number): string {
  return Math.round(clampChannel(value, 0, 255))
    .toString(16)
    .padStart(2, '0');
}

export function rgbToHex(rgb: RgbColor): string {
  return `#${byteToHex(rgb.r)}${byteToHex(rgb.g)}${byteToHex(rgb.b)}`;
}

export function rgbToHsv(rgb: RgbColor): HsvColor {
  const r = clampChannel(rgb.r, 0, 255) / 255;
  const g = clampChannel(rgb.g, 0, 255) / 255;
  const b = clampChannel(rgb.b, 0, 255) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta > 0) {
    if (max === r) {
      h = 60 * (((g - b) / delta + 6) % 6);
    } else if (max === g) {
      h = 60 * ((b - r) / delta + 2);
    } else {
      h = 60 * ((r - g) / delta + 4);
    }
  }

  const s = max === 0 ? 0 : (delta / max) * 100;
  const v = max * 100;

  return {
    h: Math.round(h) % 360,
    s: Math.round(clampChannel(s, 0, 100)),
    v: Math.round(clampChannel(v, 0, 100)),
  };
}

export function hsvToRgb(hsv: HsvColor): RgbColor {
  const h = ((hsv.h % 360) + 360) % 360;
  const s = clampChannel(hsv.s, 0, 100) / 100;
  const v = clampChannel(hsv.v, 0, 100) / 100;

  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) {
    rp = c;
    gp = x;
  } else if (h < 120) {
    rp = x;
    gp = c;
  } else if (h < 180) {
    gp = c;
    bp = x;
  } else if (h < 240) {
    gp = x;
    bp = c;
  } else if (h < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export function hexToHsv(hex: string): HsvColor {
  return rgbToHsv(hexToRgb(hex));
}

export function hsvToHex(hsv: HsvColor): string {
  return rgbToHex(hsvToRgb(hsv));
}

/**
 * Returns true when a color has high WCAG relative luminance (> 0.55),
 * used to pick dark ink checkmarks/rings on light swatches.
 */
export function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const toLin = (c: number): number => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  return lum > 0.55;
}
