import type {
  CasLogDto,
  CasStrand,
  CasSummaryDto,
  IbCategory,
  IbCoreItemWithMilestonesDto,
  IbMilestoneDto,
} from '../../shared/types/dto';
import { err, ok, type Result } from '../../shared/types/common';
import type {
  Clock,
  IbCoreRepository,
  IdGenerator,
  ReminderRepository,
  UpsertCasLogData,
  UpsertIbCoreItemData,
  UpsertIbMilestoneData,
} from '../types/repositories';
import type { SettingsService } from './settingsService';

export class IbCoreService {
  constructor(
    private readonly repo: IbCoreRepository,
    private readonly reminders: ReminderRepository,
    private readonly settingsService: SettingsService,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  listCoreItems(category?: IbCategory): IbCoreItemWithMilestonesDto[] {
    return this.repo.listCoreItems(category);
  }

  upsertCoreItem(input: UpsertIbCoreItemData): Result<IbCoreItemWithMilestonesDto> {
    if (!input.title.trim()) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const id = input.id ?? this.ids.nextId();
    const item = this.repo.upsertCoreItem({
      ...input,
      id,
      title: input.title.trim(),
      nowIso: this.clock.nowIso(),
    });
    return ok(item);
  }

  upsertMilestone(input: UpsertIbMilestoneData): Result<IbMilestoneDto> {
    if (!input.title.trim()) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const parent = this.repo.findCoreItemById(input.ibCoreItemId);
    if (!parent) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    const nowIso = this.clock.nowIso();
    const id = input.id ?? this.ids.nextId();
    const milestone = this.repo.upsertMilestone({
      ...input,
      id,
      title: input.title.trim(),
      nowIso,
    });
    this.syncMilestoneReminders(milestone, nowIso);
    return ok(milestone);
  }

  listCasLogs(): CasSummaryDto {
    const logs = this.repo.listCasLogs();
    const totalsByStrand: Record<CasStrand, number> = {
      creativity: 0,
      activity: 0,
      service: 0,
    };
    for (const log of logs) {
      totalsByStrand[log.strand] += log.hours;
    }
    const totalHours = totalsByStrand.creativity + totalsByStrand.activity + totalsByStrand.service;
    return { logs, totalsByStrand, totalHours };
  }

  upsertCasLog(input: UpsertCasLogData): Result<CasLogDto> {
    if (!input.title.trim() || input.hours <= 0) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const id = input.id ?? this.ids.nextId();
    const saved = this.repo.upsertCasLog({
      ...input,
      id,
      title: input.title.trim(),
      nowIso: this.clock.nowIso(),
    });
    return ok(saved);
  }

  deleteCasLog(id: string): Result<void> {
    const existing = this.repo.findCasLogById(id);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    this.repo.deleteCasLog(id);
    return ok(undefined);
  }

  private syncMilestoneReminders(milestone: IbMilestoneDto, nowIso: string): void {
    if (milestone.isCompleted || !milestone.dueAt) {
      this.reminders.cancelForEntity('ib_milestone', milestone.id, nowIso);
      return;
    }
    const dueMs = Date.parse(milestone.dueAt);
    if (Number.isNaN(dueMs)) {
      return;
    }
    const settings = this.settingsService.getAll();
    const items = settings.notifications.taskLeadMinutes
      .map((mins) => ({
        id: this.ids.nextId(),
        triggerAt: new Date(dueMs - mins * 60_000).toISOString(),
        titleKey: 'notifications:ibMilestone.upcomingTitle',
        bodyParamsJson: JSON.stringify({ title: milestone.title, minutes: mins }),
      }))
      .filter((item) => Date.parse(item.triggerAt) >= Date.parse(nowIso) - 60_000);
    this.reminders.replaceForEntity('ib_milestone', milestone.id, items, nowIso);
  }
}
