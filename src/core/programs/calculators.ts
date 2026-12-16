import { computeEeTokBonus } from '../grades/gradeCalculator';
import type { AppSettings, GradeDto, SubjectDto } from '../../shared/types/dto';
import type {
  GradeScaleDef,
  ProgramAggregateMetric,
  ProgramGradesSummaryDto,
  ProgramRecordDto,
  ProgramSubjectSummary,
  RoundingMode,
  ScaleColorRole,
  TargetDto,
  TermDto,
  TermStructureDef,
  TermSubjectAverage,
} from '../../shared/types/programs';
import {
  bandLabelToPoints,
  deriveFromScaleAverage,
  gradeEntryToRawScaleNumber,
  matchBandByLabel,
  resolveScaleForSubject,
  roundWithMode,
} from './scaleEngine';

export interface WeightedAverageTermResult {
  termId: string;
  rawAverage: number | null;
  roundedAverage: number | null;
  entryCount: number;
}

export interface WeightedAverageResult {
  byTerm: WeightedAverageTermResult[];
  yearRawAverage: number | null;
  yearRoundedAverage: number | null;
}

/**
 * Computes per-term weighted averages and the year roll-up using a program's
 * assessment category coefficients and term weights.
 */
export function calculateWeightedAverage(
  entries: GradeDto[],
  categoryWeights: Map<string, number>,
  scale: GradeScaleDef,
  termStructure: TermStructureDef,
  effectiveTerms: Array<{ id: string; label: string; weight: number }>,
  options: { decimals?: number; rounding?: RoundingMode } = {},
): WeightedAverageResult {
  const decimals = options.decimals ?? scale.decimals;
  const rounding = options.rounding ?? scale.rounding;

  const entryWeight = (e: GradeDto): number => {
    if (e.category && categoryWeights.has(e.category)) {
      const catW = categoryWeights.get(e.category)!;
      // Combine category coefficient with optional per-entry multiplier (defaults to 1).
      const mult = e.weight > 0 ? e.weight : 1;
      return catW * mult;
    }
    return e.weight > 0 ? e.weight : 1;
  };

  const computeSubsetAvg = (subset: GradeDto[]): number | null => {
    let sum = 0;
    let totalW = 0;
    for (const e of subset) {
      const rawVal = gradeEntryToRawScaleNumber(e, scale);
      if (rawVal === null) continue;
      const w = entryWeight(e);
      sum += rawVal * w;
      totalW += w;
    }
    return totalW > 0 ? sum / totalW : null;
  };

  if (effectiveTerms.length === 0) {
    const raw = computeSubsetAvg(entries);
    const rounded = raw !== null ? roundWithMode(raw, decimals, rounding) : null;
    return { byTerm: [], yearRawAverage: raw, yearRoundedAverage: rounded };
  }

  const defaultTermId = effectiveTerms[0]!.id;
  const knownTermIds = new Set(effectiveTerms.map((t) => t.id));
  const byTerm: WeightedAverageTermResult[] = effectiveTerms.map((term) => {
    const subset = entries.filter((e) => {
      if (e.termId && knownTermIds.has(e.termId)) return e.termId === term.id;
      // Entries without a termId contribute to the first term by default so no score is lost.
      return term.id === defaultTermId;
    });
    const raw = computeSubsetAvg(subset);
    const rounded = raw !== null ? roundWithMode(raw, decimals, rounding) : null;
    return {
      termId: term.id,
      rawAverage: raw,
      roundedAverage: rounded,
      entryCount: subset.length,
    };
  });

  const nonEmptyTerms = byTerm
    .map((res, idx) => ({ res, term: effectiveTerms[idx]! }))
    .filter((x) => x.res.roundedAverage !== null);

  if (nonEmptyTerms.length === 0) {
    return { byTerm, yearRawAverage: null, yearRoundedAverage: null };
  }

  let yearRaw: number | null = null;
  if (termStructure.yearRollup === 'latest') {
    const last = nonEmptyTerms[nonEmptyTerms.length - 1]!;
    yearRaw = last.res.roundedAverage;
  } else if (termStructure.yearRollup === 'simple_average') {
    const sum = nonEmptyTerms.reduce((acc, x) => acc + (x.res.roundedAverage ?? 0), 0);
    yearRaw = sum / nonEmptyTerms.length;
  } else {
    let wSum = 0;
    let wTotal = 0;
    for (const { res, term } of nonEmptyTerms) {
      const w = term.weight > 0 ? term.weight : 1;
      wSum += (res.roundedAverage ?? 0) * w;
      wTotal += w;
    }
    yearRaw = wTotal > 0 ? wSum / wTotal : null;
  }

  const yearRounded = yearRaw !== null ? roundWithMode(yearRaw, decimals, rounding) : null;
  return { byTerm, yearRawAverage: yearRaw, yearRoundedAverage: yearRounded };
}

