import type { GradeDto, GradesSummaryDto, IbCoreGrade } from '../../shared/types/dto';
import { err, ok, type Result } from '../../shared/types/common';
import { computeGradesSummary } from '../grades/gradeCalculator';
import type {
  Clock,
  GradeRepository,
  IdGenerator,
  SubjectRepository,
  UpsertGradeData,
} from '../types/repositories';
import type { SettingsService } from './settingsService';

export class GradeService {
  constructor(
    private readonly gradeRepo: GradeRepository,
    private readonly subjectRepo: SubjectRepository,
    private readonly settingsService: SettingsService,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  getSummary(): GradesSummaryDto {
    const subjects = this.subjectRepo.list(false);
    const grades = this.gradeRepo.listAll();
    const settings = this.settingsService.getAll();
    return computeGradesSummary(
      subjects,
      grades,
      settings.grades.eeGrade,
      settings.grades.tokGrade,
      settings.grades.targetTotal,
      {
        gradingScale: settings.grades.gradingScale,
        customMaxGrade: settings.grades.customMaxGrade,
        showIbTotal: settings.grades.showIbTotal,
      },
    );
  }

  upsert(input: UpsertGradeData): Result<GradeDto> {
    if (!input.title.trim()) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const hasScore = input.score !== undefined && input.score !== null;
    const hasIbGrade = input.ibGrade !== undefined && input.ibGrade !== null;
    if (!hasScore && !hasIbGrade) {
      return err('VALIDATION_ERROR', 'errors:grades.scoreOrIbRequired');
    }
    if (hasScore && (!input.maxScore || input.maxScore <= 0)) {
      return err('VALIDATION_ERROR', 'errors:grades.maxScoreRequired');
    }
    const nowIso = this.clock.nowIso();
    const id = input.id ?? this.ids.nextId();
    const saved = this.gradeRepo.upsert({
      ...input,
      id,
      title: input.title.trim(),
      recordedAt: input.recordedAt ?? nowIso,
      nowIso,
    });
    return ok(saved);
  }

  delete(id: string): Result<void> {
    const existing = this.gradeRepo.findById(id);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    this.gradeRepo.delete(id);
    return ok(undefined);
  }

  setCoreBonus(eeGrade: IbCoreGrade, tokGrade: IbCoreGrade): GradesSummaryDto {
    this.settingsService.setCoreBonusGrades(eeGrade, tokGrade);
    return this.getSummary();
  }
}
