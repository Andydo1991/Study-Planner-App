import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openDatabase } from '../../src/main/db/connection';
import { runMigrations } from '../../src/main/db/migrator';
import { createAppServices } from '../../src/main/db/sqliteRepositories';

async function setupSeedEnv() {
  const db = openDatabase(':memory:');
  await runMigrations(db, resolve('migrations'));
  const services = createAppServices(db, {
    nowIso: () => '2026-12-16T10:00:00.000Z',
    todayLocalDate: () => '2026-12-16',
  });
  return { db, services };
}

describe('SeedService generic sample data & clean removal', () => {
  it('generates sample data from user subjects without inventing hardcoded subjects', async () => {
    const { db, services } = await setupSeedEnv();
    try {
      const s1 = services.subjects.upsert({ name: 'Astrophysics', shortName: 'ASTR', color: '#2563eb' });
      const s2 = services.subjects.upsert({ name: 'Robotics', shortName: 'ROBO', color: '#16a34a' });
      expect(s1.ok && s2.ok).toBe(true);
      if (!s1.ok || !s2.ok) return;

      // Create real user records first
      const realTask = services.tasks.upsert({ subjectId: s1.data.id, title: 'Real Telescope Homework' });
      const realGrade = services.grades.upsert({
        subjectId: s1.data.id,
        title: 'Real Exam 1',
        assessmentType: 'mock',
        ibGrade: 7,
      });
      expect(realTask.ok && realGrade.ok).toBe(true);

      services.seed.seedSampleData('en', false);

      // Should still have ONLY the 2 user subjects (never hardcoded subjects)
      const subjects = services.subjects.list();
      expect(subjects).toHaveLength(2);
      expect(subjects.map((s) => s.name)).toEqual(['Astrophysics', 'Robotics']);
      expect(services.seed.hasSampleData()).toBe(true);

      // Sample tasks/exams/grades were created linked to user subjects
      const allTasks = services.tasks.list({ status: 'all' });
      expect(allTasks.length).toBeGreaterThan(1);

      // Removing sample data preserves real user subjects, tasks, and grades
      services.seed.removeSampleData();
      expect(services.seed.hasSampleData()).toBe(false);
      expect(services.subjects.list()).toHaveLength(2);
      expect(services.tasks.list({ status: 'all' }).map((t) => t.title)).toEqual([
        'Real Telescope Homework',
      ]);
      expect(services.grades.getSummary().subjects[0]?.entries.map((g) => g.title)).toEqual([
        'Real Exam 1',
      ]);
    } finally {
      db.close();
    }
  });

  it('creates generic sample subjects when 0 subjects exist and removes them cleanly', async () => {
    const { db, services } = await setupSeedEnv();
    try {
      services.seed.seedSampleData('zh-CN', false);
      const subjects = services.subjects.list();
      expect(subjects).toHaveLength(3);
      expect(subjects.every((s) => s.isSample)).toBe(true);
      expect(services.seed.hasSampleData()).toBe(true);

      services.seed.removeSampleData();
      expect(services.seed.hasSampleData()).toBe(false);
      expect(services.subjects.list()).toHaveLength(0);
      expect(services.tasks.list({ status: 'all' })).toHaveLength(0);
      expect(services.exams.list(true)).toHaveLength(0);
    } finally {
      db.close();
    }
  });
});
