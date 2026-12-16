import type { IbGroup } from '../types/dto';

export const SUBJECT_COLOR_PALETTE = [
  '#4f7ce0', // Cobalt
  '#8b6ce0', // Violet
  '#5baa7a', // Sage
  '#ee8a3b', // Tangerine
  '#e0566b', // Rose
  '#2fa59a', // Teal
  '#c25bc9', // Orchid
  '#d9a02e', // Amber
  '#3fa6d9', // Sky
  '#8da32e', // Olive
  '#c0725a', // Clay
  '#7c7a72', // Stone
] as const;

export const LEGACY_TOKEN_TO_HEX: Record<string, string> = {
  'subject-blue': '#2563eb',
  'subject-green': '#16a34a',
  'subject-purple': '#7c3aed',
  'subject-amber': '#d97706',
  'subject-rose': '#e11d48',
  'subject-teal': '#0d9488',
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_RE.test(value.trim());
}

export function normalizeSubjectColor(value: string | undefined | null): string {
  if (!value) return SUBJECT_COLOR_PALETTE[0];
  const trimmed = value.trim();
  if (LEGACY_TOKEN_TO_HEX[trimmed]) {
    return LEGACY_TOKEN_TO_HEX[trimmed]!;
  }
  if (HEX_COLOR_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return SUBJECT_COLOR_PALETTE[0];
}

/**
 * Returns `#ffffff` or `#0f172a` based on WCAG relative luminance so subject
 * badges remain readable on any user-chosen hex background in light/dark themes.
 */
export function getContrastTextColor(hex: string): '#ffffff' | '#0f172a' {
  const clean = isValidHexColor(hex) ? hex.slice(1) : '2563eb';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const toLin = (c: number): number =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  const luminance = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  return luminance > 0.36 ? '#0f172a' : '#ffffff';
}

export function pickNextSubjectColor(usedColors: string[]): string {
  const usedSet = new Set(usedColors.map((c) => c.toLowerCase()));
  const unused = SUBJECT_COLOR_PALETTE.find((c) => !usedSet.has(c.toLowerCase()));
  if (unused) return unused;
  return SUBJECT_COLOR_PALETTE[usedColors.length % SUBJECT_COLOR_PALETTE.length]!;
}

export interface IbGroupPresetSpec {
  group: Exclude<IbGroup, 'NONE'>;
  suggestionKeys: string[];
}

export const IB_GROUP_PRESETS: IbGroupPresetSpec[] = [
  {
    group: '1',
    suggestionKeys: ['langALit', 'langALangLit', 'literature'],
  },
  {
    group: '2',
    suggestionKeys: ['langB', 'abInitio'],
  },
  {
    group: '3',
    suggestionKeys: ['economics', 'history', 'psychology', 'geography', 'business'],
  },
  {
    group: '4',
    suggestionKeys: ['biology', 'chemistry', 'physics', 'computerScience', 'ess'],
  },
  {
    group: '5',
    suggestionKeys: ['mathAA', 'mathAI'],
  },
  {
    group: '6',
    suggestionKeys: ['visualArts', 'music', 'film', 'extraScience', 'extraHumanities'],
  },
];