export interface GpaCourseInput {
  basePoints: number;
  credits: number;
  tier?: 'regular' | 'honors' | 'ap';
}

export interface GpaPointsResult {
  unweighted: number | null;
  weighted: number | null;
  totalCredits: number;
  courseCount: number;
}

/**
 * Computes unweighted and weighted GPA from base grade points, course credits,
 * and configurable Honors / AP bonus weights.
 */
export function calculateGpaPoints(
  courses: GpaCourseInput[],
  options: { honorsBonus?: number; apBonus?: number; decimals?: number } = {},
): GpaPointsResult {
  const honorsBonus = options.honorsBonus ?? 0.5;
  const apBonus = options.apBonus ?? 1.0;
  const decimals = options.decimals ?? 2;

  const valid = courses.filter((c) => Number.isFinite(c.basePoints) && c.credits > 0);
  if (valid.length === 0) {
    return { unweighted: null, weighted: null, totalCredits: 0, courseCount: 0 };
  }

  let uwSum = 0;
  let wSum = 0;
  let totalCredits = 0;
  for (const c of valid) {
    const bonus = c.tier === 'ap' ? apBonus : c.tier === 'honors' ? honorsBonus : 0;
    uwSum += c.basePoints * c.credits;
    wSum += (c.basePoints + bonus) * c.credits;
    totalCredits += c.credits;
  }

  return {
    unweighted: roundWithMode(uwSum / totalCredits, decimals, 'half_up'),
    weighted: roundWithMode(wSum / totalCredits, decimals, 'half_up'),
    totalCredits,
    courseCount: valid.length,
  };
}

export interface OrdinalPointsInput {
  labelOrNumber: string | number;
  countsTowardTotal?: boolean;
}

export interface OrdinalPointsResult {
  subjectPoints: number;
  bonusPoints: number;
  total: number;
  countedUsed: number;
}

/**
 * Sums mapped points for ordinal or letter scales (IB 1-7 + EE/TOK bonus, UCAS tariff, Best-N).
 */
export function calculateOrdinalPointsTotal(
  items: OrdinalPointsInput[],
  scale: GradeScaleDef,
  options: {
    bestN?: number | null | undefined;
    bonusPoints?: number | undefined;
    pointTable?: Record<string, number> | undefined;
  } = {},
): OrdinalPointsResult {
  const resolved: number[] = [];
  for (const item of items) {
    if (item.countsTowardTotal === false) continue;
    let pts: number | null = null;
    if (typeof item.labelOrNumber === 'number') {
      if (options.pointTable) {
        pts = options.pointTable[String(item.labelOrNumber)] ?? item.labelOrNumber;
      } else {
        pts = item.labelOrNumber;
      }
    } else {
      const key = item.labelOrNumber.trim();
      if (options.pointTable && key in options.pointTable) {
        pts = options.pointTable[key]!;
      } else {
        pts = bandLabelToPoints(key, scale);
        if (pts === null && !Number.isNaN(Number(key))) {
          pts = Number(key);
        }
      }
    }
    if (pts !== null && Number.isFinite(pts)) {
      resolved.push(pts);
    }
  }

  resolved.sort((a, b) => b - a);
  const subset =
    options.bestN !== undefined && options.bestN !== null && options.bestN > 0
      ? resolved.slice(0, options.bestN)
      : resolved;

  const subjectPoints = subset.reduce((acc, v) => acc + v, 0);
  const bonusPoints = options.bonusPoints ?? 0;
  return {
    subjectPoints,
    bonusPoints,
    total: subjectPoints + bonusPoints,
    countedUsed: subset.length,
  };
}

export interface SubjectTotalEstimatorEntry {
  subjectId: string;
  score: number;
  maxScore: number;
}

