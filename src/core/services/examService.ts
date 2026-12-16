import type { ExamRevisionItemDto, ExamWithChecklistDto } from '../../shared/types/dto';
import { err, ok, type Result } from '../../shared/types/common';
import type {
  Clock,
  ExamRepository,
  IdGenerator,
  ReminderRepository,
  UpsertExamData,
  UpsertRevisionItemData,
} from '../types/repositories';
import type { SettingsService } from './settingsService';

export class ExamService {
  constructor(
    private readonly repo: ExamRepository,
    private readonly reminders: ReminderRepository,
    private readonly settingsService: SettingsService,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  list(includeCompleted = true): ExamWithChecklistDto[] {
    return this.repo.list(includeCompleted);
  }

  upsert(input: UpsertExamData): Result<ExamWithChecklistDto> {
    if (!input.title.trim()) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const nowIso = this.clock.nowIso();
    const id = input.id ?? this.ids.nextId();
    const exam = this.repo.upsert({
      ...input,
      id,
      title: input.title.trim(),
      nowIso,
    });
    this.syncExamReminders(exam, nowIso);
    return ok(exam);
  }

  delete(id: string): Result<void> {
    const existing = this.repo.findById(id);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    this.reminders.cancelForEntity('exam', id, this.clock.nowIso());
    this.repo.delete(id);
    return ok(undefined);
  }

  upsertRevisionItem(input: UpsertRevisionItemData): Result<ExamRevisionItemDto> {
    if (!input.title.trim()) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const exam = this.repo.findById(input.examId);
    if (!exam) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    const id = input.id ?? this.ids.nextId();
    const item = this.repo.upsertRevisionItem({
      ...input,
      id,
      title: input.title.trim(),
      nowIso: this.clock.nowIso(),
    });
    return ok(item);
  }

  deleteRevisionItem(id: string): void {
    this.repo.deleteRevisionItem(id);
  }

  private syncExamReminders(exam: ExamWithChecklistDto, nowIso: string): void {
    if (exam.status === 'completed') {
      this.reminders.cancelForEntity('exam', exam.id, nowIso);
      return;
    }
    const examMs = Date.parse(exam.examAt);
    if (Number.isNaN(examMs)) {
      return;
    }
    const settings = this.settingsService.getAll();
    const items = settings.notifications.examLeadMinutes
      .map((mins) => ({
        id: this.ids.nextId(),
        triggerAt: new Date(examMs - mins * 60_000).toISOString(),
        titleKey: 'notifications:exam.upcomingTitle',
        bodyParamsJson: JSON.stringify({ title: exam.title, minutes: mins }),
      }))
      .filter((item) => Date.parse(item.triggerAt) >= Date.parse(nowIso) - 60_000);
    this.reminders.replaceForEntity('exam', exam.id, items, nowIso);
  }
}
