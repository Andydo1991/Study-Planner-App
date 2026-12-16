import { IB_CORE_BONUS_MATRIX } from '../../shared/constants/defaults';
import type {
  GradeDto,
  GradesSummaryDto,
  IbCoreGrade,
  SubjectDto,
  SubjectGradeSummaryDto,
} from '../../shared/types/dto';

/**
 * Converts a percentage (0..100+) into an IB 1..7 grade using standard DP boundary bands.
 */
export function percentageToIbGrade(percentage: number): number {
  if (percentage >= 80) return 7;
  if (percentage >= 70) return 6;
  if (percentage >= 60) return 5;
  if (percentage >= 50) return 4;
  if (percentage >= 40) return 3;
  if (percentage >= 30) return 2;
  return 1;
}

/**
 * Computes EE/TOK bonus points (0..3) and failing condition flag (`E` in EE or TOK).
 */
export function computeEeTokBonus(
  eeGrade: IbCoreGrade,
  tokGrade: IbCoreGrade,
): { bonusPoints: number; isFailingCondition: boolean } {
  const isFailingCondition = eeGrade === 'E' || tokGrade === 'E';
  const bonusPoints = IB_CORE_BONUS_MATRIX[eeGrade][tokGrade];
  return { bonusPoints, isFailingCondition };
}

/**
 * Summarizes one subject's grades: weighted average percentage and predicted IB 1..7 grade.
 * If one or more entries have `isPredicted === true` (or `assessmentType === 'predicted'`),
 * the most recent predicted entry sets `predictedIbGrade` directly when it has an `ibGrade`.
 */
export function summarizeSubjectGrades(
  subject: SubjectDto,
  entries: GradeDto[],
): SubjectGradeSummaryDto {
  let weightedPctSum = 0;
  let pctWeightSum = 0;
  let weightedIbSum = 0;
  let ibWeightSum = 0;

  for (const entry of entries) {
    const w = entry.weight > 0 ? entry.weight : 1;
    if (entry.score !== null && entry.maxScore !== null && entry.maxScore > 0) {
      const pct = (entry.score / entry.maxScore) * 100;
      weightedPctSum += pct * w;
      pctWeightSum += w;
    }
    if (entry.ibGrade !== null) {
      weightedIbSum += entry.ibGrade * w;
      ibWeightSum += w;
    } else if (entry.score !== null && entry.maxScore !== null && entry.maxScore > 0) {
      const pct = (entry.score / entry.maxScore) * 100;
      weightedIbSum += percentageToIbGrade(pct) * w;
      ibWeightSum += w;
    }
  }

  const averagePercentage =
    pctWeightSum > 0 ? Math.round((weightedPctSum / pctWeightSum) * 10) / 10 : null;

  const explicitPredicted = [...entries]
    .filter((e) => (e.isPredicted || e.assessmentType === 'predicted') && e.ibGrade !== null)
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];

  let predictedIbGrade: number | null = null;
  if (explicitPredicted && explicitPredicted.ibGrade !== null) {
    predictedIbGrade = explicitPredicted.ibGrade;
  } else if (ibWeightSum > 0) {
    const raw = Math.round(weightedIbSum / ibWeightSum);
    predictedIbGrade = Math.min(7, Math.max(1, raw));
  }

  return {
    subject,
    entries,
    averagePercentage,
    predictedIbGrade,
  };
}

/**
 * Computes the complete IB Diploma 45-point predicted summary across active subjects (up to 6)
 * plus the EE/TOK bonus matrix (`0..3`).
 */
export function computeGradesSummary(
  subjects: SubjectDto[],
  allGrades: GradeDto[],
  eeGrade: IbCoreGrade,
  tokGrade: IbCoreGrade,
  targetTotal: number,
): GradesSummaryDto {
  const activeSubjects = subjects
    .filter((s) => s.archivedAt === null)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const gradesBySubject = new Map<string, GradeDto[]>();
  for (const g of allGrades) {
    const list = gradesBySubject.get(g.subjectId) ?? [];
    list.push(g);
    gradesBySubject.set(g.subjectId, list);
  }

  const subjectSummaries = activeSubjects.map((subject) =>
    summarizeSubjectGrades(subject, gradesBySubject.get(subject.id) ?? []),
  );

  // Diploma score counts up to 6 active subjects with a predicted grade.
  const counted = subjectSummaries.filter((s) => s.predictedIbGrade !== null).slice(0, 6);

  const subjectPointsTotal = counted.reduce((acc, s) => acc + (s.predictedIbGrade ?? 0), 0);
  const { bonusPoints, isFailingCondition } = computeEeTokBonus(eeGrade, tokGrade);
  const predictedTotal = subjectPointsTotal + bonusPoints;

  return {
    subjects: subjectSummaries,
    subjectPointsTotal,
    enteredSubjectsCount: counted.length,
    eeGrade,
    tokGrade,
    coreBonusPoints: bonusPoints,
    isCoreFailingCondition: isFailingCondition,
    predictedTotal,
    targetTotal,
  };
}
