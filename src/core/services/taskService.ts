import type { SubtaskDto, TaskStatus, TaskWithSubtasksDto } from '../../shared/types/dto';
import { err, ok, type Result } from '../../shared/types/common';
import type {
  Clock,
  IdGenerator,
  ReminderRepository,
  TaskFilter,
  TaskRepository,
  UpsertSubtaskData,
  UpsertTaskData,
} from '../types/repositories';
import type { SettingsService } from './settingsService';

export class TaskService {
  constructor(
    private readonly repo: TaskRepository,
    private readonly reminders: ReminderRepository,
    private readonly settingsService: SettingsService,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  list(filter: TaskFilter = {}): TaskWithSubtasksDto[] {
    return this.repo.list(filter);
  }

  upsert(input: UpsertTaskData): Result<TaskWithSubtasksDto> {
    if (!input.title.trim()) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const nowIso = this.clock.nowIso();
    const id = input.id ?? this.ids.nextId();
    const task = this.repo.upsert({
      ...input,
      id,
      title: input.title.trim(),
      nowIso,
    });
    this.syncTaskReminders(task, nowIso);
    return ok(task);
  }

  toggleStatus(id: string, status: TaskStatus): Result<TaskWithSubtasksDto> {
    const nowIso = this.clock.nowIso();
    const updated = this.repo.toggleStatus(id, status, nowIso);
    if (!updated) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    this.syncTaskReminders(updated, nowIso);
    return ok(updated);
  }

  delete(id: string): Result<void> {
    const existing = this.repo.findById(id);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    this.reminders.cancelForEntity('task', id, this.clock.nowIso());
    this.repo.delete(id);
    return ok(undefined);
  }

  upsertSubtask(input: UpsertSubtaskData): Result<SubtaskDto> {
    if (!input.title.trim()) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const parent = this.repo.findById(input.taskId);
    if (!parent) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    const id = input.id ?? this.ids.nextId();
    const subtask = this.repo.upsertSubtask({
      ...input,
      id,
      title: input.title.trim(),
      nowIso: this.clock.nowIso(),
    });
    return ok(subtask);
  }

  deleteSubtask(id: string): void {
    this.repo.deleteSubtask(id);
  }

  private syncTaskReminders(task: TaskWithSubtasksDto, nowIso: string): void {
    if (task.status === 'completed' || !task.dueAt) {
      this.reminders.cancelForEntity('task', task.id, nowIso);
      return;
    }
    const dueMs = Date.parse(task.dueAt);
    if (Number.isNaN(dueMs)) {
      this.reminders.cancelForEntity('task', task.id, nowIso);
      return;
    }
    const settings = this.settingsService.getAll();
    const leadMinutes = [...new Set([...settings.notifications.taskLeadMinutes, 0])];
    const items = leadMinutes
      .map((mins) => ({
        id: this.ids.nextId(),
        triggerAt: new Date(dueMs - mins * 60_000).toISOString(),
        titleKey: mins === 0 ? 'notifications:task.dueTitle' : 'notifications:task.upcomingTitle',
        bodyParamsJson: JSON.stringify({ title: task.title, minutes: mins }),
      }))
      .filter((item) => Date.parse(item.triggerAt) >= Date.parse(nowIso) - 60_000);

    this.reminders.replaceForEntity('task', task.id, items, nowIso);
  }
}
