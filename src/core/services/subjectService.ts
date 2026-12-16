import { isValidHexColor, pickNextSubjectColor } from '../../shared/constants/subjectColors';
import { err, ok, type Result } from '../../shared/types/common';
import type { SubjectDto, SubjectLinkedCountsDto } from '../../shared/types/dto';
import type {
  Clock,
  IdGenerator,
  ProgramRepository,
  SubjectRepository,
  UpsertSubjectData,
} from '../types/repositories';
import type { SettingsService } from './settingsService';

export function deriveDefaultShortName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .map((w) => w[0] ?? '')
      .join('')
      .toUpperCase()
      .slice(0, 6);
  }
  return name.trim().slice(0, 4).toUpperCase();
}

export class SubjectService {
  constructor(
    private readonly repo: SubjectRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly programRepo?: ProgramRepository,
    private readonly settingsService?: SettingsService,
  ) {}

  list(includeArchived = false): SubjectDto[] {
    return this.repo.list(includeArchived);
  }

  upsert(input: UpsertSubjectData): Result<SubjectDto> {
    const cleanName = input.name.trim();
    if (!cleanName) {
      return err('VALIDATION_ERROR', 'errors:subjects.nameRequired');
    }

    const shortName = (input.shortName ?? '').trim();
    if (shortName.length > 6) {
      return err('VALIDATION_ERROR', 'errors:subjects.shortNameTooLong');
    }

    const active = this.repo.list(false);
    const duplicate = active.find(
      (s) => s.id !== input.id && s.name.trim().toLowerCase() === cleanName.toLowerCase(),
    );
    if (duplicate) {
      return err('CONFLICT', 'errors:subjects.duplicateName');
    }

    const existing = input.id ? this.repo.findById(input.id) : null;
    const color =
      input.color !== undefined
        ? input.color.trim().toLowerCase()
        : (existing?.color ?? pickNextSubjectColor(active.map((s) => s.color)));

    if (!isValidHexColor(color)) {
      return err('VALIDATION_ERROR', 'errors:subjects.invalidColor');
    }

    const id = input.id ?? this.ids.nextId();
    let programId = input.programId !== undefined ? input.programId : existing?.programId ?? null;
    if (programId === null && this.programRepo && this.settingsService) {
      const primaryId = this.settingsService.getAll().profile.primaryProgramId;
      if (this.programRepo.findProgramById(primaryId)) {
        programId = primaryId;
      }
    }
    const subject = this.repo.upsert({
      ...input,
      id,
      name: cleanName,
      shortName,
      level: input.level ?? existing?.level ?? 'NONE',
      color,
      ibGroup: input.ibGroup ?? existing?.ibGroup ?? 'NONE',
      countsTowardTotal: input.countsTowardTotal ?? existing?.countsTowardTotal ?? true,
      sortOrder: input.sortOrder ?? existing?.sortOrder ?? active.length,
      programId,
      scaleOverrideId: input.scaleOverrideId !== undefined ? input.scaleOverrideId : existing?.scaleOverrideId ?? null,
      creditWeight: input.creditWeight ?? existing?.creditWeight ?? 1,
      nowIso: this.clock.nowIso(),
    });
    return ok(subject);
  }

  setArchived(id: string, archived: boolean): Result<void> {
    const existing = this.repo.findById(id);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    const nowIso = this.clock.nowIso();
    this.repo.setArchived(id, archived ? nowIso : null, nowIso);
    return ok(undefined);
  }

  reorder(orderedIds: string[]): Result<void> {
    if (orderedIds.length === 0) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    this.repo.reorder(orderedIds, this.clock.nowIso());
    return ok(undefined);
  }

  getLinkedCounts(id: string): Result<SubjectLinkedCountsDto> {
    const existing = this.repo.findById(id);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    return ok(this.repo.getLinkedCounts(id));
  }

  deletePermanent(id: string): Result<void> {
    const existing = this.repo.findById(id);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    this.repo.deletePermanent(id);
    return ok(undefined);
  }
}
