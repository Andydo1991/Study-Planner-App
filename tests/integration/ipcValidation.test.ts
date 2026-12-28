import { describe, expect, it } from 'vitest';
import { validateIpcPayload } from '../../src/main/ipc/ipcHelpers';
import {
  PartialSettingsSchema,
  UpsertCasLogSchema,
  UpsertGradeSchema,
  UpsertTaskSchema,
  UpsertTimetableSlotSchema,
} from '../../src/shared/schemas/ipcSchemas';

describe('IPC Zod Validation', () => {
  it('accepts valid payloads and returns ok(data)', () => {
    const taskRes = validateIpcPayload(UpsertTaskSchema, {
      title: 'Finish IA Draft',
      priority: 'high',
      estimatedMinutes: 45,
    });
    expect(taskRes.ok).toBe(true);

    const casRes = validateIpcPayload(UpsertCasLogSchema, {
      strand: 'creativity',
      title: 'Debate Club',
      activityDate: '2026-12-16',
      hours: 2,
    });
    expect(casRes.ok).toBe(true);
  });

  it('rejects malformed payloads with VALIDATION_ERROR envelope', () => {
    const badTask = validateIpcPayload(UpsertTaskSchema, { title: '   ' });
    expect(badTask.ok).toBe(false);
    if (!badTask.ok) {
      expect(badTask.error.code).toBe('VALIDATION_ERROR');
      expect(badTask.error.messageKey).toBe('errors:validation.invalidInput');
      expect(badTask.error.details?.length).toBeGreaterThan(0);
    }

    const badGrade = validateIpcPayload(UpsertGradeSchema, {
      subjectId: 'sub-1',
      title: 'Quiz',
      assessmentType: 'test',
      ibGrade: 9,
    });
    expect(badGrade.ok).toBe(false);

    const badSlot = validateIpcPayload(UpsertTimetableSlotSchema, {
      subjectId: 'sub-1',
      weekType: 'C',
      dayOfWeek: 1,
      periodIndex: 1,
      startTime: '08:00',
      endTime: '09:00',
    });
    expect(badSlot.ok).toBe(false);

    const unknownSetting = validateIpcPayload(PartialSettingsSchema, {
      unknownSection: { foo: 1 },
    });
    expect(unknownSetting.ok).toBe(false);

    const validUpdates = validateIpcPayload(PartialSettingsSchema, {
      updates: {
        autoCheckEnabled: false,
        includePrereleases: true,
        dismissedVersion: '1.4.0',
        lastCheckedAt: '2026-12-28T13:00:00.000Z',
      },
    });
    expect(validUpdates.ok).toBe(true);

    const invalidUpdates = validateIpcPayload(PartialSettingsSchema, {
      updates: {
        autoCheckEnabled: 'yes',
      },
    });
    expect(invalidUpdates.ok).toBe(false);
  });
});
