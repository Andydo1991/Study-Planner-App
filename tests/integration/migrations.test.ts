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
      expect(first).toEqual([1, 2]);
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
});
