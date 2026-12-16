import { describe, expect, it } from 'vitest';
import {
  buildDedupeKey,
  computeDueNotifications,
  isWithinQuietHours,
} from '../../src/core/scheduler/computeDueNotifications';
import { createDefaultSettings } from '../../src/shared/constants/defaults';
import type { ReminderRecord } from '../../src/shared/types/dto';

function makeReminder(
  id: string,
  triggerAt: string,
  overrides: Partial<ReminderRecord> = {},
): ReminderRecord {
  return {
    id,
    entityType: 'task',
    entityId: `ent-${id}`,
    triggerAt,
    titleKey: 'notifications:task.dueTitle',
    bodyParamsJson: JSON.stringify({ title: `Task ${id}` }),
    status: 'pending',
    snoozedUntil: null,
    createdAt: '2026-12-16T00:00:00.000Z',
    updatedAt: '2026-12-16T00:00:00.000Z',
    ...overrides,
  };
}

describe('computeDueNotifications', () => {
  const baseSettings = createDefaultSettings('2026-12-14').notifications;

  it('delivers single fresh reminder and blocks duplicate ticks via dedupeKey', () => {
    const r1 = makeReminder('r1', '2026-12-16T09:58:00.000Z');
    const first = computeDueNotifications({
      nowUtcIso: '2026-12-16T10:00:00.000Z',
      localDateStr: '2026-12-16',
      localTimeStr: '17:00',
      catchUpWindowMinutes: 4320,
      pendingReminders: [r1],
      sentDedupeKeys: new Set(),
      settings: baseSettings,
    });
    expect(first.toDeliver).toHaveLength(1);
    expect(first.toDeliver[0]?.kind).toBe('single');

    const sent = new Set([buildDedupeKey(r1)]);
    const second = computeDueNotifications({
      nowUtcIso: '2026-12-16T10:00:30.000Z',
      localDateStr: '2026-12-16',
      localTimeStr: '17:00',
      catchUpWindowMinutes: 4320,
      pendingReminders: [r1],
      sentDedupeKeys: sent,
      settings: baseSettings,
    });
    expect(second.toDeliver).toHaveLength(0);
  });

  it('groups multiple stale missed reminders into ONE catch-up summary', () => {
    const r1 = makeReminder('r1', '2026-12-16T07:00:00.000Z');
    const r2 = makeReminder('r2', '2026-12-16T08:00:00.000Z');
    const r3 = makeReminder('r3', '2026-12-16T09:00:00.000Z');

    const out = computeDueNotifications({
      nowUtcIso: '2026-12-16T10:00:00.000Z',
      localDateStr: '2026-12-16',
      localTimeStr: '17:00',
      catchUpWindowMinutes: 4320,
      pendingReminders: [r1, r2, r3],
      sentDedupeKeys: new Set(),
      settings: baseSettings,
    });

    expect(out.toDeliver).toHaveLength(1);
    expect(out.toDeliver[0]?.kind).toBe('catchup_summary');
    expect(out.toDeliver[0]?.reminderIds).toEqual(['r1', 'r2', 'r3']);
    expect(out.toDeliver[0]?.bodyParams['count']).toBe(3);
  });

  it('suppresses notifications during overnight and same-day quiet hours', () => {
    const overnight = {
      quietHoursEnabled: true,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    };
    expect(isWithinQuietHours('23:30', overnight)).toBe(true);
    expect(isWithinQuietHours('06:59', overnight)).toBe(true);
    expect(isWithinQuietHours('07:00', overnight)).toBe(false);
    expect(isWithinQuietHours('14:00', overnight)).toBe(false);

    const r1 = makeReminder('r1', '2026-12-16T22:59:00.000Z');
    const out = computeDueNotifications({
      nowUtcIso: '2026-12-16T23:00:00.000Z',
      localDateStr: '2026-12-16',
      localTimeStr: '23:00',
      catchUpWindowMinutes: 4320,
      pendingReminders: [r1],
      sentDedupeKeys: new Set(),
      settings: { ...baseSettings, ...overnight },
    });
    expect(out.toDeliver).toHaveLength(0);
    expect(out.toSuppressQuietHours).toHaveLength(1);
  });

  it('prevents duplicate delivery across DST fall-back repeated local times', () => {
    const classReminder = makeReminder('c1', '2026-11-01T05:30:00.000Z', {
      entityType: 'timetable_slot',
      entityId: 'slot-1:2026-11-01',
    });
    const dedupe = buildDedupeKey(classReminder);
    const out = computeDueNotifications({
      nowUtcIso: '2026-11-01T06:30:00.000Z',
      localDateStr: '2026-11-01',
      localTimeStr: '01:30',
      catchUpWindowMinutes: 4320,
      pendingReminders: [classReminder],
      sentDedupeKeys: new Set([dedupe]),
      settings: baseSettings,
    });
    expect(out.toDeliver).toHaveLength(0);
  });

  it('respects snooze until time and expires reminders older than catchUpWindow', () => {
    const snoozed = makeReminder('s1', '2026-12-16T08:00:00.000Z', {
      status: 'snoozed',
      snoozedUntil: '2026-12-16T10:15:00.000Z',
    });
    const tooOld = makeReminder('old1', '2026-12-10T08:00:00.000Z');

    const out = computeDueNotifications({
      nowUtcIso: '2026-12-16T10:00:00.000Z',
      localDateStr: '2026-12-16',
      localTimeStr: '17:00',
      catchUpWindowMinutes: 4320,
      pendingReminders: [snoozed, tooOld],
      sentDedupeKeys: new Set(),
      settings: baseSettings,
    });
    expect(out.toDeliver).toHaveLength(0);
    expect(out.toExpireTooOld).toEqual(['old1']);
  });
});
