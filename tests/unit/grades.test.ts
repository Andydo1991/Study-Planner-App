import { describe, expect, it } from 'vitest';
import {
  computeEeTokBonus,
  computeGradesSummary,
  percentageToIbGrade,
} from '../../src/core/grades/gradeCalculator';
import type { GradeDto, SubjectDto } from '../../src/shared/types/dto';

function makeSubject(
  id: string,
  sortOrder: number,
  countsTowardTotal = true,
): SubjectDto {
  return {
    id,
    name: `Subject ${id}`,
    shortName: id.toUpperCase(),
    level: 'HL',
    ibGroup: 'NONE',
    countsTowardTotal,
    color: '#2563eb',
    teacher: null,
    room: null,
    sortOrder,
    isSample: false,
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function makeGrade(subjectId: string, partial: Partial<GradeDto>): GradeDto {
  return {
    id: `g-${subjectId}-${Math.random()}`,
    subjectId,
    title: 'Test',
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

describe('gradeCalculator', () => {
  it('computes EE/TOK bonus matrix and failing condition accurately', () => {
    expect(computeEeTokBonus('A', 'A')).toEqual({ bonusPoints: 3, isFailingCondition: false });
    expect(computeEeTokBonus('B', 'C')).toEqual({ bonusPoints: 2, isFailingCondition: false });
    expect(computeEeTokBonus('C', 'C')).toEqual({ bonusPoints: 1, isFailingCondition: false });
    expect(computeEeTokBonus('D', 'D')).toEqual({ bonusPoints: 0, isFailingCondition: false });
    expect(computeEeTokBonus('A', 'E')).toEqual({ bonusPoints: 0, isFailingCondition: true });
  });

  it('converts percentages to IB 1-7 scale', () => {
    expect(percentageToIbGrade(85)).toBe(7);
    expect(percentageToIbGrade(72)).toBe(6);
    expect(percentageToIbGrade(60)).toBe(5);
    expect(percentageToIbGrade(50)).toBe(4);
    expect(percentageToIbGrade(20)).toBe(1);
  });

  it('calculates total out of 45 across 6 subjects + core bonus', () => {
    const subjects = ['s1', 's2', 's3', 's4', 's5', 's6'].map((id, i) => makeSubject(id, i));
    const grades: GradeDto[] = [
      makeGrade('s1', { ibGrade: 7, isPredicted: true }),
      makeGrade('s2', { ibGrade: 7, isPredicted: true }),
      makeGrade('s3', { ibGrade: 6, isPredicted: true }),
      makeGrade('s4', { score: 82, maxScore: 100 }), // -> 7
      makeGrade('s5', { score: 75, maxScore: 100 }), // -> 6
      makeGrade('s6', { score: 65, maxScore: 100 }), // -> 5
    ];

    const summary = computeGradesSummary(subjects, grades, 'A', 'B', 38);
    expect(summary.enteredSubjectsCount).toBe(6);
    expect(summary.subjectPointsTotal).toBe(38);
    expect(summary.coreBonusPoints).toBe(3);
    expect(summary.predictedTotal).toBe(41);
  });

  it('handles fewer than 6 subjects cleanly and flags countedSubjectsWarning', () => {
    const subjects = ['s1', 's2', 's3', 's4'].map((id, i) => makeSubject(id, i));
    const grades = [
      makeGrade('s1', { ibGrade: 6 }),
      makeGrade('s2', { ibGrade: 5 }),
      makeGrade('s3', { ibGrade: 6 }),
      makeGrade('s4', { ibGrade: 7 }),
    ];
    const summary = computeGradesSummary(subjects, grades, 'B', 'B', 35);
    expect(summary.enteredSubjectsCount).toBe(4);
    expect(summary.countedSubjectsCount).toBe(4);
    expect(summary.countedSubjectsWarning).toBe(true);
    expect(summary.subjectPointsTotal).toBe(24);
    expect(summary.predictedTotal).toBe(26);
  });

  it('handles 0, 6, and 7 counted subjects and respects countsTowardTotal flag', () => {
    const empty = computeGradesSummary([], [], 'A', 'A', 38);
    expect(empty.countedSubjectsCount).toBe(0);
    expect(empty.countedSubjectsWarning).toBe(true);
    expect(empty.predictedTotal).toBe(3);

    // 7 subjects where s7 has countsTowardTotal = false -> warning false, only 6 counted
    const sixPlusOne = ['s1', 's2', 's3', 's4', 's5', 's6'].map((id, i) => makeSubject(id, i, true));
    sixPlusOne.push(makeSubject('s7', 6, false));
    const grades6Plus1 = sixPlusOne.map((s) => makeGrade(s.id, { ibGrade: 6 }));
    const res6 = computeGradesSummary(sixPlusOne, grades6Plus1, 'D', 'D', 36);
    expect(res6.countedSubjectsCount).toBe(6);
    expect(res6.countedSubjectsWarning).toBe(false);
    expect(res6.coreBonusPoints).toBe(0);
    expect(res6.predictedTotal).toBe(36);

    // 7 counted subjects -> sums all 7 and flags warning
    const seven = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'].map((id, i) =>
      makeSubject(id, i, true),
    );
    const grades7 = seven.map((s) => makeGrade(s.id, { ibGrade: 6 }));
    const res7 = computeGradesSummary(seven, grades7, 'A', 'B', 40);
    expect(res7.countedSubjectsCount).toBe(7);
    expect(res7.countedSubjectsWarning).toBe(true);
    expect(res7.subjectPointsTotal).toBe(42);
    expect(res7.predictedTotal).toBe(45);
  });

  it('supports non-IB percentage and custom_max scales without IB warning', () => {
    const subjects = [makeSubject('s1', 0), makeSubject('s2', 1)];
    const grades = [
      makeGrade('s1', { score: 17, maxScore: 20 }),
      makeGrade('s2', { score: 80, maxScore: 100 }),
    ];

    const pctSummary = computeGradesSummary(subjects, grades, 'C', 'C', 40, {
      gradingScale: 'percentage',
      showIbTotal: false,
    });
    expect(pctSummary.showIbTotal).toBe(false);
    expect(pctSummary.countedSubjectsWarning).toBe(false);
    expect(pctSummary.subjects[0]?.convertedGrade).toBe(85);
    expect(pctSummary.subjects[1]?.convertedGrade).toBe(80);

    const customSummary = computeGradesSummary(subjects, grades, 'C', 'C', 40, {
      gradingScale: 'custom_max',
      customMaxGrade: 20,
      showIbTotal: false,
    });
    expect(customSummary.subjects[0]?.convertedGrade).toBe(17);
    expect(customSummary.subjects[1]?.convertedGrade).toBe(16);
  });
});
