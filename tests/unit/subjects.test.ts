import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openDatabase } from '../../src/main/db/connection';
import { runMigrations } from '../../src/main/db/migrator';
import { createAppServices } from '../../src/main/db/sqliteRepositories';

async function setupSubjectsEnv() {
  const db = openDatabase(':memory:');
  await runMigrations(db, resolve('migrations'));
  const services = createAppServices(db, {
    nowIso: () => '2026-12-16T10:00:00.000Z',
    todayLocalDate: () => '2026-12-16',
  });
  return { db, services };
}

describe('SubjectService & SQLite SubjectRepository', () => {
  it('creates, edits, validates duplicates/shortName/color, and reorders subjects', async () => {
    const { db, services } = await setupSubjectsEnv();
    try {
      const missingName = services.subjects.upsert({ name: '   ' });
      expect(missingName.ok).toBe(false);
      if (!missingName.ok) expect(missingName.error.messageKey).toBe('errors:subjects.nameRequired');

      const longShort = services.subjects.upsert({ name: 'Philosophy', shortName: 'TOOLONG' });
      expect(longShort.ok).toBe(false);
      if (!longShort.ok) expect(longShort.error.messageKey).toBe('errors:subjects.shortNameTooLong');

      const badColor = services.subjects.upsert({ name: 'Philosophy', color: 'not-a-hex' });
      expect(badColor.ok).toBe(false);
      if (!badColor.ok) expect(badColor.error.messageKey).toBe('errors:subjects.invalidColor');

      const first = services.subjects.upsert({
        name: 'Linear Algebra',
        shortName: 'LIN',
        level: 'HL',
        color: '#2563eb',
        ibGroup: '5',
        countsTowardTotal: true,
        teacher: 'Dr. Nguyen',
        room: 'B204',
      });
      const second = services.subjects.upsert({
        name: 'World Literature',
        shortName: 'WLIT',
        level: 'SL',
        color: '#7c3aed',
      });
      expect(first.ok && second.ok).toBe(true);
      if (!first.ok || !second.ok) return;

      // Case-insensitive duplicate rejection on active subjects
      const dup = services.subjects.upsert({ name: 'linear algebra' });
      expect(dup.ok).toBe(false);
      if (!dup.ok) expect(dup.error.code).toBe('CONFLICT');

      // Editing same ID with different casing is allowed
      const updated = services.subjects.upsert({
        id: first.data.id,
        name: 'Linear Algebra II',
        shortName: 'LIN2',
        color: '#0d9488',
      });
      expect(updated.ok).toBe(true);
      if (updated.ok) {
        expect(updated.data.name).toBe('Linear Algebra II');
        expect(updated.data.color).toBe('#0d9488');
      }

      // Reorder second before first
      const reordered = services.subjects.reorder([second.data.id, first.data.id]);
      expect(reordered.ok).toBe(true);
      const list = services.subjects.list();
      expect(list.map((s) => s.id)).toEqual([second.data.id, first.data.id]);
      expect(list[0]?.sortOrder).toBe(0);
      expect(list[1]?.sortOrder).toBe(1);
    } finally {
      db.close();
    }
  });

  it('archives/restores subjects, reports linked counts, and deletes permanently cleanly', async () => {
    const { db, services } = await setupSubjectsEnv();
    try {
      const subRes = services.subjects.upsert({
        name: 'Marine Science',
        shortName: 'MAR',
        level: 'SL',
        color: '#0284c7',
      });
      expect(subRes.ok).toBe(true);
      if (!subRes.ok) return;
      const subId = subRes.data.id;

      // Link one record in every linked table
      services.timetable.upsertSlot({
        subjectId: subId,
        weekType: 'BOTH',
        dayOfWeek: 1,
        periodIndex: 1,
        startTime: '08:00',
        endTime: '08:50',
      });
      services.tasks.upsert({ subjectId: subId, title: 'Field Notes' });
      services.exams.upsert({
        subjectId: subId,
        title: 'Midterm',
        examAt: '2026-12-20T09:00:00.000Z',
        durationMinutes: 60,
      });
      services.grades.upsert({
        subjectId: subId,
        title: 'Quiz 1',
        assessmentType: 'test',
        ibGrade: 6,
      });
      services.ibCore.upsertCoreItem({ category: 'IA', subjectId: subId, title: 'Coral Lab' });
      services.focus.logSession({
        taskId: null,
        subjectId: subId,
        mode: 'work',
        plannedMinutes: 25,
        actualMinutes: 25,
        startedAt: '2026-12-16T08:00:00.000Z',
        endedAt: '2026-12-16T08:25:00.000Z',
        status: 'completed',
      });

      // Archiving hides from active list, keeps history, and allows reusing the name if desired
      services.subjects.setArchived(subId, true);
      expect(services.subjects.list(false)).toHaveLength(0);
      expect(services.subjects.list(true)).toHaveLength(1);

      services.subjects.setArchived(subId, false);
      expect(services.subjects.list(false)).toHaveLength(1);

      const countsRes = services.subjects.getLinkedCounts(subId);
      expect(countsRes.ok).toBe(true);
      if (countsRes.ok) {
        expect(countsRes.data).toEqual({
          tasks: 1,
          exams: 1,
          grades: 1,
          timetableSlots: 1,
          ibCoreItems: 1,
          focusSessions: 1,
          total: 6,
        });
      }

      const delRes = services.subjects.deletePermanent(subId);
      expect(delRes.ok).toBe(true);
      expect(services.subjects.list(true)).toHaveLength(0);
      expect(services.tasks.list({ status: 'all' })).toHaveLength(0);
      expect(services.exams.list(true)).toHaveLength(0);
      expect(services.focus.listHistory()).toHaveLength(1);
      expect(services.focus.listHistory()[0]?.subjectId).toBeNull();
    } finally {
      db.close();
    }
  });
});
