import { IB_CORE_BONUS_MATRIX } from '../../shared/constants/defaults';
import type {
  GradeDto,
  GradesSummaryDto,
  GradingScale,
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
 * Summarizes one subject's grades across IB 1..7, percentage, or custom-max grading scales.
 */
export function summarizeSubjectGrades(
  subject: SubjectDto,
  entries: GradeDto[],
  gradingScale: GradingScale = 'ib_1_7',
  customMaxGrade = 100,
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

  let convertedGrade: number | null = null;
  if (gradingScale === 'ib_1_7') {
    convertedGrade = predictedIbGrade;
  } else if (gradingScale === 'percentage') {
    convertedGrade =
      averagePercentage !== null
        ? averagePercentage
        : predictedIbGrade !== null
          ? Math.round((predictedIbGrade / 7) * 1000) / 10
          : null;
  } else {
    const pct =
      averagePercentage !== null
        ? averagePercentage
        : predictedIbGrade !== null
          ? (predictedIbGrade / 7) * 100
          : null;
    convertedGrade = pct !== null ? Math.round((pct / 100) * customMaxGrade * 10) / 10 : null;
  }

  return {
    subject,
    entries,
    averagePercentage,
    predictedIbGrade,
    convertedGrade,
  };
}

export interface ComputeGradesSummaryOptions {
  gradingScale?: GradingScale;
  customMaxGrade?: number;
  showIbTotal?: boolean;
}

/**
 * Computes the grade summary across any number of user-defined subjects.
 * Subjects flagged `countsTowardTotal === true` contribute to the IB total (plus EE/TOK bonus).
 * Sets `countedSubjectsWarning = true` when IB total is enabled and counted subjects !== 6.
 */
export function computeGradesSummary(
  subjects: SubjectDto[],
  allGrades: GradeDto[],
  eeGrade: IbCoreGrade,
  tokGrade: IbCoreGrade,
  targetTotal: number,
  options: ComputeGradesSummaryOptions = {},
): GradesSummaryDto {
  const gradingScale = options.gradingScale ?? 'ib_1_7';
  const customMaxGrade = options.customMaxGrade ?? 100;
  const showIbTotal = options.showIbTotal ?? true;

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
    summarizeSubjectGrades(
      subject,
      gradesBySubject.get(subject.id) ?? [],
      gradingScale,
      customMaxGrade,
    ),
  );

  const countedSubjects = subjectSummaries.filter((s) => s.subject.countsTowardTotal);
  const countedWithGrades = countedSubjects.filter((s) => s.predictedIbGrade !== null);

  const subjectPointsTotal = countedWithGrades.reduce(
    (acc, s) => acc + (s.predictedIbGrade ?? 0),
    0,
  );
  const { bonusPoints, isFailingCondition } = computeEeTokBonus(eeGrade, tokGrade);
  const predictedTotal = subjectPointsTotal + bonusPoints;
  const countedSubjectsCount = countedSubjects.length;
  const countedSubjectsWarning = showIbTotal && gradingScale === 'ib_1_7' && countedSubjectsCount !== 6;

  return {
    subjects: subjectSummaries,
    subjectPointsTotal,
    enteredSubjectsCount: countedWithGrades.length,
    countedSubjectsCount,
    countedSubjectsWarning,
    eeGrade,
    tokGrade,
    coreBonusPoints: bonusPoints,
    isCoreFailingCondition: isFailingCondition,
    predictedTotal,
    targetTotal,
    gradingScale,
    customMaxGrade,
    showIbTotal,
  };
}