/**
 * Sums user-entered subject totals and maximums (e.g. Gaokao 750 estimator or
 * Vietnam 3-subject university entrance combination). Does not perform official conversions.
 */
export function calculateSubjectTotalEstimator(
  entries: SubjectTotalEstimatorEntry[],
  options: { combinationSize?: number | undefined } = {},
): { total: number; maxTotal: number; count: number } {
  const subset =
    options.combinationSize && options.combinationSize > 0
      ? [...entries].sort((a, b) => b.score - a.score).slice(0, options.combinationSize)
      : entries;

  const total = roundWithMode(
    subset.reduce((acc, e) => acc + e.score, 0),
    2,
    'half_up',
  );
  const maxTotal = roundWithMode(
    subset.reduce((acc, e) => acc + e.maxScore, 0),
    2,
    'half_up',
  );
  return { total, maxTotal, count: subset.length };
}

export function calculateTargetGap(
  targetScaleValue: string | null | undefined,
  currentNumericOrPoints: number | null,
  scale: GradeScaleDef,
): { targetNumeric: number | null; gap: number | null } {
  if (!targetScaleValue) return { targetNumeric: null, gap: null };
  const trimmed = targetScaleValue.trim();
  let targetNum: number | null = null;
  const band = matchBandByLabel(trimmed, scale);
  if (band && band.points !== null) {
    targetNum = band.points;
  } else if (!Number.isNaN(Number(trimmed))) {
    targetNum = Number(trimmed);
  }
  if (targetNum === null || currentNumericOrPoints === null) {
    return { targetNumeric: targetNum, gap: null };
  }
  return {
    targetNumeric: targetNum,
    gap: roundWithMode(currentNumericOrPoints - targetNum, scale.decimals || 2, 'half_up'),
  };
}

