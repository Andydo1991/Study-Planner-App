import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listBackupFiles, runAutoBackupIfDue } from '../../src/main/db/backup';
import { openDatabase, runQuickCheck } from '../../src/main/db/connection';
import { runMigrations } from '../../src/main/db/migrator';
import { quarantineCorruptDb, restoreFromBackupFile } from '../../src/main/db/recovery';
import { createAppServices } from '../../src/main/db/sqliteRepositories';
import { ExportBundleSchema } from '../../src/shared/schemas/exportSchema';

describe('JSON export/import, auto-backup & corrupted-DB recovery', () => {
  it('round-trips full database through ExportBundleSchema and importBundle', async () => {
    const db = openDatabase(':memory:');
    await runMigrations(db, resolve('migrations'));
    const services = createAppServices(db, {
      nowIso: () => '2026-12-16T10:00:00.000Z',
      todayLocalDate: () => '2026-12-16',
    });

    services.seed.seedSampleData('en', false);
    const bundle = services.export.exportBundle('1.0.0-rc.1');
    const validated = ExportBundleSchema.safeParse(bundle);
    expect(validated.success).toBe(true);
    if (!validated.success) return;

    // Wipe and re-import
    db.exec('DELETE FROM subjects; DELETE FROM tasks; DELETE FROM exams;');
    expect(services.subjects.list()).toHaveLength(0);

    const impRes = services.export.importBundle(validated.data);
    expect(impRes.ok).toBe(true);
    expect(services.subjects.list()).toHaveLength(3);
    expect(services.tasks.list({ status: 'all' })).toHaveLength(3);
    db.close();
  });

  it('creates automatic rolling backups, quarantines corrupt DB, and restores cleanly', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp-rec-'));
    const dbPath = join(dir, 'study-planner.db');
    const backupsDir = join(dir, 'backups');

    try {
      const db = openDatabase(dbPath);
      await runMigrations(db, resolve('migrations'), backupsDir);
      const services = createAppServices(db);
      services.subjects.upsert({
        name: 'Economics',
        shortName: 'ECON',
        level: 'HL',
        color: '#16a34a',
      });

      const created = await runAutoBackupIfDue(db, backupsDir, 2);
      expect(created).not.toBeNull();
      expect(listBackupFiles(backupsDir)).toHaveLength(1);

      // Calling again within 24h skips creating a duplicate auto-backup
      const skipped = await runAutoBackupIfDue(db, backupsDir, 2);
      expect(skipped).toBeNull();
      db.close();

      // Corrupt the primary DB file intentionally
      writeFileSync(dbPath, 'NOT_A_VALID_SQLITE_HEADER_CORRUPTED', 'utf8');
      let isOk = true;
      try {
        const corruptDb = openDatabase(dbPath);
        isOk = runQuickCheck(corruptDb);
        corruptDb.close();
      } catch {
        isOk = false;
      }
      expect(isOk).toBe(false);

      const quarantined = quarantineCorruptDb(dbPath);
      expect(quarantined).not.toBeNull();
      expect(readFileSync(quarantined!, 'utf8')).toBe('NOT_A_VALID_SQLITE_HEADER_CORRUPTED');

      const latestBackup = listBackupFiles(backupsDir)[0]!;
      const restored = restoreFromBackupFile(latestBackup.filePath, dbPath);
      expect(restored.ok).toBe(true);

      const reopened = openDatabase(dbPath);
      try {
        expect(runQuickCheck(reopened)).toBe(true);
        const recoveredSubjects = createAppServices(reopened).subjects.list();
        expect(recoveredSubjects).toHaveLength(1);
        expect(recoveredSubjects[0]?.shortName).toBe('ECON');
      } finally {
        reopened.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  });

  it('imports a legacy v1 export bundle and maps colorToken and shortCode cleanly', async () => {
    const db = openDatabase(':memory:');
    await runMigrations(db, resolve('migrations'));
    const services = createAppServices(db);

    const legacyV1Bundle = {
      schemaVersion: 1,
      exportedAt: '2026-09-01T10:00:00.000Z',
      appVersion: '1.0.0-rc.1',
      data: {
        settings: [],
        subjects: [
          {
            id: 'legacy-sub-1',
            name: 'Legacy Visual Arts',
            shortCode: 'ART',
            level: 'SL',
            colorToken: 'subject-rose',
            teacher: 'Ms. Chen',
            room: 'Studio 2',
            sortOrder: 0,
            archivedAt: null,
            createdAt: '2026-09-01T10:00:00.000Z',
            updatedAt: '2026-09-01T10:00:00.000Z',
          },
        ],
        timetableSlots: [],
        tasks: [
          {
            id: 'legacy-task-1',
            subjectId: 'legacy-sub-1',
            title: 'Portfolio Sketch',
            description: null,
            dueAt: null,
            status: 'pending',
            priority: 'medium',
            estimatedMinutes: 45,
            source: 'manual',
            completedAt: null,
            createdAt: '2026-09-01T10:00:00.000Z',
            updatedAt: '2026-09-01T10:00:00.000Z',
          },
        ],
        subtasks: [],
        exams: [],
        examRevisionItems: [],
        grades: [],
        focusSessions: [],
        ibCoreItems: [],
        ibMilestones: [],
        casLogs: [],
        reminders: [],
      },
    };

    const parsed = ExportBundleSchema.safeParse(legacyV1Bundle);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const impRes = services.export.importBundle(parsed.data);
    expect(impRes.ok).toBe(true);
    const importedSubjects = services.subjects.list();
    expect(importedSubjects).toHaveLength(1);
    expect(importedSubjects[0]).toMatchObject({
      name: 'Legacy Visual Arts',
      shortName: 'ART',
      color: '#e11d48',
      countsTowardTotal: true,
    });
    expect(services.tasks.list({ status: 'all' })).toHaveLength(1);
    db.close();
  });
});
