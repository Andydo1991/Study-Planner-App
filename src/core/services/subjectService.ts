import type { SubjectDto } from '../../shared/types/dto';
import { err, ok, type Result } from '../../shared/types/common';
import type {
  Clock,
  IdGenerator,
  SubjectRepository,
  UpsertSubjectData,
} from '../types/repositories';

export class SubjectService {
  constructor(
    private readonly repo: SubjectRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  list(includeArchived = false): SubjectDto[] {
    return this.repo.list(includeArchived);
  }

  upsert(input: UpsertSubjectData): Result<SubjectDto> {
    if (!input.name.trim() || !input.shortCode.trim()) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const id = input.id ?? this.ids.nextId();
    const subject = this.repo.upsert({
      ...input,
      id,
      name: input.name.trim(),
      shortCode: input.shortCode.trim().toUpperCase(),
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
}
