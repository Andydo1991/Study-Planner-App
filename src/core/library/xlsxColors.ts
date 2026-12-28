export interface ExcelColorInput {
  argb?: string | undefined;
  theme?: number | undefined;
  tint?: number | undefined;
  indexed?: number | undefined;
}

// Default Office 2013+ theme color slots (index 0..11)
const OFFICE_THEME_COLORS: readonly string[] = [
  '#FFFFFF', // 0 lt1
  '#000000', // 1 dk1
  '#E7E6E6', // 2 lt2
  '#44546A', // 3 dk2
  '#4472C4', // 4 accent1
  '#ED7D31', // 5 accent2
  '#A5A5A5', // 6 accent3
  '#FFC000', // 7 accent4
  '#5B9BD5', // 8 accent5
  '#70AD47', // 9 accent6
  '#0563C1', // 10 hlink
  '#954F72', // 11 folHlink
];

// Standard OOXML indexed color palette (indices 0..63)
const EXCEL_INDEXED_COLORS: readonly string[] = [
  '#000000', '#FFFFFF', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF',
  '#000000', '#FFFFFF', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF',
  '#800000', '#008000', '#000080', '#808000', '#800080', '#008080', '#C0C0C0', '#808080',
  '#9999FF', '#993366', '#FFFFCC', '#CCFFFF', '#660066', '#FF8080', '#0066CC', '#CCCCFF',
  '#000080', '#FF00FF', '#FFFF00', '#00FFFF', '#800080', '#800000', '#008080', '#0000FF',
  '#00CCFF', '#CCFFFF', '#CCFFCC', '#FFFF99', '#99CCFF', '#FF99CC', '#CC99FF', '#FFCC99',
  '#3366FF', '#33CCCC', '#99CC00', '#FFCC00', '#FF9900', '#FF6600', '#666699', '#969696',
  '#003366', '#339966', '#003300', '#333300', '#993300', '#993366', '#333399', '#333333',
];

function applyExcelTint(hex: string, tint?: number): string {
  if (tint === undefined || !Number.isFinite(tint) || Math.abs(tint) < 0.001) {
    return hex;
  }
  const clean = hex.slice(1);
  let r = Number.parseInt(clean.slice(0, 2), 16);
  let g = Number.parseInt(clean.slice(2, 4), 16);
  let b = Number.parseInt(clean.slice(4, 6), 16);
  const clamped = Math.max(-1, Math.min(1, tint));
  if (clamped < 0) {
    const f = 1 + clamped;
    r *= f;
    g *= f;
    b *= f;
  } else {
    r = r * (1 - clamped) + 255 * clamped;
    g = g * (1 - clamped) + 255 * clamped;
    b = b * (1 - clamped) + 255 * clamped;
  }
  const toHex = (n: number): string =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Resolves ExcelJS color objects (ARGB, theme+tint, indexed) to #RRGGBB.
 * Ignores fully transparent ARGB values so unfilled cells never turn black.
 */
export function resolveExcelColor(
  colorObj: ExcelColorInput | undefined,
  options?: { isDefaultBlackAuto?: boolean | undefined },
): string | undefined {
  if (!colorObj) return undefined;

  if (typeof colorObj.argb === 'string') {
    const clean = colorObj.argb.replace(/[^0-9a-fA-F]/g, '');
    if (clean.length === 8) {
      const alphaHex = clean.slice(0, 2).toUpperCase();
      if (alphaHex === '00') return undefined;
      const hex = `#${clean.slice(2).toUpperCase()}`;
      if (options?.isDefaultBlackAuto && hex === '#000000' && alphaHex === 'FF') {
        return undefined;
      }
      return applyExcelTint(hex, colorObj.tint);
    }
    if (clean.length === 6) {
      const hex = `#${clean.toUpperCase()}`;
      if (options?.isDefaultBlackAuto && hex === '#000000') return undefined;
      return applyExcelTint(hex, colorObj.tint);
    }
  }

  if (typeof colorObj.theme === 'number' && Number.isInteger(colorObj.theme)) {
    if (
      options?.isDefaultBlackAuto &&
      colorObj.theme === 1 &&
      (!colorObj.tint || Math.abs(colorObj.tint) < 0.001)
    ) {
      return undefined;
    }
    const base = OFFICE_THEME_COLORS[colorObj.theme];
    if (base) return applyExcelTint(base, colorObj.tint);
  }

  if (typeof colorObj.indexed === 'number' && Number.isInteger(colorObj.indexed)) {
    // 64/65 are Excel's automatic system foreground/background placeholders
    if (colorObj.indexed === 64 || colorObj.indexed === 65) return undefined;
    const base = EXCEL_INDEXED_COLORS[colorObj.indexed];
    if (base) {
      if (options?.isDefaultBlackAuto && base === '#000000') return undefined;
      return applyExcelTint(base, colorObj.tint);
    }
  }

  return undefined;
}
