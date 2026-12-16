import type {
  AppScreen,
  AppSettings,
  ReminderEntityType,
  ReminderRecord,
} from '../../shared/types/dto';

export interface ComputeRemindersInput {
  nowUtcIso: string;
  localDateStr: string;
  localTimeStr: string;
  catchUpWindowMinutes: number;
  pendingReminders: ReminderRecord[];
  sentDedupeKeys: Set<string>;
  settings: AppSettings['notifications'];
}

export interface PlannedNotification {
  kind: 'single' | 'catchup_summary';
  reminderIds: string[];
  dedupeKey: string;
  notificationType: ReminderEntityType | 'catchup_summary';
  titleKey: string;
  bodyKey: string;
  bodyParams: Record<string, string | number>;
  route: AppScreen;
  entityId?: string;
}

export interface ComputeRemindersOutput {
  toDeliver: PlannedNotification[];
  toSuppressQuietHours: Array<{ reminderId: string; dedupeKey: string; notificationType: string }>;
  toExpireTooOld: string[];
}

function timeStrToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  return Number(hStr ?? 0) * 60 + Number(mStr ?? 0);
}

/**
 * Evaluates whether `localTimeStr` (`HH:mm`) falls within configured quiet hours.
 * Handles both overnight ranges (e.g., 22:00 -> 07:00) and same-day ranges (13:00 -> 14:00).
 */
export function isWithinQuietHours(
  localTimeStr: string,
  settings: Pick<
    AppSettings['notifications'],
    'quietHoursEnabled' | 'quietHoursStart' | 'quietHoursEnd'
  >,
): boolean {
  if (!settings.quietHoursEnabled) {
    return false;
  }
  const current = timeStrToMinutes(localTimeStr);
  const start = timeStrToMinutes(settings.quietHoursStart);
  const end = timeStrToMinutes(settings.quietHoursEnd);

  if (start === end) {
    return false;
  }
  if (start < end) {
    return current >= start && current < end;
  }
  // Overnight wrap (e.g. 22:00 to 07:00)
  return current >= start || current < end;
}

export function buildDedupeKey(reminder: ReminderRecord): string {
  const effectiveTrigger =
    reminder.status === 'snoozed' && reminder.snoozedUntil
      ? reminder.snoozedUntil
      : reminder.triggerAt;
  return `${reminder.entityType}:${reminder.entityId}:${effectiveTrigger}`;
}

function isTypeEnabled(
  entityType: ReminderEntityType,
  types: AppSettings['notifications']['types'],
): boolean {
  switch (entityType) {
    case 'task':
      return types.tasks;
    case 'exam':
      return types.exams;
    case 'timetable_slot':
      return types.classes;
    case 'ib_milestone':
      return types.ibMilestones;
    case 'daily_summary':
      return types.dailySummary;
    case 'focus_session':
      return types.focusEnd;
  }
}

function routeForEntityType(entityType: ReminderEntityType): AppScreen {
  switch (entityType) {
    case 'task':
      return 'homework';
    case 'exam':
      return 'exams';
    case 'timetable_slot':
      return 'timetable';
    case 'ib_milestone':
      return 'ib-tracker';
    case 'focus_session':
      return 'focus';
    case 'daily_summary':
      return 'today';
  }
}

function safeParseParams(jsonStr: string): Record<string, string | number> {
  try {
    const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
    const clean: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' || typeof v === 'number') {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

/**
 * Pure reminder computation function. Evaluates persisted reminders against `nowUtcIso`,
 * respects quiet hours and deduplication, expires stale items past `catchUpWindowMinutes`,
 * and groups multiple missed (>5m old) reminders into ONE catch-up summary notification.
 */
export function computeDueNotifications(input: ComputeRemindersInput): ComputeRemindersOutput {
  if (!input.settings.masterEnabled) {
    return { toDeliver: [], toSuppressQuietHours: [], toExpireTooOld: [] };
  }

  const nowMs = Date.parse(input.nowUtcIso);
  const due: Array<{ reminder: ReminderRecord; ageMinutes: number; dedupeKey: string }> = [];
  const toExpireTooOld: string[] = [];

  for (const reminder of input.pendingReminders) {
    if (reminder.status !== 'pending' && reminder.status !== 'snoozed') {
      continue;
    }
    if (!isTypeEnabled(reminder.entityType, input.settings.types)) {
      continue;
    }

    const effectiveTrigger =
      reminder.status === 'snoozed' && reminder.snoozedUntil
        ? reminder.snoozedUntil
        : reminder.triggerAt;
    const triggerMs = Date.parse(effectiveTrigger);
    if (Number.isNaN(triggerMs) || triggerMs > nowMs) {
      continue;
    }

    const dedupeKey = buildDedupeKey(reminder);
    if (input.sentDedupeKeys.has(dedupeKey)) {
      continue;
    }

    const ageMinutes = (nowMs - triggerMs) / 60_000;
    if (ageMinutes > input.catchUpWindowMinutes) {
      toExpireTooOld.push(reminder.id);
      continue;
    }

    due.push({ reminder, ageMinutes, dedupeKey });
  }

  if (due.length === 0) {
    return { toDeliver: [], toSuppressQuietHours: [], toExpireTooOld };
  }

  if (isWithinQuietHours(input.localTimeStr, input.settings)) {
    return {
      toDeliver: [],
      toSuppressQuietHours: due.map((d) => ({
        reminderId: d.reminder.id,
        dedupeKey: d.dedupeKey,
        notificationType: d.reminder.entityType,
      })),
      toExpireTooOld,
    };
  }

  const staleDue = due.filter((d) => d.ageMinutes > 5);
  const freshDue = due.filter((d) => d.ageMinutes <= 5);
  const toDeliver: PlannedNotification[] = [];

  const toSingle = (d: { reminder: ReminderRecord; dedupeKey: string }): PlannedNotification => ({
    kind: 'single',
    reminderIds: [d.reminder.id],
    dedupeKey: d.dedupeKey,
    notificationType: d.reminder.entityType,
    titleKey: d.reminder.titleKey,
    bodyKey: `${d.reminder.titleKey}Body`,
    bodyParams: safeParseParams(d.reminder.bodyParamsJson),
    route: routeForEntityType(d.reminder.entityType),
    entityId: d.reminder.entityId,
  });

  if (staleDue.length > 1) {
    toDeliver.push({
      kind: 'catchup_summary',
      reminderIds: staleDue.map((d) => d.reminder.id),
      dedupeKey: `catchup:${input.localDateStr}:${staleDue.map((d) => d.reminder.id).join(',')}`,
      notificationType: 'catchup_summary',
      titleKey: 'notifications:catchUp.title',
      bodyKey: 'notifications:catchUp.summary',
      bodyParams: { count: staleDue.length },
      route: 'today',
    });
  } else {
    for (const d of staleDue) {
      toDeliver.push(toSingle(d));
    }
  }

  for (const d of freshDue) {
    toDeliver.push(toSingle(d));
  }

  return { toDeliver, toSuppressQuietHours: [], toExpireTooOld };
}
