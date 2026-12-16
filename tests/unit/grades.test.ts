import { describe, expect, it } from 'vitest';
import {
  computeEeTokBonus,
  computeGradesSummary,
  percentageToIbGrade,
} from '../../src/core/grades/gradeCalculator';
import type { GradeDto, SubjectDto } from '../../src/shared/types/dto';

function makeSubject(id: string, sortOrder: number): SubjectDto {
  return {
    id,
    name: `Subject ${id}`,
    shortName: id.toUpperCase(),
    level: 'HL',
    ibGroup: 'NONE',
    countsTowardTotal: true,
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

  it('handles fewer than 6 subjects cleanly', () => {
    const subjects = ['s1', 's2'].map((id, i) => makeSubject(id, i));
    const grades = [makeGrade('s1', { ibGrade: 6 }), makeGrade('s2', { ibGrade: 5 })];
    const summary = computeGradesSummary(subjects, grades, 'B', 'B', 35);
    expect(summary.enteredSubjectsCount).toBe(2);
    expect(summary.subjectPointsTotal).toBe(11);
    expect(summary.predictedTotal).toBe(13);
  });
});
