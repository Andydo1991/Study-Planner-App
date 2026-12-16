import { describe, expect, it } from 'vitest';
import { createDefaultSettings } from '../../src/shared/constants/defaults';
import {
  calculateGpaPoints,
  calculateOrdinalPointsTotal,
  calculateSubjectTotalEstimator,
  calculateWeightedAverage,
  computeMultiProgramGradesSummary,
} from '../../src/core/programs/calculators';
import { getBundledPreset } from '../../src/core/programs/programRegistry';
import { rawToScaleValue, roundWithMode } from '../../src/core/programs/scaleEngine';
import type { GradeDto, SubjectDto } from '../../src/shared/types/dto';
import type { ProgramRecordDto } from '../../src/shared/types/programs';

function toProgramRecord(presetId: string): ProgramRecordDto {
  const def = getBundledPreset(presetId)!;
  return {
    id: presetId,
    presetId,
    isCustom: false,
    name: def.shortName,
    definition: def,
    isEnabled: true,
    stageId: def.stages[0]?.id ?? null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function makeSubj(id: string, programId: string, overrides: Partial<SubjectDto> = {}): SubjectDto {
  return {
    id,
    name: `Subject ${id}`,
    shortName: id.toUpperCase().slice(0, 6),
    level: 'NONE',
    color: '#2563eb',
    ibGroup: 'NONE',
    countsTowardTotal: true,
    teacher: null,
    room: null,
    sortOrder: 0,
    isSample: false,
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    programId,
    creditWeight: 1,
    ...overrides,
  };
}

function makeGrade(subjectId: string, partial: Partial<GradeDto>): GradeDto {
  return {
    id: `g-${Math.random()}`,
    subjectId,
    title: 'Assessment',
    assessmentType: 'test',
    score: null,
    maxScore: null,
    ibGrade: null,
    weight: 1,
    isPredicted: false,
    recordedAt: '2026-10-01T00:00:00.000Z',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...partial,
  };
}

describe('scaleEngine & multi-curriculum calculators', () => {
  it('applies exact half-up rounding across boundaries', () => {
    expect(roundWithMode(7.857, 1, 'half_up')).toBe(7.9);
    expect(roundWithMode(7.85, 1, 'half_up')).toBe(7.9);
    expect(roundWithMode(7.849, 1, 'half_up')).toBe(7.8);
    expect(roundWithMode(3.6666, 2, 'half_up')).toBe(3.67);
  });

  it('computes Vietnam THPT subject-term average (7.9) and year roll-up (8.3)', () => {
    const vn = getBundledPreset('vn-thpt')!;
    const scale = vn.gradeScales[0]!;
    const catWeights = new Map(vn.assessmentCategories.map((c) => [c.id, c.defaultWeight]));
    const terms = vn.termStructure.terms.map((t) => ({ id: t.id, label: t.id, weight: t.weight }));

    const entries: GradeDto[] = [
      makeGrade('math', { category: 'regular', termId: 'hk1', score: 8, maxScore: 10 }),
      makeGrade('math', { category: 'regular', termId: 'hk1', score: 9, maxScore: 10 }),
      makeGrade('math', { category: 'midterm', termId: 'hk1', score: 7, maxScore: 10 }),
      makeGrade('math', { category: 'final', termId: 'hk1', score: 8, maxScore: 10 }),
      // HK2 average 8.5
      makeGrade('math', { category: 'final', termId: 'hk2', score: 8.5, maxScore: 10 }),
    ];

    const res = calculateWeightedAverage(entries, catWeights, scale, vn.termStructure, terms, {
      decimals: 1,
      rounding: 'half_up',
    });

    expect(res.byTerm[0]?.roundedAverage).toBe(7.9);
    expect(res.byTerm[1]?.roundedAverage).toBe(8.5);
    expect(res.yearRoundedAverage).toBe(8.3);
    expect(rawToScaleValue(res.yearRoundedAverage!, 10, scale).label).toBe('8.3');
  });

  it('computes US unweighted (3.67) and weighted (4.00) GPA plus mixed credits and 0 courses', () => {
    const empty = calculateGpaPoints([]);
    expect(empty.unweighted).toBeNull();
    expect(empty.weighted).toBeNull();

    const gpa = calculateGpaPoints(
      [
        { basePoints: 4.0, credits: 1, tier: 'regular' },
        { basePoints: 3.0, credits: 1, tier: 'regular' },
        { basePoints: 4.0, credits: 1, tier: 'ap' },
      ],
      { honorsBonus: 0.5, apBonus: 1.0 },
    );
    expect(gpa.unweighted).toBe(3.67);
    expect(gpa.weighted).toBe(4.0);

    // Mixed credits: 2-credit A (4.0) + 1-credit B (3.0) + 1-credit Honors B (3.0 + 0.5)
    const mixed = calculateGpaPoints([
      { basePoints: 4.0, credits: 2, tier: 'regular' },
      { basePoints: 3.0, credits: 1, tier: 'regular' },
      { basePoints: 3.0, credits: 1, tier: 'honors' },
    ]);
    expect(mixed.unweighted).toBe(3.5);
    expect(mixed.weighted).toBe(3.63);
  });

  it('computes UCAS tariff points (A*, A, B -> 144) and respects best-N', () => {
    const alevel = getBundledPreset('uk-alevel')!;
    const scale = alevel.gradeScales[0]!;
    const table = alevel.calculators[0]!.params.pointTable!;

    const ucas = calculateOrdinalPointsTotal(
      [{ labelOrNumber: 'A*' }, { labelOrNumber: 'A' }, { labelOrNumber: 'B' }],
      scale,
      { bestN: 3, pointTable: table },
    );
    expect(ucas.total).toBe(144);

    // With 4th subject (C=32), Best-3 stays 144
    const best3 = calculateOrdinalPointsTotal(
      [
        { labelOrNumber: 'C' },
        { labelOrNumber: 'B' },
        { labelOrNumber: 'A' },
        { labelOrNumber: 'A*' },
      ],
      scale,
      { bestN: 3, pointTable: table },
    );
    expect(best3.total).toBe(144);
  });

  it('computes Gaokao / THPT subject_total_estimator cleanly', () => {
    const est = calculateSubjectTotalEstimator([
      { subjectId: 'cn', score: 120, maxScore: 150 },
      { subjectId: 'ma', score: 135, maxScore: 150 },
      { subjectId: 'en', score: 128, maxScore: 150 },
      { subjectId: 'ph', score: 88, maxScore: 100 },
      { subjectId: 'ch', score: 85, maxScore: 100 },
      { subjectId: 'bi', score: 84, maxScore: 100 },
    ]);
    expect(est.total).toBe(640);
    expect(est.maxTotal).toBe(750);
  });

  it('computes IB DP regression and separates multi-program summaries cleanly without mixing', () => {
    const settings = createDefaultSettings('2026-09-07');
    settings.grades.eeGrade = 'A';
    settings.grades.tokGrade = 'B'; // +3 bonus
    settings.profile.primaryProgramId = 'vn-thpt';
    settings.profile.enabledProgramIds = ['vn-thpt', 'cambridge-igcse', 'ib-dp'];

    const vnProg = toProgramRecord('vn-thpt');
    const igcseProg = toProgramRecord('cambridge-igcse');
    const ibProg = toProgramRecord('ib-dp');

    const subjects: SubjectDto[] = [
      makeSubj('vn-math', 'vn-thpt'),
      makeSubj('ig-phys', 'cambridge-igcse'),
      makeSubj('ib-1', 'ib-dp', { level: 'HL' }),
      makeSubj('ib-2', 'ib-dp', { level: 'HL' }),
      makeSubj('ib-3', 'ib-dp', { level: 'HL' }),
      makeSubj('ib-4', 'ib-dp', { level: 'SL' }),
      makeSubj('ib-5', 'ib-dp', { level: 'SL' }),
      makeSubj('ib-6', 'ib-dp', { level: 'SL' }),
    ];

    const grades: GradeDto[] = [
      makeGrade('vn-math', { category: 'final', score: 8.5, maxScore: 10 }),
      makeGrade('ig-phys', { score: 92, maxScore: 100 }),
      makeGrade('ib-1', { ibGrade: 7, isPredicted: true }),
      makeGrade('ib-2', { ibGrade: 7, isPredicted: true }),
      makeGrade('ib-3', { ibGrade: 6, isPredicted: true }),
      makeGrade('ib-4', { ibGrade: 7, isPredicted: true }),
      makeGrade('ib-5', { ibGrade: 6, isPredicted: true }),
      makeGrade('ib-6', { ibGrade: 5, isPredicted: true }),
    ];

    const summaries = computeMultiProgramGradesSummary(
      [vnProg, igcseProg, ibProg],
      subjects,
      grades,
      [],
      [],
      settings,
    );

    expect(summaries).toHaveLength(3);
    // Primary program comes first
    expect(summaries[0]?.programId).toBe('vn-thpt');
    expect(summaries[0]?.subjects).toHaveLength(1);
    expect(summaries[0]?.metrics[0]?.valueText).toBe('8.5/10');

    const igSummary = summaries.find((s) => s.programId === 'cambridge-igcse')!;
    expect(igSummary.subjects).toHaveLength(1);
    expect(igSummary.subjects[0]?.yearBandLabel).toBe('A*');

    const ibSummary = summaries.find((s) => s.programId === 'ib-dp')!;
    expect(ibSummary.subjects).toHaveLength(6);
    expect(ibSummary.metrics.find((m) => m.calculatorType === 'ordinal_points_total')?.valueText).toBe(
      '41/45',
    );
  });
});
