import type { GradeDto } from '../../shared/types/dto';
import type {
  DerivedGradeValue,
  GradeScaleDef,
  ProgramPreset,
  RoundingMode,
  ScaleBandDef,
  ScaleColorRole,
} from '../../shared/types/programs';

export function roundWithMode(value: number, decimals: number, mode: RoundingMode = 'half_up'): number {
  if (!Number.isFinite(value)) return 0;
  if (mode === 'none') return value;
  const factor = Math.pow(10, Math.max(0, decimals));
  if (mode === 'floor') {
    return Math.floor(value * factor + 1e-10) / factor;
  }
  if (mode === 'nearest') {
    const res = Math.round(value * factor) / factor;
    return Object.is(res, -0) ? 0 : res;
  }
  // half_up
  const sign = value < 0 ? -1 : 1;
  const res = (sign * Math.floor(Math.abs(value) * factor + 0.5 + 1e-10)) / factor;
  return Object.is(res, -0) ? 0 : res;
}

export function resolveScaleForSubject(
  program: ProgramPreset,
  scaleOverrideId?: string | null,
): GradeScaleDef {
  if (scaleOverrideId) {
    const found = program.gradeScales.find((s) => s.id === scaleOverrideId);
    if (found) return found;
  }
  const def = program.gradeScales.find((s) => s.id === program.defaultScaleId);
  return def ?? program.gradeScales[0]!;
}

export function matchBandByPercent(pct: number, bands: ScaleBandDef[]): ScaleBandDef | null {
  if (bands.length === 0) return null;
  const sorted = [...bands].sort((a, b) => b.minPercent - a.minPercent);
  for (const band of sorted) {
    if (pct + 1e-9 >= band.minPercent) return band;
  }
  return sorted[sorted.length - 1] ?? null;
}

export function matchBandByScore(score: number, bands: ScaleBandDef[], maxScore: number): ScaleBandDef | null {
  if (bands.length === 0) return null;
  const sorted = [...bands].sort((a, b) => (b.minScore ?? b.minPercent) - (a.minScore ?? a.minPercent));
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
  for (const band of sorted) {
    if (band.minScore !== undefined) {
      if (score + 1e-9 >= band.minScore) return band;
    } else if (pct + 1e-9 >= band.minPercent) {
      return band;
    }
  }
  return sorted[sorted.length - 1] ?? null;
}

export function matchBandByLabel(label: string, scale: GradeScaleDef): ScaleBandDef | null {
  const clean = label.trim().toUpperCase();
  if (!clean) return null;
  return scale.bands.find((b) => b.label.trim().toUpperCase() === clean) ?? null;
}

export function rawToScaleValue(
  score: number,
  maxScore: number,
  scale: GradeScaleDef,
): DerivedGradeValue {
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;

  if (scale.type === 'numeric_range') {
    const rawScaled = maxScore > 0 ? (score / maxScore) * scale.max : 0;
    const numeric = roundWithMode(rawScaled, scale.decimals, scale.rounding);
    const band = matchBandByScore(numeric, scale.bands, scale.max);
    const passed =
      band?.passed ?? (scale.higherIsBetter ? numeric >= scale.passMark : numeric <= scale.passMark);
    const colorRole: ScaleColorRole =
      band?.colorRole ?? (passed ? 'success' : 'danger');
    return {
      numericValue: numeric,
      label: numeric.toFixed(scale.decimals),
      points: band?.points ?? numeric,
      passed,
      colorRole,
    };
  }

  if (scale.type === 'ordinal') {
    const band =
      Math.abs(maxScore - scale.max) < 1e-6
        ? matchBandByScore(score, scale.bands, scale.max)
        : matchBandByPercent(pct, scale.bands);
    if (band) {
      const num = band.points ?? band.minScore ?? roundWithMode((pct / 100) * scale.max, 0, 'nearest');
      return {
        numericValue: num,
        label: band.label,
        points: band.points ?? num,
        passed: band.passed ?? num >= scale.passMark,
        colorRole: band.colorRole,
      };
    }
    const fallbackNum = Math.min(
      scale.max,
      Math.max(scale.min, roundWithMode((pct / 100) * scale.max, scale.decimals, scale.rounding)),
    );
    return {
      numericValue: fallbackNum,
      label: String(fallbackNum),
      points: fallbackNum,
      passed: fallbackNum >= scale.passMark,
      colorRole: fallbackNum >= scale.passMark ? 'success' : 'danger',
    };
  }

  // letter_bands or points_table
  const band = matchBandByPercent(pct, scale.bands);
  if (band) {
    return {
      numericValue: band.points ?? roundWithMode(pct, scale.decimals, scale.rounding),
      label: band.label,
      points: band.points,
      passed: band.passed ?? pct >= scale.passMark,
      colorRole: band.colorRole,
    };
  }
  const fallback = roundWithMode(pct, scale.decimals, scale.rounding);
  return {
    numericValue: fallback,
    label: `${fallback}%`,
    points: fallback,
    passed: pct >= scale.passMark,
    colorRole: pct >= scale.passMark ? 'success' : 'danger',
  };
}

