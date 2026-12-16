import { randomUUID } from 'node:crypto';
import { powerMonitor } from 'electron';
import { computeDueNotifications } from '../../core/scheduler/computeDueNotifications';
import { getIsoDayOfWeek } from '../../core/timetable/weekAbCalculator';
import type { ReminderRecord } from '../../shared/types/dto';
import type { AppServices } from '../db/sqliteRepositories';
import type { RotatingLogger } from '../logger/rotatingLogger';
import type { NativeNotifier } from '../notifications/nativeNotifier';

export class SchedulerRunner {
  private timer: NodeJS.Timeout | null = null;
  private onResumeHandler: (() => void) | null = null;

  constructor(
    private readonly services: AppServices,
    private readonly notifier: NativeNotifier,
    private readonly logger: RotatingLogger,
  ) {}

  start(): void {
    this.tick();
    this.timer = setInterval(() => this.tick(), 30_000);
    this.onResumeHandler = () => {
      this.logger.info('scheduler', 'System resumed from sleep; running catch-up tick');
      this.tick();
    };
    powerMonitor.on('resume', this.onResumeHandler);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.onResumeHandler) {
      powerMonitor.removeListener('resume', this.onResumeHandler);
      this.onResumeHandler = null;
    }
  }

  tick(): void {
    try {
      const now = new Date();
      const nowUtcIso = now.toISOString();
      const localDateStr = this.services.clock.todayLocalDate();
      const localTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const settings = this.services.settings.getAll();

      this.ensureDailyAndClassReminders(localDateStr, nowUtcIso);

      const pendingReminders = this.services.reminders.listPendingAndSnoozed();
      const sentDedupeKeys = this.services.reminders.listSentDedupeKeys();

      const plan = computeDueNotifications({
        nowUtcIso,
        localDateStr,
        localTimeStr,
        catchUpWindowMinutes: 4320,
        pendingReminders,
        sentDedupeKeys,
        settings: settings.notifications,
      });

      for (const expiredId of plan.toExpireTooOld) {
        this.services.reminders.updateStatus(expiredId, 'dismissed', null, nowUtcIso);
      }

      for (const sup of plan.toSuppressQuietHours) {
        this.services.reminders.insertLog({
          id: randomUUID(),
          reminderId: sup.reminderId,
          dedupeKey: sup.dedupeKey,
          notificationType: sup.notificationType,
          sentAt: nowUtcIso,
          deliveryStatus: 'suppressed_quiet_hours',
          actionTaken: 'none',
        });
      }

      for (const item of plan.toDeliver) {
        const shown = this.notifier.showPlanned(item);
        const deliveryStatus = shown ? 'sent' : 'failed';
        for (const rId of item.reminderIds) {
          this.services.reminders.updateStatus(rId, 'sent', null, nowUtcIso);
          this.services.reminders.insertLog({
            id: randomUUID(),
            reminderId: rId,
            dedupeKey:
              item.kind === 'catchup_summary' ? `${item.dedupeKey}:${rId}` : item.dedupeKey,
            notificationType: item.notificationType,
            sentAt: nowUtcIso,
            deliveryStatus,
            actionTaken: 'none',
          });
        }
      }
    } catch (error) {
      this.logger.error(
        'scheduler',
        `Tick failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private ensureDailyAndClassReminders(localDateStr: string, nowIso: string): void {
    const settings = this.services.settings.getAll();
    if (!settings.notifications.masterEnabled) return;

    const existing = this.services.reminders.listPendingAndSnoozed();
    const sent = this.services.reminders.listSentDedupeKeys();

    const hasEntity = (entityType: ReminderRecord['entityType'], entityId: string): boolean =>
      existing.some((r) => r.entityType === entityType && r.entityId === entityId) ||
      [...sent].some((k) => k.startsWith(`${entityType}:${entityId}:`));

    // 1. Daily summary reminder for today
    if (settings.notifications.types.dailySummary) {
      const entityId = localDateStr;
      if (!hasEntity('daily_summary', entityId)) {
        const [hh, mm] = settings.notifications.dailySummaryTime.split(':').map(Number);
        const [y, m, d] = localDateStr.split('-').map(Number);
        const triggerLocal = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1, hh ?? 8, mm ?? 0, 0);
        const dash = this.services.today.getDashboard(localDateStr);
        this.services.reminders.replaceForEntity(
          'daily_summary',
          entityId,
          [
            {
              id: randomUUID(),
              triggerAt: triggerLocal.toISOString(),
              titleKey: 'notifications:dailySummary.title',
              bodyParamsJson: JSON.stringify({
                classes: dash.todayClasses.length,
                week: dash.weekType,
                tasks: dash.dueTodayTasks.length + dash.overdueTasks.length,
                exams: dash.upcomingExams.length,
              }),
            },
          ],
          nowIso,
        );
      }
    }

    // 2. Week A/B-aware class reminders for today
    if (settings.notifications.types.classes) {
      const dayOfWeek = getIsoDayOfWeek(localDateStr);
      const week = this.services.timetable.getWeek(localDateStr);
      const subjectMap = new Map(this.services.subjects.list(false).map((s) => [s.id, s]));
      const leadMins = settings.notifications.classReminderMinutes;

      for (const slot of week.slots.filter((s) => s.dayOfWeek === dayOfWeek)) {
        const entityId = `${slot.id}:${localDateStr}`;
        if (hasEntity('timetable_slot', entityId)) continue;
        const [hh, mm] = slot.startTime.split(':').map(Number);
        const [y, m, d] = localDateStr.split('-').map(Number);
        const classLocal = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1, hh ?? 8, mm ?? 0, 0);
        const triggerDate = new Date(classLocal.getTime() - leadMins * 60_000);
        if (triggerDate.getTime() < Date.now() - 10 * 60_000) continue;
        const subj = subjectMap.get(slot.subjectId);
        this.services.reminders.replaceForEntity(
          'timetable_slot',
          entityId,
          [
            {
              id: randomUUID(),
              triggerAt: triggerDate.toISOString(),
              titleKey: 'notifications:class.upcomingTitle',
              bodyParamsJson: JSON.stringify({
                subject: subj ? subj.name : slot.subjectId,
                time: slot.startTime,
                room: slot.roomOverride ?? subj?.room ?? '—',
              }),
            },
          ],
          nowIso,
        );
      }
    }
  }
}