export function computeProgramGradesSummary(
  program: ProgramRecordDto,
  programSubjects: SubjectDto[],
  allGrades: GradeDto[],
  terms: TermDto[],
  targets: TargetDto[],
  appSettings: AppSettings,
): ProgramGradesSummaryDto {
  const def = program.definition;
  const warnings: string[] = [];

  const categoryWeights = new Map<string, number>();
  for (const cat of def.assessmentCategories) {
    categoryWeights.set(cat.id, cat.defaultWeight);
  }

  const programTerms = terms
    .filter((t) => t.programId === program.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const effectiveTerms: Array<{ id: string; label: string; weight: number }> =
    programTerms.length > 0
      ? programTerms.map((t) => ({ id: t.id, label: t.label, weight: t.weight }))
      : def.termStructure.terms.map((t) => ({ id: t.id, label: t.labelKey, weight: t.weight }));

  const targetBySubject = new Map<string, TargetDto>();
  for (const tgt of targets) {
    targetBySubject.set(tgt.subjectId, tgt);
  }

  const gradesBySubject = new Map<string, GradeDto[]>();
  for (const g of allGrades) {
    const list = gradesBySubject.get(g.subjectId) ?? [];
    list.push(g);
    gradesBySubject.set(g.subjectId, list);
  }

  const activeSubjects = programSubjects
    .filter((s) => s.archivedAt === null)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const weightedCalcCfg = def.calculators.find((c) => c.type === 'weighted_average');

  const subjectSummaries: ProgramSubjectSummary[] = activeSubjects.map((subj) => {
    const scale = resolveScaleForSubject(def, subj.scaleOverrideId);
    const entries = gradesBySubject.get(subj.id) ?? [];

    // Explicit predicted grade takes precedence for ordinal scales when present.
    const explicitPredicted = [...entries]
      .filter((e) => (e.isPredicted || e.assessmentType === 'predicted') && e.ibGrade !== null)
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];

    const avgRes = calculateWeightedAverage(
      entries,
      categoryWeights,
      scale,
      def.termStructure,
      effectiveTerms,
      {
        ...(weightedCalcCfg?.params.decimals !== undefined
          ? { decimals: weightedCalcCfg.params.decimals }
          : {}),
        ...(weightedCalcCfg?.params.rounding !== undefined
          ? { rounding: weightedCalcCfg.params.rounding }
          : {}),
      },
    );

    const effectiveRawYear =
      scale.type === 'ordinal' && explicitPredicted?.ibGrade !== null && explicitPredicted !== undefined
        ? explicitPredicted.ibGrade
        : avgRes.yearRawAverage;

    const derivedYear = deriveFromScaleAverage(
      effectiveRawYear,
      scale,
      weightedCalcCfg?.params.decimals,
      weightedCalcCfg?.params.rounding,
    );

    const termAverages: TermSubjectAverage[] = avgRes.byTerm.map((tRes, idx) => {
      const termMeta = effectiveTerms[idx]!;
      const derived = deriveFromScaleAverage(tRes.rawAverage, scale);
      return {
        termId: termMeta.id,
        termLabel: termMeta.label,
        weight: termMeta.weight,
        average: derived.numericValue,
        formatted: derived.label,
        bandLabel: derived.label,
        colorRole: derived.colorRole,
        entryCount: tRes.entryCount,
      };
    });

    const target = targetBySubject.get(subj.id) ?? null;
    const compareVal = scale.type === 'letter_bands' ? derivedYear.points : derivedYear.numericValue;
    const { gap } = calculateTargetGap(target?.scaleValue, compareVal, scale);

    return {
      subjectId: subj.id,
      subjectName: subj.name,
      shortName: subj.shortName,
      color: subj.color,
      level: subj.level,
      countsTowardTotal: subj.countsTowardTotal,
      creditWeight: subj.creditWeight ?? 1,
      scale,
      termAverages,
      yearAverage: derivedYear.numericValue,
      yearFormatted: derivedYear.label,
      yearBandLabel: derivedYear.label,
      yearColorRole: derivedYear.colorRole,
      points: derivedYear.points,
      target,
      targetGap: gap,
      entryCount: entries.length,
      entries,
    };
  });

  // Compute program-level aggregate metrics defined in preset calculators.
  const metrics: ProgramAggregateMetric[] = [];
  const defaultScale = resolveScaleForSubject(def, null);

  for (const calc of def.calculators) {
    if (!calc.enabledByDefault) continue;

    if (calc.type === 'weighted_average') {
      const withAvg = subjectSummaries.filter((s) => s.yearAverage !== null && s.countsTowardTotal);
      if (withAvg.length === 0) {
        metrics.push({
          id: calc.id,
          calculatorType: calc.type,
          label: 'average',
          valueText: '—',
          numericValue: null,
          maxValue: defaultScale.max,
          colorRole: 'neutral',
        });
      } else {
        const dec = calc.params.decimals ?? defaultScale.decimals;
        const roundMode = calc.params.rounding ?? defaultScale.rounding;
        const avg = roundWithMode(
          withAvg.reduce((acc, s) => acc + (s.yearAverage ?? 0), 0) / withAvg.length,
          dec,
          roundMode,
        );
        const derived = deriveFromScaleAverage(avg, defaultScale, dec, roundMode);
        metrics.push({
          id: calc.id,
          calculatorType: calc.type,
          label: 'average',
          valueText: `${avg.toFixed(dec)}/${defaultScale.max}`,
          numericValue: avg,
          maxValue: defaultScale.max,
          ...(calc.params.showClassification ? { bandLabel: derived.label } : {}),
          colorRole: derived.colorRole,
        });
      }
    } else if (calc.type === 'gpa_points') {
      const courses: GpaCourseInput[] = subjectSummaries
        .filter((s) => s.points !== null && s.countsTowardTotal)
        .map((s) => {
          const upper = s.subjectName.toUpperCase();
          const tier: 'regular' | 'honors' | 'ap' =
            s.level === 'HL' || /\bAP\b/.test(upper)
              ? 'ap'
              : s.level === 'SL' || /\bHONORS?\b/.test(upper)
                ? 'honors'
                : 'regular';
          return {
            basePoints: s.points ?? 0,
            credits: s.creditWeight > 0 ? s.creditWeight : 1,
            tier,
          };
        });
      const gpa = calculateGpaPoints(courses, {
        ...(calc.params.honorsBonus !== undefined ? { honorsBonus: calc.params.honorsBonus } : {}),
        ...(calc.params.apBonus !== undefined ? { apBonus: calc.params.apBonus } : {}),
      });
      const colorRole: ScaleColorRole =
        gpa.unweighted === null ? 'neutral' : gpa.unweighted >= 3.5 ? 'success' : gpa.unweighted >= 2.5 ? 'info' : 'warning';
      metrics.push({
        id: calc.id,
        calculatorType: calc.type,
        label: 'gpa',
        valueText: gpa.unweighted !== null ? gpa.unweighted.toFixed(2) : '—',
        numericValue: gpa.unweighted,
        maxValue: calc.params.maxGpa ?? 4.0,
        subLabel:
          gpa.weighted !== null ? `Weighted ${gpa.weighted.toFixed(2)}` : undefined,
        colorRole,
      });
    } else if (calc.type === 'ordinal_points_total') {
      const counted = subjectSummaries.filter((s) => s.countsTowardTotal);
      if (
        calc.params.expectedCount &&
        counted.length !== calc.params.expectedCount
      ) {
        warnings.push('counted_count_mismatch');
      }
      const eeBonus = calc.params.includeEeTokBonus
        ? computeEeTokBonus(appSettings.grades.eeGrade, appSettings.grades.tokGrade).bonusPoints
        : 0;
      const ord = calculateOrdinalPointsTotal(
        counted
          .filter((s) => s.yearAverage !== null || s.points !== null)
          .map((s) => ({
            labelOrNumber: s.scale.type === 'letter_bands' ? s.yearBandLabel : (s.yearAverage ?? 0),
            countsTowardTotal: s.countsTowardTotal,
          })),
        defaultScale,
        {
          bestN: calc.params.bestN ?? null,
          bonusPoints: eeBonus,
          pointTable: calc.params.pointTable,
        },
      );
      const maxTot = calc.params.maxTotal ?? null;
      metrics.push({
        id: calc.id,
        calculatorType: calc.type,
        label: 'points_total',
        valueText: maxTot ? `${ord.total}/${maxTot}` : String(ord.total),
        numericValue: ord.total,
        maxValue: maxTot,
        subLabel: `${ord.countedUsed} subjects`,
        colorRole: ord.countedUsed > 0 ? 'success' : 'neutral',
      });
    } else if (calc.type === 'subject_total_estimator') {
      const withAvg = subjectSummaries
        .filter((s) => s.yearAverage !== null && s.countsTowardTotal)
        .map((s) => ({
          subjectId: s.subjectId,
          score: s.yearAverage ?? 0,
          maxScore: s.scale.max,
        }));
      const est = calculateSubjectTotalEstimator(withAvg, {
        combinationSize: calc.params.combinationSize,
      });
      metrics.push({
        id: calc.id,
        calculatorType: calc.type,
        label: 'subject_total',
        valueText: est.count > 0 ? `${est.total}/${est.maxTotal}` : '—',
        numericValue: est.count > 0 ? est.total : null,
        maxValue: est.maxTotal || (calc.params.defaultSubjectCount ?? 3) * (calc.params.defaultSubjectMax ?? 10),
        subLabel: `${est.count} subjects`,
        colorRole: est.count > 0 ? 'info' : 'neutral',
      });
    }
  }

  return {
    programId: program.id,
    presetId: program.presetId,
    programName: program.name,
    shortName: def.shortName,
    isCustom: program.isCustom,
    verified: def.verified,
    lastReviewed: def.lastReviewed,
    definition: def,
    subjects: subjectSummaries,
    metrics,
    warnings,
  };
}

/**
 * Computes aggregates strictly per enabled program so scores from two programs
 * (e.g. Vietnam national + Cambridge IGCSE) are never mixed together.
 */
export function computeMultiProgramGradesSummary(
  programs: ProgramRecordDto[],
  subjects: SubjectDto[],
  allGrades: GradeDto[],
  terms: TermDto[],
  targets: TargetDto[],
  appSettings: AppSettings,
): ProgramGradesSummaryDto[] {
  const enabledPrograms = programs.filter((p) => p.isEnabled);
  const primaryId = appSettings.profile.primaryProgramId;

  const sorted = [...enabledPrograms].sort((a, b) => {
    if (a.id === primaryId) return -1;
    if (b.id === primaryId) return 1;
    return a.definition.order - b.definition.order;
  });

  return sorted.map((prog) => {
    const progSubjects = subjects.filter(
      (s) => (s.programId ?? primaryId) === prog.id,
    );
    return computeProgramGradesSummary(
      prog,
      progSubjects,
      allGrades,
      terms,
      targets,
      appSettings,
    );
  });
}