/**
 * Extracts a raw-precision number representing a GradeDto entry on the given scale,
 * preserving full floating precision for intermediate weighted averaging.
 */
export function gradeEntryToRawScaleNumber(entry: GradeDto, scale: GradeScaleDef): number | null {
  if (entry.score !== null && entry.maxScore !== null && entry.maxScore > 0) {
    if (scale.type === 'numeric_range') {
      return (entry.score / entry.maxScore) * scale.max;
    }
    if (scale.type === 'ordinal') {
      if (Math.abs(entry.maxScore - scale.max) < 1e-6) {
        return entry.score;
      }
      return rawToScaleValue(entry.score, entry.maxScore, scale).numericValue;
    }
    // letter_bands / points_table: compute weighted average on percentage (0..100),
    // then map the average percentage to band/points at display time.
    return (entry.score / entry.maxScore) * 100;
  }

  if (entry.ibGrade !== null) {
    if (scale.id === 'ib-1-7' || (scale.type === 'ordinal' && scale.max === 7)) {
      return entry.ibGrade;
    }
    if (scale.type === 'numeric_range') {
      return (entry.ibGrade / 7) * scale.max;
    }
    const pct = (entry.ibGrade / 7) * 100;
    return scale.type === 'ordinal' ? rawToScaleValue(pct, 100, scale).numericValue : pct;
  }
  return null;
}

export function bandLabelToPoints(label: string, scale: GradeScaleDef): number | null {
  const band = matchBandByLabel(label, scale);
  return band?.points ?? null;
}

export function deriveFromScaleAverage(
  rawAverage: number | null,
  scale: GradeScaleDef,
  overrideDecimals?: number,
  overrideRounding?: RoundingMode,
): DerivedGradeValue {
  if (rawAverage === null) {
    return {
      numericValue: null,
      label: '—',
      points: null,
      passed: null,
      colorRole: 'neutral',
    };
  }
  const decimals = overrideDecimals ?? scale.decimals;
  const rounding = overrideRounding ?? scale.rounding;

  if (scale.type === 'numeric_range') {
    const rounded = roundWithMode(rawAverage, decimals, rounding);
    const band = matchBandByScore(rounded, scale.bands, scale.max);
    const passed =
      band?.passed ?? (scale.higherIsBetter ? rounded >= scale.passMark : rounded <= scale.passMark);
    return {
      numericValue: rounded,
      label: rounded.toFixed(decimals),
      points: band?.points ?? rounded,
      passed,
      colorRole: band?.colorRole ?? (passed ? 'success' : 'danger'),
    };
  }

  if (scale.type === 'ordinal') {
    const rounded = Math.min(
      scale.max,
      Math.max(scale.min, roundWithMode(rawAverage, decimals, rounding)),
    );
    const band = matchBandByScore(rounded, scale.bands, scale.max);
    return {
      numericValue: band?.points ?? rounded,
      label: band?.label ?? String(rounded),
      points: band?.points ?? rounded,
      passed: band?.passed ?? rounded >= scale.passMark,
      colorRole: band?.colorRole ?? (rounded >= scale.passMark ? 'success' : 'danger'),
    };
  }

  // letter_bands / points_table: rawAverage is on 0..100%
  const derived = rawToScaleValue(rawAverage, 100, scale);
  return derived;
}
