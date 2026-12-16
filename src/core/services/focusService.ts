import type { FocusSessionDto } from '../../shared/types/dto';
import { err, ok, type Result } from '../../shared/types/common';
import type {
  Clock,
  FocusRepository,
  IdGenerator,
  LogFocusSessionData,
} from '../types/repositories';

export class FocusService {
  constructor(
    private readonly repo: FocusRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  logSession(input: LogFocusSessionData): Result<FocusSessionDto> {
    if (input.plannedMinutes <= 0 || input.actualMinutes < 0) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const saved = this.repo.insert({
      ...input,
      id: this.ids.nextId(),
      nowIso: this.clock.nowIso(),
    });
    return ok(saved);
  }

  listHistory(limit = 30, subjectId?: string): FocusSessionDto[] {
    return this.repo.list(limit, subjectId);
  }
}
