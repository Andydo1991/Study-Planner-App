import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openDatabase, runQuickCheck } from '../../src/main/db/connection';
import { runMigrations } from '../../src/main/db/migrator';
import { createAppServices } from '../../src/main/db/sqliteRepositories';

describe('SQLite migrations & seed data', () => {
  it('applies migrations idempotently and passes quick_check', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp-mig-'));
    const dbPath = join(dir, 'test.db');
    const db = openDatabase(dbPath);
    try {
      const first = await runMigrations(db, resolve('migrations'), join(dir, 'backups'));
      expect(first).toEqual([1, 2, 3, 4]);
      expect(runQuickCheck(db)).toBe(true);

      const second = await runMigrations(db, resolve('migrations'), join(dir, 'backups'));
      expect(second).toEqual([]);

      const fk = db.pragma('foreign_keys', { simple: true });
      expect(fk).toBe(1);
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('seeds generic sample data when no subjects exist and computes dashboard & grades', async () => {
    const db = openDatabase(':memory:');
    try {
      await runMigrations(db, resolve('migrations'));
      const services = createAppServices(db, {
        nowIso: () => '2026-12-16T10:00:00.000Z',
        todayLocalDate: () => '2026-12-16',
      });

      services.seed.seedSampleData('vi', false);
      const subjects = services.subjects.list();
      expect(subjects).toHaveLength(3);
      expect(subjects.every((s) => s.isSample)).toBe(true);

      const summary = services.grades.getSummary();
      expect(summary.enteredSubjectsCount).toBe(3);
      expect(summary.predictedTotal).toBeGreaterThan(15);

      const cas = services.ibCore.listCasLogs();
      expect(cas.totalsByStrand.service).toBe(2);
    } finally {
      db.close();
    }
  });

  it('migrates a v1 database with legacy fixed subjects and preserves all linked data', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp-v1-mig-'));
    const migV1Dir = join(dir, 'v1');
    const migAllDir = resolve('migrations');
    const dbPath = join(dir, 'legacy.db');
    const { mkdirSync, copyFileSync } = await import('node:fs');
    mkdirSync(migV1Dir, { recursive: true });
    copyFileSync(join(migAllDir, '0001_initial.sql'), join(migV1Dir, '0001_initial.sql'));

    const db = openDatabase(dbPath);
    try {
      const step1 = await runMigrations(db, migV1Dir);
      expect(step1).toEqual([1]);

      const now = '2026-10-01T08:00:00.000Z';
      db.prepare(
        `INSERT INTO subjects (id, name, short_code, level, color_token, teacher, room, sort_order, archived_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run('sub-1', 'Mathematics AA', 'MATH', 'HL', 'subject-blue', 'Mr. Lee', 'A1', 0, null, now, now);
      db.prepare(
        `INSERT INTO subjects (id, name, short_code, level, color_token, teacher, room, sort_order, archived_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run('sub-2', 'Biology', 'BIO', 'SL', 'subject-teal', null, null, 1, null, now, now);

      db.prepare(
        `INSERT INTO tasks (id, subject_id, title, status, priority, source, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run('task-1', 'sub-1', 'Calculus Sheet', 'pending', 'high', 'manual', now, now);
      db.prepare(
        `INSERT INTO grades (id, subject_id, title, assessment_type, ib_grade, weight, is_predicted, recorded_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run('grade-1', 'sub-1', 'Mock 1', 'mock', 6, 1, 1, now, now, now);
      db.prepare(
        `INSERT INTO timetable_slots (id, subject_id, week_type, day_of_week, period_index, start_time, end_time, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run('slot-1', 'sub-2', 'A', 1, 1, '08:30', '09:20', now, now);

      const step2 = await runMigrations(db, migAllDir, join(dir, 'backups'));
      expect(step2).toEqual([2, 3, 4]);
      expect(runQuickCheck(db)).toBe(true);
      expect(db.pragma('foreign_key_check')).toEqual([]);

      const services = createAppServices(db);
      const installedPrograms = services.programs.listInstalled(false);
      expect(installedPrograms.some((p) => p.id === 'ib-dp')).toBe(true);

      const subjects = services.subjects.list();
      expect(subjects).toHaveLength(2);
      expect(subjects[0]).toMatchObject({
        id: 'sub-1',
        name: 'Mathematics AA',
        shortName: 'MATH',
        level: 'HL',
        color: '#2563eb',
        countsTowardTotal: true,
        isSample: false,
        programId: 'ib-dp',
      });
      expect(subjects[1]?.color).toBe('#0d9488');
      expect(services.tasks.list({ status: 'all' })[0]?.subjectId).toBe('sub-1');
      expect(services.grades.getSummary().subjects[0]?.predictedIbGrade).toBe(6);
      services.settings.update({
        timetable: {
          ...services.settings.getAll().timetable,
          weekAbStartDate: '2026-10-05',
          weekAbStartType: 'A',
        },
      });
      expect(services.timetable.getWeek('2026-10-05').slots).toHaveLength(1);
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  });
});
