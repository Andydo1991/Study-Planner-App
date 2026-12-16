import type { GradeDto, GradesSummaryDto, IbCoreGrade } from '../../shared/types/dto';
import type { ProgramGradesSummaryDto } from '../../shared/types/programs';
import { err, ok, type Result } from '../../shared/types/common';
import { computeGradesSummary } from '../grades/gradeCalculator';
import { computeMultiProgramGradesSummary } from '../programs/calculators';
import type {
  Clock,
  GradeRepository,
  IdGenerator,
  ProgramRepository,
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
    private readonly programRepo?: ProgramRepository,
  ) {}

  getSummary(): GradesSummaryDto {
    const allSubjects = this.subjectRepo.list(false);
    const grades = this.gradeRepo.listAll();
    const settings = this.settingsService.getAll();
    let subjects = allSubjects;
    if (this.programRepo) {
      const programs = this.programRepo.listPrograms(false);
      if (programs.length > 0) {
        const ibIds = new Set(
          programs
            .filter((p) => p.presetId === 'ib-dp' || p.definition.defaultScaleId === 'ib-1-7')
            .map((p) => p.id),
        );
        if (ibIds.size > 0) {
          subjects = allSubjects.filter((s) => !s.programId || ibIds.has(s.programId));
        }
      }
    }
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

  getMultiSummary(): ProgramGradesSummaryDto[] {
    if (!this.programRepo) return [];
    const programs = this.programRepo.listPrograms(false);
    const subjects = this.subjectRepo.list(false);
    const grades = this.gradeRepo.listAll();
    const terms = this.programRepo.listTerms();
    const targets = this.programRepo.listTargets();
    const settings = this.settingsService.getAll();
    return computeMultiProgramGradesSummary(
      programs,
      subjects,
      grades,
      terms,
      targets,
      settings,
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
